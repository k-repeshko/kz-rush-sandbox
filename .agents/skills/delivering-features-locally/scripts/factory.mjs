#!/usr/bin/env node

// Deterministic state and safety checks for the local-only feature factory.
// The agent judgment (specification, implementation, browser checks, review)
// lives in SKILL.md and the existing feature skills; this file owns git and
// queue safety so a run cannot accidentally start twice or squash-merge unverified work.

import { execFileSync, spawnSync } from 'node:child_process'
import {
  appendFileSync,
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, relative } from 'node:path'

function formatSquashCommitSubject(featureNumber, featureSlug, commitType) {
  const words = featureSlug
    .trim()
    .split(/[-\s]+/)
    .filter(Boolean)

  if (words.length === 0) {
    throw new FactoryError('feature slug must contain at least one word')
  }
  if (!Number.isInteger(featureNumber) || featureNumber < 1) {
    throw new FactoryError('feature number must be a positive integer')
  }

  if (!/^(feat|fix|chore|docs|refactor|perf|test|build|ci|revert)$/.test(commitType)) {
    throw new FactoryError(
      `invalid commit type "${commitType}"; use feat, fix, chore, docs, refactor, perf, test, build, ci, or revert`,
    )
  }

  const firstWord = words[0]
  const description = [firstWord[0].toUpperCase() + firstWord.slice(1), ...words.slice(1)].join(' ')
  return `${commitType}(${featureNumber}-${featureSlug}): ${description}`
}

const INITIAL_CWD = process.cwd()

let ROOT
try {
  ROOT = execFileSync('git', ['rev-parse', '--show-toplevel'], {
    cwd: INITIAL_CWD,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
} catch {
  console.error('factory: run this from inside the kz-rush-sandbox git repository')
  process.exit(1)
}

const STATE_DIR = join(ROOT, 'features', 'factory')
const LEGACY_STATE_DIR = join(ROOT, '.agents', 'factory')
const QUEUE_FILE = join(STATE_DIR, 'queue.json')
const LOCK_FILE = join(STATE_DIR, 'lock.json')
const PAUSED_FILE = join(STATE_DIR, 'paused.json')
const RUNS_DIR = join(STATE_DIR, 'runs')
const LATEST_REPORT_FILE = join(STATE_DIR, 'latest-report.md')
const DEVOPS_DIR = join(ROOT, 'features')
const BACKLOG_DIR = join(DEVOPS_DIR, 'backlog')
const ARCHIVE_DIR = join(DEVOPS_DIR, 'archive')

const COMMAND = process.argv[2] ?? 'help'
const ARGS = process.argv.slice(3)

class FactoryError extends Error {}

function die(message) {
  throw new FactoryError(message)
}

function now() {
  return new Date().toISOString()
}

function rel(file) {
  return relative(ROOT, file)
}

function git(args) {
  try {
    return execFileSync('git', args, {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim()
  } catch (error) {
    const detail = error.stderr?.toString().trim() || error.message
    die(`git ${args.join(' ')} failed: ${detail}`)
  }
}

function branchExists(branch) {
  try {
    execFileSync('git', ['show-ref', '--verify', '--quiet', `refs/heads/${branch}`], {
      cwd: ROOT,
      stdio: 'ignore',
    })
    return true
  } catch {
    return false
  }
}

function currentBranch() {
  return git(['branch', '--show-current'])
}

function statusLines() {
  const status = git(['status', '--porcelain'])
  return status ? status.split('\n') : []
}

function ensureClean() {
  const lines = statusLines()
  if (lines.length > 0) {
    die(
      `the working tree must be clean before this step:\n${lines.join('\n')}\nCommit or stash the listed changes first.`,
    )
  }
}

function ensureOnBranch(run) {
  const branch = currentBranch()
  if (branch !== run.branch) {
    die(`this run belongs to branch ${run.branch}, but ${branch || 'a detached HEAD'} is checked out`)
  }
}

function readJson(file, fallback) {
  if (!existsSync(file)) return fallback
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    die(`cannot parse ${rel(file)}; repair it before continuing`)
  }
}

function writeJson(file, value) {
  mkdirSync(dirname(file), { recursive: true })
  const temp = `${file}.tmp-${process.pid}`
  writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`)
  renameSync(temp, file)
}

function ensureLayout() {
  if (!existsSync(STATE_DIR) && existsSync(LEGACY_STATE_DIR)) {
    mkdirSync(dirname(STATE_DIR), { recursive: true })
    renameSync(LEGACY_STATE_DIR, STATE_DIR)
  }
  mkdirSync(BACKLOG_DIR, { recursive: true })
  if (existsSync(DEVOPS_DIR)) {
    for (const entry of readdirSync(DEVOPS_DIR, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const feature = parseFeatureName(entry.name)
      if (!feature) continue
      renameSync(join(DEVOPS_DIR, entry.name), join(BACKLOG_DIR, entry.name))
    }
  }
  mkdirSync(RUNS_DIR, { recursive: true })
  if (!existsSync(QUEUE_FILE)) writeJson(QUEUE_FILE, { version: 1, items: [] })
}

function readQueue() {
  ensureLayout()
  const queue = readJson(QUEUE_FILE, { version: 1, items: [] })
  if (!Array.isArray(queue.items)) die(`invalid queue in ${rel(QUEUE_FILE)}`)
  return queue
}

function writeQueue(queue) {
  writeJson(QUEUE_FILE, queue)
}

function parseFeatureName(name) {
  const match = /^#(\d+) (.+)$/.exec(name)
  if (!match) return null
  return { number: Number(match[1]), slug: match[2], name }
}

function featureFolders(parent) {
  if (!existsSync(parent)) return []
  return readdirSync(parent, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => parseFeatureName(entry.name))
    .filter(Boolean)
    .map((feature) => ({ ...feature, path: join(parent, feature.name) }))
}

function findActiveFeature(number) {
  return featureFolders(BACKLOG_DIR).find((feature) => feature.number === number) ?? null
}

function findArchivedFeature(number) {
  return featureFolders(ARCHIVE_DIR).find((feature) => feature.number === number) ?? null
}

function readLock() {
  return readJson(LOCK_FILE, null)
}

function currentSessionId() {
  return parseFlag('--session-id')?.trim()
    || process.env.FACTORY_SESSION_ID?.trim()
    || process.env.COPILOT_AGENT_SESSION_ID?.trim()
    || null
}

function readRun(runId) {
  const file = join(RUNS_DIR, runId, 'run.json')
  const run = readJson(file, null)
  if (!run) die(`run record is missing: ${rel(file)}`)
  return { run, runFile: file }
}

function requireLockedRun() {
  const lock = readLock()
  if (!lock) die('no active factory run; start one with "take" first')
  const { run, runFile } = readRun(lock.runId)
  const sessionId = currentSessionId()
  if (!sessionId) {
    die('cannot determine the current session id; pass --session-id or set FACTORY_SESSION_ID')
  }
  if (!lock.sessionId) die(`run ${run.id} has no recorded session id; do not continue or abandon it until its owner is reconciled safely`)
  if (lock.sessionId !== sessionId) {
    die(
      `run ${run.id} belongs to session ${lock.sessionId}, not the current session ${sessionId}; do not continue, block, resume, verify, finish, or abandon another session's run`,
    )
  }
  return { run, runFile }
}

function saveRun(run, runFile) {
  writeJson(runFile, run)
}

function runPath(run, name) {
  return join(RUNS_DIR, run.id, name)
}

function tail(file, lines = 40) {
  if (!existsSync(file)) return ''
  const content = readFileSync(file, 'utf8').trimEnd().split('\n')
  return content.slice(-lines).join('\n')
}

function listRunIds() {
  if (!existsSync(RUNS_DIR)) return []
  return readdirSync(RUNS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
}

function runCommits(run) {
  try {
    const ref = branchExists(run.branch) ? run.branch : 'HEAD'
    const output = git(['log', '--reverse', '--format=%h %s', `${run.baseSha}..${ref}`])
    return output ? output.split('\n') : []
  } catch {
    return []
  }
}

function writeReport(run) {
  const commits = Array.isArray(run.commits) ? run.commits : runCommits(run)
  const lines = [
    `# Local factory run ${run.id}`,
    '',
    `- **Status:** ${run.status}`,
    `- **Feature:** #${run.feature.number} ${run.feature.slug}`,
    `- **Request:** ${run.request}`,
    `- **Branch:** ${run.branch}`,
    `- **Baseline:** ${run.baseSha}`,
    `- **Started:** ${run.startedAt}`,
  ]
  if (run.sessionId) lines.push(`- **Session:** ${run.sessionId}`)
  if (run.mergedAt) lines.push(`- **Merged into main:** ${run.mergedAt} (${run.mainSha})`)
  if (run.abandonedAt) lines.push(`- **Abandoned:** ${run.abandonedAt}`)
  if (run.lastBlocker) {
    lines.push(`- **Last blocker:** ${run.lastBlocker.reason}`)
    lines.push(`- **Blocked at:** ${run.lastBlocker.at}`)
  }
  if (run.verification) {
    lines.push(
      `- **Verification:** lint ${run.verification.lint.ok ? 'PASS' : 'FAIL'}, build ${
        run.verification.build.ok ? 'PASS' : 'FAIL'
      } at ${run.verification.headSha}`,
    )
    lines.push(`- **Verification logs:** ${run.verification.lint.log}, ${run.verification.build.log}`)
  }
  lines.push('', '## Commits', '', ...(commits.length ? commits.map((commit) => `- ${commit}`) : ['- None yet']), '')
  if (run.lastBlocker) lines.push('## Blocker', '', run.lastBlocker.reason, '')
  if (run.status === 'blocked') {
    lines.push(
      'Main was not updated by this run. Resolve the blocker, run `factory.mjs resume`, then continue the feature.',
      '',
    )
  }
  if (run.status === 'abandoned') {
    lines.push(`The branch ${run.branch} was kept for inspection. The queue item was consumed.`, '')
  }
  const reportPath = runPath(run, 'report.md')
  mkdirSync(dirname(reportPath), { recursive: true })
  writeFileSync(reportPath, `${lines.join('\n')}\n`)
  writeFileSync(LATEST_REPORT_FILE, `${lines.join('\n')}\n`)
  return reportPath
}

function parseFlag(name) {
  const index = ARGS.indexOf(name)
  if (index === -1) return null
  return ARGS[index + 1] ?? null
}

function printJson(value) {
  console.log(JSON.stringify(value, null, 2))
}

function verifyRun(run, runFile) {
  ensureOnBranch(run)
  ensureClean()
  const headSha = git(['rev-parse', 'HEAD'])
  const lintLog = runPath(run, 'lint.log')
  const buildLog = runPath(run, 'build.log')

  function runNpm(script, logFile) {
    writeFileSync(logFile, `$ npm run ${script}\n`)
    const fd = openSync(logFile, 'a')
    const started = Date.now()
    let result
    try {
      result = spawnSync('npm', ['run', script], {
        cwd: ROOT,
        stdio: ['ignore', fd, fd],
        env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1' },
      })
    } finally {
      closeSync(fd)
    }
    if (result.error) appendFileSync(logFile, `\n${result.error.stack ?? result.error.message}\n`)
    return {
      ok: !result.error && result.status === 0,
      exitCode: result.status,
      durationMs: Date.now() - started,
      log: rel(logFile),
    }
  }

  const lint = runNpm('lint', lintLog)
  const build = runNpm('build', buildLog)
  const afterSha = git(['rev-parse', 'HEAD'])
  const cleanAfter = statusLines().length === 0
  const passed = lint.ok && build.ok && afterSha === headSha && cleanAfter

  run.verification = {
    status: passed ? 'passed' : 'failed',
    headSha,
    checkedAt: now(),
    cleanAfter,
    lint,
    build,
  }
  saveRun(run, runFile)

  return {
    status: run.verification.status,
    headSha,
    lint,
    build,
    cleanAfter,
    logs: { lint: rel(lintLog), build: rel(buildLog) },
  }
}

function reportVerification(result) {
  printJson(result)
  if (result.status === 'failed') {
    if (!result.lint.ok) console.error(`\nlast lines of ${result.lint.log}:\n${tail(join(ROOT, result.lint.log))}`)
    if (!result.build.ok) console.error(`\nlast lines of ${result.build.log}:\n${tail(join(ROOT, result.build.log))}`)
    if (!result.cleanAfter) console.error('\nthe working tree was dirty after verification')
  }
}

function cmdEnqueue() {
  const raw = ARGS[0]
  if (!raw || !/^\d+$/.test(raw)) die('usage: factory.mjs enqueue <feature-number>')
  const number = Number(raw)
  ensureLayout()
  const feature = findActiveFeature(number)
  if (!feature) die(`no active feature folder with number #${number} exists`)
  if (!existsSync(join(feature.path, 'request.md'))) die(`#${number} has no request.md`)
  if (findArchivedFeature(number)) die(`feature #${number} is already archived`)
  const lock = readLock()
  if (lock?.feature?.number === number) die(`feature #${number} is already in an active run`)
  const queue = readQueue()
  if (queue.items.some((item) => item.number === number)) die(`feature #${number} is already queued`)
  queue.items.push({ number, slug: feature.slug, enqueuedAt: now() })
  writeQueue(queue)
  printJson({ status: 'enqueued', feature: `#${number} ${feature.slug}`, queued: queue.items.length })
}

function cmdTake() {
  ensureLayout()
  const paused = readJson(PAUSED_FILE, null)
  if (paused) {
    printJson({ status: 'paused', runId: paused.runId, reason: paused.reason })
    return 0
  }
  const lock = readLock()
  if (lock) {
    printJson({ status: 'busy', runId: lock.runId, feature: lock.feature, branch: lock.branch })
    return 0
  }
  const queue = readQueue()
  if (queue.items.length === 0) {
    printJson({ status: 'idle' })
    return 0
  }

  const item = queue.items[0]
  const feature = findActiveFeature(item.number)
  if (!feature) die(`queued feature #${item.number} is no longer an active feature folder`)
  if (feature.slug !== item.slug) die(`queued feature #${item.number} changed name from ${item.slug} to ${feature.slug}`)
  if (!existsSync(join(feature.path, 'request.md'))) die(`#${item.number} has no request.md`)
  if (findArchivedFeature(item.number)) die(`queued feature #${item.number} is already archived`)
  if (currentBranch() !== 'main') die(`a new run must start on local main; ${currentBranch() || 'a detached HEAD'} is checked out`)
  ensureClean()
  const baseSha = git(['rev-parse', 'HEAD'])
  const branch = `factory/${item.number}-${feature.slug}`
  if (branchExists(branch)) die(`branch ${branch} already exists; inspect or delete it before retrying`)

  const stamp = now().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
  const runId = `${stamp}-${item.number}`
  const runDir = join(RUNS_DIR, runId)
  mkdirSync(runDir, { recursive: true })
  const run = {
    version: 1,
    id: runId,
    status: 'active',
    feature: { number: feature.number, slug: feature.slug, folder: rel(feature.path) },
    request: rel(join(feature.path, 'request.md')),
    branch,
    baseSha,
    startedAt: now(),
    sessionId: currentSessionId(),
  }
  if (!run.sessionId) {
    die('cannot claim a run because no session id is available; pass --session-id or set FACTORY_SESSION_ID')
  }
  const runFile = join(runDir, 'run.json')
  git(['switch', '-c', branch])
  try {
    writeJson(runFile, run)
    writeJson(LOCK_FILE, {
      runId,
      feature: feature.number,
      branch,
      startedAt: run.startedAt,
      sessionId: run.sessionId,
    })
    queue.items.shift()
    writeQueue(queue)
  } catch (error) {
    try {
      git(['switch', 'main'])
      git(['branch', '-D', branch])
    } catch {
      // Preserve the original error and let the human inspect the repository.
    }
    throw error
  }
  writeReport(run)
  printJson({
    status: 'claimed',
    runId,
    feature: run.feature,
    branch,
    baseSha,
    report: rel(runPath(run, 'report.md')),
  })
  return 0
}

function cmdVerify() {
  const { run, runFile } = requireLockedRun()
  if (run.status !== 'active') die(`run ${run.id} is ${run.status}; resume it before verifying`)
  const result = verifyRun(run, runFile)
  reportVerification(result)
  return result.status === 'passed' ? 0 : 1
}

function cmdFinish() {
  const { run, runFile } = requireLockedRun()
  if (run.status !== 'active') die(`run ${run.id} is ${run.status}; resume it before finishing`)
  if (existsSync(PAUSED_FILE)) die(`run ${run.id} is paused; resolve the blocker and resume it first`)
  ensureOnBranch(run)
  ensureClean()

  const active = findActiveFeature(run.feature.number)
  const archived = findArchivedFeature(run.feature.number)
  if (active || !archived) {
    die(
      `feature #${run.feature.number} must be archived by the delivering-features-locally Finish gate before finishing (active: ${
        Boolean(active)
      }, archived: ${Boolean(archived)})`,
    )
  }
  const headSha = git(['rev-parse', 'HEAD'])
  const commitCount = Number(git(['rev-list', '--count', `${run.baseSha}..HEAD`]))
  if (commitCount === 0) die('there are no commits after the run baseline; nothing to merge into main')
  if (git(['rev-parse', 'main']) !== run.baseSha) {
    die(
      'local main moved since this run started. Do not merge, rebase, reset, or overwrite local main. Block this run with an explicit reason and report the conflict.',
    )
  }

  let verification = run.verification
  if (!verification || verification.status !== 'passed' || verification.headSha !== headSha) {
    verification = verifyRun(run, runFile)
    if (verification.status !== 'passed') {
      reportVerification(verification)
      return 1
    }
  }
  ensureClean()
  if (git(['rev-parse', 'HEAD']) !== headSha) die('HEAD changed during verification; run verify/finish again')
  if (git(['rev-parse', 'main']) !== run.baseSha) {
    die('local main moved during verification; not merging. Block this run with an explicit reason and report the conflict.')
  }

  const branch = run.branch
  git(['switch', 'main'])
  if (git(['rev-parse', 'HEAD']) !== run.baseSha) die('local main changed unexpectedly; branch was left intact')
  try {
    git(['merge', '--squash', branch])
    const commitType = parseFlag('--type') ?? 'feat'
    git(['commit', '-m', formatSquashCommitSubject(run.feature.number, run.feature.slug, commitType)])
  } catch (error) {
    try {
      git(['switch', branch])
    } catch {
      // The original merge error is more useful than a cleanup failure.
    }
    die(`squash merge into main failed; main was not advanced. ${error.message}`)
  }

  const mainSha = git(['rev-parse', 'HEAD'])
  run.status = 'merged'
  run.mergedAt = now()
  run.mainSha = mainSha
  run.commits = git(['log', '--reverse', '--format=%h %s', `${run.baseSha}..${mainSha}`]).split('\n')
  saveRun(run, runFile)
  const report = writeReport(run)
  let branchDeleted = true
  try {
    git(['branch', '-d', branch])
  } catch {
    branchDeleted = false
  }
  rmSync(LOCK_FILE, { force: true })
  rmSync(PAUSED_FILE, { force: true })
  printJson({
    status: 'merged',
    runId: run.id,
    feature: run.feature,
    mainSha,
    commits: run.commits,
    branchDeleted,
    report: rel(report),
  })
  return 0
}

function cmdBlock() {
  const reason = parseFlag('--reason')?.trim()
  if (!reason) die('usage: factory.mjs block --reason "what needs a human decision or fix"')
  const { run, runFile } = requireLockedRun()
  if (run.status === 'merged') die('this run is already merged')
  const at = now()
  run.status = 'blocked'
  run.lastBlocker = { reason, at }
  run.blockCount = (run.blockCount ?? 0) + 1
  saveRun(run, runFile)
  writeJson(PAUSED_FILE, { runId: run.id, reason, at })
  const report = writeReport(run)
  printJson({ status: 'blocked', runId: run.id, feature: run.feature, reason, branch: run.branch, report: rel(report) })
  return 0
}

function cmdResume() {
  const { run, runFile } = requireLockedRun()
  if (run.status !== 'blocked') die(`run ${run.id} is ${run.status}, not blocked`)
  if (!existsSync(PAUSED_FILE)) die(`run ${run.id} has no paused marker; inspect the state before continuing`)
  if (currentBranch() !== run.branch) {
    ensureClean()
    git(['switch', run.branch])
  }
  run.status = 'active'
  run.resumedAt = now()
  run.resumeCount = (run.resumeCount ?? 0) + 1
  saveRun(run, runFile)
  rmSync(PAUSED_FILE, { force: true })
  writeReport(run)
  printJson({
    status: 'resumed',
    runId: run.id,
    feature: run.feature,
    branch: run.branch,
    note: 'Continue this run from its actual state; do not create a new run.',
  })
  return 0
}

function cmdAbandon() {
  if (!ARGS.includes('--confirm')) die('usage: factory.mjs abandon --confirm')
  const { run, runFile } = requireLockedRun()
  if (run.status === 'merged') die('this run is already merged')
  ensureClean()
  if (currentBranch() !== 'main') git(['switch', 'main'])
  run.status = 'abandoned'
  run.abandonedAt = now()
  saveRun(run, runFile)
  writeReport(run)
  rmSync(LOCK_FILE, { force: true })
  rmSync(PAUSED_FILE, { force: true })
  printJson({ status: 'abandoned', runId: run.id, branch: run.branch, note: 'branch was kept for inspection' })
  return 0
}

function cmdStatus() {
  ensureLayout()
  const queue = readQueue()
  const lock = readLock()
  let run = null
  if (lock) {
    try {
      run = readRun(lock.runId).run
    } catch {
      run = null
    }
  }
  const recentRuns = listRunIds()
    .map((runId) => {
      try {
        const item = readRun(runId).run
        return {
          id: item.id,
          status: item.status,
          feature: item.feature,
          startedAt: item.startedAt,
          mergedAt: item.mergedAt ?? null,
          mainSha: item.mainSha ?? null,
        }
      } catch {
        return null
      }
    })
    .filter(Boolean)
    .sort((left, right) => String(right.startedAt).localeCompare(String(left.startedAt)))
    .slice(0, 10)
  printJson({
    branch: currentBranch() || null,
    clean: statusLines().length === 0,
    mainSha: git(['rev-parse', 'main']),
    queue: queue.items,
    paused: readJson(PAUSED_FILE, null),
    lock,
    activeRun: run
      ? { id: run.id, status: run.status, feature: run.feature, branch: run.branch, baseSha: run.baseSha, sessionId: run.sessionId ?? null }
      : null,
    recentRuns,
    report: existsSync(LATEST_REPORT_FILE) ? rel(LATEST_REPORT_FILE) : null,
  })
  return 0
}

function cmdHelp() {
  console.log(`Local-only KZ-Rush feature factory

Usage:
  node .agents/skills/delivering-features-locally/scripts/factory.mjs <command> [arguments]

Queue and inspect:
  status                       Show queue, lock, pause, branch, and recent runs
  enqueue <feature-number>     Queue an existing active features/backlog/#N .../request.md

Agent lifecycle:
  take [--session-id ID]       Claim the next item and create its factory branch
  verify [--session-id ID]     Run lint + build and record evidence for the claimed run
  finish [--session-id ID] [--type TYPE]
                                Verify, squash merge into local main, write the report
  block [--session-id ID] --reason "..."
                               Pause the factory and leave main untouched
  resume [--session-id ID]     Clear a resolved pause and return to the run branch
  abandon [--session-id ID] --confirm
                               Drop the lock without merging; keep the branch for inspection

Only take/verify/finish are part of a normal run. Never bypass finish to push or
edit main by hand. There is no remote, PR, GitHub, or CI in this design.
`);
  return 0
}

const COMMANDS = {
  status: cmdStatus,
  enqueue: cmdEnqueue,
  take: cmdTake,
  verify: cmdVerify,
  finish: cmdFinish,
  block: cmdBlock,
  resume: cmdResume,
  abandon: cmdAbandon,
  help: cmdHelp,
}

try {
  const command = COMMANDS[COMMAND]
  if (!command) die(`unknown command "${COMMAND}" (run "help" for usage)`)
  process.exitCode = command() ?? 0
} catch (error) {
  if (error instanceof FactoryError) {
    console.error(`factory: ${error.message}`)
  } else {
    console.error(error instanceof Error ? error.stack ?? error.message : error)
  }
  process.exitCode = 1
}
