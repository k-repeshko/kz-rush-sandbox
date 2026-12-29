#!/usr/bin/env node

// Watches the local feature factory and starts one fresh headless DeepSeek
// Harness session when the queue is safe to claim. The watcher never claims a
// feature itself: the worker session must still run `factory.mjs take` and
// follow the `delivering-features-locally` skill's verification and finish gate.

import { execFile, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
  accessSync,
  appendFileSync,
  closeSync,
  constants,
  createReadStream,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { homedir, hostname as osHostname } from 'node:os'
import { delimiter, dirname, join, relative, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
const SCRIPT_FILE = fileURLToPath(import.meta.url)
const SCRIPT_DIR = dirname(SCRIPT_FILE)
const REPO_ROOT = resolve(SCRIPT_DIR, '../../../..')
const FACTORY_SCRIPT = join(SCRIPT_DIR, 'factory.mjs')
const HEADLESS_PATCH = join(SCRIPT_DIR, 'factory-watch-headless.patch.yml')
const STATE_DIR = join(REPO_ROOT, 'features', 'factory')
const WATCH_LOCK = join(STATE_DIR, 'watcher.lock.json')
const WATCH_LOG = join(STATE_DIR, 'watcher.log')
const WATCH_RUNS_DIR = join(STATE_DIR, 'watcher-runs')

const DEFAULT_INTERVAL_SECONDS = 30
const MIN_INTERVAL_SECONDS = 1
const INITIAL_BACKOFF_MS = 60_000
const MAX_BACKOFF_MS = 30 * 60_000
const LOCK_WRITE_GRACE_MS = 5_000

class WatcherUsageError extends Error {}

export function evaluateFactoryStatus(status) {
  if (!status || typeof status !== 'object' || Array.isArray(status)) {
    throw new Error('factory.mjs status returned a non-object')
  }
  if (!Array.isArray(status.queue)) {
    throw new Error('factory.mjs status returned no queue array')
  }

  const queue = status.queue
  const next = queue[0]
  const nextFeature =
    next && Number.isInteger(next.number) && typeof next.slug === 'string'
      ? { number: next.number, slug: next.slug }
      : null
  const nextLabel = nextFeature ? `#${nextFeature.number} ${nextFeature.slug}` : null

  if (status.paused) {
    const reason =
      typeof status.paused.reason === 'string' && status.paused.reason.trim()
        ? status.paused.reason.trim()
        : 'no reason recorded'
    return {
      actionable: false,
      code: 'paused',
      key: `paused:${status.paused.at ?? ''}:${reason}`,
      message: `factory paused: ${reason}`,
      queueLength: queue.length,
    }
  }

  if (status.lock) {
    const parts = ['factory busy:']
    if (status.lock.feature !== undefined) parts.push(`#${status.lock.feature}`)
    if (status.lock.branch) parts.push(`on ${status.lock.branch}`)
    const run = status.lock.runId ? ` (run ${status.lock.runId})` : ''
    return {
      actionable: false,
      code: 'busy',
      key: `busy:${status.lock.runId ?? ''}:${status.lock.feature ?? ''}:${status.lock.branch ?? ''}`,
      message: `${parts.join(' ')}${run}`,
      queueLength: queue.length,
    }
  }

  if (queue.length === 0) {
    return {
      actionable: false,
      code: 'idle',
      key: 'idle',
      message: 'factory queue is empty',
      queueLength: 0,
    }
  }

  if (!nextFeature) {
    throw new Error('factory.mjs status returned an invalid first queue item')
  }

  const details = `${nextLabel}${queue.length > 1 ? ` (${queue.length} items queued)` : ''}`

  if (status.clean !== true) {
    return {
      actionable: false,
      code: 'dirty',
      key: `dirty:${nextFeature.number}:${nextFeature.slug}:${queue.length}`,
      message: `queue has ${details}, but the working tree is not clean`,
      queueLength: queue.length,
    }
  }

  if (status.branch !== 'main') {
    return {
      actionable: false,
      code: 'not-main',
      key: `not-main:${status.branch ?? 'detached'}:${nextFeature.number}:${nextFeature.slug}:${queue.length}`,
      message: `queue has ${details}, but ${status.branch || 'a detached HEAD'} is checked out; take requires local main`,
      queueLength: queue.length,
    }
  }

  return {
    actionable: true,
    code: 'ready',
    key: `ready:${nextFeature.number}:${nextFeature.slug}:${queue.length}`,
    message: `queue ready: ${details}`,
    nextFeature,
    queueLength: queue.length,
  }
}

export function factoryStateFingerprint(status) {
  return JSON.stringify({
    branch: status.branch ?? null,
    clean: status.clean ?? null,
    mainSha: status.mainSha ?? null,
    queue: Array.isArray(status.queue)
      ? status.queue.map((item) => [item?.number ?? null, item?.slug ?? null])
      : null,
    paused: status.paused ?? null,
    lock: status.lock ?? null,
  })
}

export function buildFactoryPrompt({ root, feature }) {
  return [
    'Local feature factory queue watcher — this is an explicit request to deliver exactly one queued feature in auto mode.',
    '',
    `Work in ${root}. Load and follow the local skill \`delivering-features-locally\`. Run its \`factory.mjs status\` check before changing anything.`,
    '',
    `If the factory still reports #${feature.number} ${feature.slug} as the next queued item, with no pause, no lock, local \`main\` checked out, and a clean working tree, run \`factory.mjs take\` to claim only that item and then follow \`developing-features\` in auto mode for its feature.`,
    '',
    'If the status is no longer actionable, stop immediately without making changes and report why. Do not start a second run, do not process another active feature, and do not start, stop, or edit the queue watcher. This is local-only: no GitHub, remote, PR, or CI. Never merge unverified work. Use the existing verification, independent review, archive, and `factory.mjs finish` gate, and report the result or the exact blocker and report path.',
  ].join('\n')
}

export function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return error?.code === 'EPERM'
  }
}

export function readWatcherLock(lockFile) {
  try {
    const record = JSON.parse(readFileSync(lockFile, 'utf8'))
    if (
      !record ||
      typeof record !== 'object' ||
      !Number.isInteger(record.pid) ||
      typeof record.token !== 'string'
    ) {
      return null
    }
    return record
  } catch {
    return null
  }
}

function lockIsActive(record) {
  if (!record) return false
  // A lock from another host cannot be probed with process.kill; keep it
  // blocking rather than deleting a potentially live run.
  if (record.hostname && record.hostname !== osHostname()) return true
  return isProcessAlive(record.pid) || isProcessAlive(record.childPid)
}

export function acquireWatcherLock(
  lockFile,
  {
    pid = process.pid,
    hostname = osHostname(),
    childPid = null,
    now = new Date(),
    token = randomUUID(),
  } = {},
) {
  mkdirSync(dirname(lockFile), { recursive: true })

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const record = {
      version: 1,
      pid,
      hostname,
      childPid,
      startedAt: now.toISOString(),
      token,
    }

    let fd
    try {
      fd = openSync(lockFile, 'wx', 0o600)
      try {
        writeFileSync(fd, `${JSON.stringify(record, null, 2)}\n`)
      } finally {
        closeSync(fd)
      }
      return { acquired: true, lock: record }
    } catch (error) {
      if (error?.code !== 'EEXIST') throw error
    }

    const existing = readWatcherLock(lockFile)
    if (existing && lockIsActive(existing)) {
      return { acquired: false, lock: existing }
    }

    if (!existing) {
      let ageMs = Number.POSITIVE_INFINITY
      try {
        ageMs = Date.now() - statSync(lockFile).mtimeMs
      } catch (error) {
        if (error?.code === 'ENOENT') continue
        throw error
      }
      // Another starter may be between opening the lock and writing it.
      if (ageMs < LOCK_WRITE_GRACE_MS) {
        return { acquired: false, lock: null }
      }
    }

    try {
      rmSync(lockFile, { force: true })
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }
  }

  return { acquired: false, lock: readWatcherLock(lockFile) }
}

export function updateWatcherLock(lockFile, token, patch) {
  const current = readWatcherLock(lockFile)
  if (!current || current.token !== token) {
    throw new Error('cannot update the watcher lock: this process no longer owns it')
  }
  const next = { ...current, ...patch }
  const temp = `${lockFile}.tmp-${process.pid}-${randomUUID()}`
  try {
    writeFileSync(temp, `${JSON.stringify(next, null, 2)}\n`, { mode: 0o600 })
    renameSync(temp, lockFile)
  } catch (error) {
    rmSync(temp, { force: true })
    throw error
  }
  return next
}

export function releaseWatcherLock(lockFile, token) {
  const current = readWatcherLock(lockFile)
  if (!current || current.token !== token) return false
  rmSync(lockFile, { force: true })
  return true
}

function parseInterval(raw, label) {
  const value = Number(raw)
  if (!Number.isFinite(value) || value < MIN_INTERVAL_SECONDS) {
    throw new WatcherUsageError(
      `${label} must be a number of seconds of at least ${MIN_INTERVAL_SECONDS}`,
    )
  }
  return value
}

export function parseArgs(argv, env = process.env) {
  const options = {
    once: false,
    dryRun: false,
    help: false,
    intervalSeconds: DEFAULT_INTERVAL_SECONDS,
  }

  if (env.FACTORY_WATCH_INTERVAL !== undefined && env.FACTORY_WATCH_INTERVAL !== '') {
    options.intervalSeconds = parseInterval(
      env.FACTORY_WATCH_INTERVAL,
      'FACTORY_WATCH_INTERVAL',
    )
  }

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (argument === '--once') {
      options.once = true
    } else if (argument === '--dry-run') {
      options.dryRun = true
    } else if (argument === '--help' || argument === '-h') {
      options.help = true
    } else if (argument === '--interval') {
      const raw = argv[index + 1]
      if (raw === undefined) {
        throw new WatcherUsageError('--interval needs a number of seconds')
      }
      options.intervalSeconds = parseInterval(raw, '--interval')
      index += 1
    } else if (argument.startsWith('--interval=')) {
      options.intervalSeconds = parseInterval(
        argument.slice('--interval='.length),
        '--interval',
      )
    } else {
      throw new WatcherUsageError(`unknown argument: ${argument}`)
    }
  }

  return options
}

function findExecutableOnPath(command, env, platform) {
  const pathValue = env.PATH ?? ''
  const extensions =
    platform === 'win32'
      ? (env.PATHEXT ?? '.EXE;.CMD;.BAT;.COM').split(';').filter(Boolean)
      : ['']

  for (const directory of pathValue.split(delimiter)) {
    if (!directory) continue
    for (const extension of extensions) {
      const candidate = join(directory, `${command}${extension}`)
      try {
        accessSync(
          candidate,
          platform === 'win32' ? constants.F_OK : constants.X_OK,
        )
        return candidate
      } catch {
        // Try the next PATH entry.
      }
    }
  }
  return null
}

export function resolveDshCommand(env = process.env, platform = process.platform) {
  const override = env.FACTORY_WATCH_DSH_BIN?.trim()
  if (override) {
    const command = resolve(override)
    if (!existsSync(command)) {
      throw new Error(`FACTORY_WATCH_DSH_BIN does not exist: ${command}`)
    }
    return { command, args: [], env: {} }
  }

  const onPath = findExecutableOnPath('dsh', env, platform)
  if (onPath) return { command: onPath, args: [], env: {} }

  if (env.DSH_NODE_EXECUTABLE && env.DSH_INSTALL_DIR) {
    return {
      command: env.DSH_NODE_EXECUTABLE,
      args: [join(env.DSH_INSTALL_DIR, 'lib', 'bin.js')],
      env: { ELECTRON_RUN_AS_NODE: '1' },
    }
  }

  if (platform === 'darwin') {
    for (const appDir of [
      '/Applications/DeepSeek Harness.app',
      join(homedir(), 'Applications', 'DeepSeek Harness.app'),
    ]) {
      const command = join(appDir, 'Contents', 'MacOS', 'DeepSeek Harness')
      if (!existsSync(command)) continue
      return {
        command,
        args: [
          join(
            appDir,
            'Contents',
            'Resources',
            'app.asar',
            'dsh',
            'node_modules',
            '@deepseek-ai',
            'dsh',
            'lib',
            'bin.js',
          ),
        ],
        env: { ELECTRON_RUN_AS_NODE: '1' },
      }
    }
  }

  throw new Error(
    'could not find the DeepSeek Harness CLI. Install it on PATH, or set FACTORY_WATCH_DSH_BIN (or DSH_NODE_EXECUTABLE and DSH_INSTALL_DIR for the packaged Desktop runtime).',
  )
}

function relativeToRoot(file) {
  return relative(REPO_ROOT, file) || file
}

function appendWatchLog(stream, message) {
  const line = `[${new Date().toISOString()}] ${message}`
  stream(line)
  try {
    mkdirSync(STATE_DIR, { recursive: true })
    appendFileSync(WATCH_LOG, `${line}\n`)
  } catch (error) {
    console.error(`factory-watch: could not append ${relativeToRoot(WATCH_LOG)}: ${error.message}`)
  }
}

function writeWatchLog(message) {
  appendWatchLog(console.log, message)
}

function writeWatchError(message) {
  appendWatchLog(console.error, message)
}

async function readFactoryStatus() {
  let stdout
  try {
    const result = await execFileAsync(process.execPath, [FACTORY_SCRIPT, 'status'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      maxBuffer: 10 * 1024 * 1024,
    })
    stdout = result.stdout
  } catch (error) {
    const detail = error?.stderr?.trim() || error?.message || String(error)
    throw new Error(`factory.mjs status failed: ${detail}`)
  }
  try {
    return JSON.parse(stdout)
  } catch (error) {
    throw new Error(`factory.mjs status returned invalid JSON: ${error.message}`)
  }
}

async function gitCommonDir() {
  try {
    const { stdout } = await execFileAsync(
      'git',
      ['rev-parse', '--git-common-dir'],
      { cwd: REPO_ROOT, encoding: 'utf8' },
    )
    return resolve(REPO_ROOT, stdout.trim())
  } catch {
    return join(REPO_ROOT, '.git')
  }
}

function workerFileBase() {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  return join(WATCH_RUNS_DIR, `watch-${stamp}-${process.pid}`)
}

async function runDshWorker({ dsh, prompt, gitDir, stdoutFile, stderrFile, onSpawn, onExit }) {
  mkdirSync(WATCH_RUNS_DIR, { recursive: true })
  const stdoutFd = openSync(stdoutFile, 'w', 0o600)
  const stderrFd = openSync(stderrFile, 'w', 0o600)

  let child
  try {
    child = spawn(
      dsh.command,
      [
        ...dsh.args,
        '--profile',
        'headless',
        '--patch',
        HEADLESS_PATCH,
        '--permission-mode',
        'workspace-write',
        '--approval-policy',
        'never',
        '--add-dir',
        gitDir,
        '--json',
        '-',
      ],
      {
        cwd: REPO_ROOT,
        env: { ...process.env, ...dsh.env, NO_COLOR: '1' },
        stdio: ['pipe', stdoutFd, stderrFd],
      },
    )
  } finally {
    closeSync(stdoutFd)
    closeSync(stderrFd)
  }

  onSpawn(child)
  child.stdin.on('error', () => {
    // A failed spawn can close stdin before this write lands; the exit/error
    // event below is the authoritative outcome.
  })
  child.stdin.end(prompt)

  const result = await new Promise((resolveResult) => {
    let settled = false
    const settle = (value) => {
      if (settled) return
      settled = true
      resolveResult(value)
    }
    child.once('error', (error) => settle({ code: null, signal: null, error }))
    child.once('close', (code, signal) =>
      settle({ code: typeof code === 'number' ? code : null, signal: signal ?? null, error: null }),
    )
  })

  onExit()
  return result
}

async function summarizeHeadlessRun(stdoutFile) {
  const summary = { sessionId: null, final: null, error: null }
  try {
    const lines = createInterface({
      input: createReadStream(stdoutFile, { encoding: 'utf8' }),
      crlfDelay: Number.POSITIVE_INFINITY,
    })
    for await (const line of lines) {
      if (!line.trim()) continue
      let event
      try {
        event = JSON.parse(line)
      } catch {
        continue
      }
      if (event?.type === 'session' && typeof event.sessionId === 'string') {
        summary.sessionId = event.sessionId
      } else if (event?.type === 'final') {
        summary.final = {
          reason: event.reason ?? null,
          text: typeof event.text === 'string' ? event.text : '',
        }
      } else if (event?.type === 'error') {
        summary.error = typeof event.message === 'string' ? event.message : 'DSH reported an error'
      }
    }
  } catch (error) {
    summary.error ??= `could not read DSH output: ${error.message}`
  }
  return summary
}

function readTail(file, maxChars = 2_000) {
  try {
    const text = readFileSync(file, 'utf8').trim()
    if (!text) return ''
    const oneLine = text.replace(/\s+/g, ' ')
    return oneLine.length > maxChars ? `…${oneLine.slice(-maxChars)}` : oneLine
  } catch {
    return ''
  }
}

function oneLine(value, maxChars) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim()
  return text.length > maxChars ? `…${text.slice(-maxChars)}` : text
}

function finalReasonLabel(reason) {
  if (!reason) return 'no final reason'
  if (typeof reason.kind === 'string') return reason.kind
  return JSON.stringify(reason).slice(0, 200)
}

function helpText() {
  return `Local feature factory queue watcher

Usage:
  node .agents/skills/delivering-features-locally/scripts/factory-watch.mjs [options]

Polls factory.mjs status. When the queue is non-empty and the factory is not
paused, not locked, clean, and on local main, this launches one fresh
\`dsh --profile headless\` session. That session is asked to run factory.mjs take
and deliver the claimed feature through delivering-features-locally in auto mode.
The watcher never runs take itself.

Options:
  --once                 Check and trigger at most once, then exit
  --interval <seconds>   Poll interval (default: 30, minimum: 1)
  --dry-run              Print decisions without launching a DSH session
  -h, --help             Show this help

Environment:
  FACTORY_WATCH_INTERVAL       Default poll interval, in seconds
  FACTORY_WATCH_DSH_BIN        Optional path to the dsh executable
  FACTORY_WATCH_PROVIDER       Headless agent provider (default: deepseek-account)
  FACTORY_WATCH_MODEL          Headless agent model (default: deepseek-flash)

State:
  One watcher runs at a time (features/factory/watcher.lock.json).
  Watch log: features/factory/watcher.log
  Run logs:  features/factory/watcher-runs/

The first headless run initializes the shipped DSH headless profile. It reuses
the local DSH sign-in by default; set FACTORY_WATCH_PROVIDER=deepseek-official
to use a DEEPSEEK_API_KEY configured for the headless profile instead.
`
}

async function runMonitor(options) {
  let lockRecord = null
  let activeChild = null
  let stopRequested = false
  let wakeSleep = null
  let signalExitCode = 0
  let lastKey = null
  let backoffMs = 0
  let nextAttemptAt = 0
  let exitCode = 0
  const intervalMs = Math.max(1, Math.round(options.intervalSeconds * 1000))

  if (!options.dryRun) {
    const acquired = acquireWatcherLock(WATCH_LOCK)
    if (!acquired.acquired) {
      const owner = acquired.lock
        ? `pid ${acquired.lock.pid}${acquired.lock.childPid ? `, worker pid ${acquired.lock.childPid}` : ''}`
        : 'another process'
      console.log(`factory-watch: another watcher is already active (${owner}); exiting.`)
      return 0
    }
    lockRecord = acquired.lock
  }

  const wait = (ms) =>
    new Promise((resolveWait) => {
      if (stopRequested) {
        resolveWait()
        return
      }
      const timer = setTimeout(() => {
        wakeSleep = null
        resolveWait()
      }, ms)
      wakeSleep = () => {
        clearTimeout(timer)
        wakeSleep = null
        resolveWait()
      }
    })

  const onSignal = (signal) => {
    if (stopRequested) {
      if (activeChild) activeChild.kill('SIGKILL')
      return
    }
    stopRequested = true
    signalExitCode = signal === 'SIGINT' ? 130 : 143
    wakeSleep?.()
    if (activeChild) {
      activeChild.kill(signal)
      const force = setTimeout(() => {
        if (activeChild) activeChild.kill('SIGKILL')
      }, 15_000)
      force.unref()
      writeWatchLog(`received ${signal}; stopping the active DSH worker`)
    } else {
      writeWatchLog(`received ${signal}; stopping`)
    }
  }

  const resetBackoff = () => {
    backoffMs = 0
    nextAttemptAt = 0
  }

  const backOff = (reason) => {
    backoffMs = backoffMs === 0 ? INITIAL_BACKOFF_MS : Math.min(backoffMs * 2, MAX_BACKOFF_MS)
    nextAttemptAt = Date.now() + backoffMs
    writeWatchLog(
      `will not trigger again before ${new Date(nextAttemptAt).toISOString()}: ${reason}`,
    )
  }

  const onSpawn = (child) => {
    activeChild = child
    if (lockRecord && Number.isInteger(child.pid)) {
      try {
        lockRecord = updateWatcherLock(WATCH_LOCK, lockRecord.token, { childPid: child.pid })
      } catch (error) {
        writeWatchError(`could not record the DSH worker pid in the watcher lock: ${error.message}`)
      }
    }
  }

  const onExit = () => {
    activeChild = null
    if (lockRecord) {
      try {
        lockRecord = updateWatcherLock(WATCH_LOCK, lockRecord.token, { childPid: null })
      } catch (error) {
        writeWatchError(`could not clear the DSH worker pid from the watcher lock: ${error.message}`)
      }
    }
  }

  process.on('SIGINT', onSignal)
  process.on('SIGTERM', onSignal)
  writeWatchLog(
    `watcher started (pid ${process.pid}); repo ${REPO_ROOT}; poll every ${options.intervalSeconds}s${options.once ? '; once' : ''}${options.dryRun ? '; dry run' : ''}`,
  )

  try {
    while (!stopRequested) {
      let status
      try {
        status = await readFactoryStatus()
      } catch (error) {
        writeWatchError(error.message)
        if (options.once) {
          exitCode = 1
          break
        }
        await wait(intervalMs)
        continue
      }

      let decision
      try {
        decision = evaluateFactoryStatus(status)
      } catch (error) {
        writeWatchError(error.message)
        if (options.once) {
          exitCode = 1
          break
        }
        await wait(intervalMs)
        continue
      }

      if (decision.key !== lastKey) {
        writeWatchLog(
          `${decision.message}${options.dryRun && decision.actionable ? ' (dry run: no DSH session started)' : ''}`,
        )
        lastKey = decision.key
      }

      if (!decision.actionable) {
        resetBackoff()
        if (options.once) break
        await wait(intervalMs)
        continue
      }

      if (options.dryRun) {
        if (options.once) break
        await wait(intervalMs)
        continue
      }

      if (Date.now() < nextAttemptAt) {
        await wait(Math.min(intervalMs, Math.max(0, nextAttemptAt - Date.now())))
        continue
      }

      const beforeFingerprint = factoryStateFingerprint(status)
      const prompt = buildFactoryPrompt({ root: REPO_ROOT, feature: decision.nextFeature })
      const fileBase = workerFileBase()
      const stdoutFile = `${fileBase}.jsonl`
      const stderrFile = `${fileBase}.stderr.log`

      let dsh
      let gitDir
      try {
        dsh = resolveDshCommand(process.env)
        gitDir = await gitCommonDir()
      } catch (error) {
        writeWatchError(`could not prepare the DSH worker: ${error.message}`)
        if (options.once) {
          exitCode = 1
          break
        }
        backOff(`DSH worker setup failed: ${error.message}`)
        await wait(intervalMs)
        continue
      }

      writeWatchLog(
        `starting a DSH worker for #${decision.nextFeature.number} ${decision.nextFeature.slug}`,
      )

      let result
      try {
        result = await runDshWorker({
          dsh,
          prompt,
          gitDir,
          stdoutFile,
          stderrFile,
          onSpawn,
          onExit,
        })
      } catch (error) {
        writeWatchError(`could not launch the DSH worker: ${error.message}`)
        if (options.once) {
          exitCode = 1
          break
        }
        backOff(`DSH launch failed: ${error.message}`)
        await wait(intervalMs)
        continue
      }

      const summary = await summarizeHeadlessRun(stdoutFile)
      const completed =
        !result.error && result.code === 0 && summary.final?.reason?.kind === 'completed'
      const exitLabel = result.error
        ? `failed to start (${result.error.message})`
        : result.signal
          ? `terminated by ${result.signal}`
          : `exited with code ${result.code}`

      writeWatchLog(
        `DSH worker ${exitLabel}; session ${summary.sessionId ?? 'unknown'}; final ${finalReasonLabel(summary.final?.reason)}; stdout ${relativeToRoot(stdoutFile)}; stderr ${relativeToRoot(stderrFile)}`,
      )
      if (summary.final?.text) {
        writeWatchLog(`worker final: ${oneLine(summary.final.text, 500)}`)
      }
      if (!completed) {
        const detail = summary.error || readTail(stderrFile)
        if (detail) writeWatchError(`DSH worker failure: ${oneLine(detail, 2_000)}`)
      }

      if (stopRequested) break

      let afterStatus = null
      try {
        afterStatus = await readFactoryStatus()
      } catch (error) {
        writeWatchError(`could not check the factory after the DSH worker exited: ${error.message}`)
      }

      let afterDecision = null
      let progress = false
      if (afterStatus) {
        try {
          afterDecision = evaluateFactoryStatus(afterStatus)
          progress = factoryStateFingerprint(afterStatus) !== beforeFingerprint
        } catch (error) {
          writeWatchError(`invalid factory status after the DSH worker exited: ${error.message}`)
          afterStatus = null
        }
      }

      const stillActionable = afterDecision?.actionable === true
      const success = completed && progress

      if (options.once) {
        exitCode = success ? 0 : 1
        break
      }

      // Let the next loop log the new status once, then act on it.
      lastKey = null
      if (stillActionable && !success) {
        backOff(
          completed
            ? 'the DSH worker completed without changing factory state'
            : `the DSH worker did not complete cleanly (${exitLabel})`,
        )
      } else {
        resetBackoff()
      }
    }
  } finally {
    process.off('SIGINT', onSignal)
    process.off('SIGTERM', onSignal)
    wakeSleep = null
    if (lockRecord) {
      let released = false
      try {
        released = releaseWatcherLock(WATCH_LOCK, lockRecord.token)
      } catch (error) {
        writeWatchError(`could not release the watcher lock: ${error.message}`)
      }
      if (!released) {
        writeWatchError('watcher lock was missing or belonged to another process at shutdown')
      }
    }
    writeWatchLog('watcher stopped')
  }

  return signalExitCode || exitCode
}

async function main(argv) {
  let options
  try {
    options = parseArgs(argv)
  } catch (error) {
    if (error instanceof WatcherUsageError) {
      console.error(`factory-watch: ${error.message}`)
      console.error('Run with --help for usage.')
      return 1
    }
    throw error
  }

  if (options.help) {
    console.log(helpText())
    return 0
  }

  return runMonitor(options)
}

let invokedDirectly = false
if (process.argv[1] !== undefined) {
  try {
    invokedDirectly = realpathSync(process.argv[1]) === realpathSync(SCRIPT_FILE)
  } catch {
    invokedDirectly = false
  }
}

if (invokedDirectly) {
  main(process.argv.slice(2)).then(
    (code) => {
      process.exitCode = code
    },
    (error) => {
      console.error(`factory-watch: ${error instanceof Error ? error.stack ?? error.message : error}`)
      process.exitCode = 1
    },
  )
}
