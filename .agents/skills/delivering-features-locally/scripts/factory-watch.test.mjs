import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { hostname, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  acquireWatcherLock,
  buildFactoryPrompt,
  evaluateFactoryStatus,
  factoryStateFingerprint,
  parseArgs,
  readWatcherLock,
  releaseWatcherLock,
  updateWatcherLock,
} from './factory-watch.mjs'

function readyStatus(overrides = {}) {
  return {
    branch: 'main',
    clean: true,
    mainSha: 'abc123',
    queue: [
      { number: 21, slug: 'surveys-page-height', enqueuedAt: '2026-12-27T06:31:50.726Z' },
      { number: 22, slug: 'next-feature', enqueuedAt: '2026-12-27T06:31:50.800Z' },
    ],
    paused: null,
    lock: null,
    activeRun: null,
    recentRuns: [],
    report: null,
    ...overrides,
  }
}

test('a clean, idle, unpaused main checkout with queue work is actionable', () => {
  const decision = evaluateFactoryStatus(readyStatus())
  assert.equal(decision.actionable, true)
  assert.equal(decision.code, 'ready')
  assert.deepEqual(decision.nextFeature, { number: 21, slug: 'surveys-page-height' })
  assert.equal(decision.queueLength, 2)
  assert.match(decision.message, /#21 surveys-page-height/)
})

test('paused, locked, empty, dirty, and non-main states never trigger', () => {
  const paused = evaluateFactoryStatus(
    readyStatus({ paused: { runId: 'run-1', reason: 'needs a decision', at: '2026-12-27T07:00:00Z' } }),
  )
  assert.equal(paused.actionable, false)
  assert.equal(paused.code, 'paused')
  assert.match(paused.message, /needs a decision/)

  const busy = evaluateFactoryStatus(
    readyStatus({
      lock: { runId: 'run-1', feature: 21, branch: 'factory/21-surveys-page-height' },
    }),
  )
  assert.equal(busy.actionable, false)
  assert.equal(busy.code, 'busy')
  assert.match(busy.message, /#21/)

  const idle = evaluateFactoryStatus(readyStatus({ queue: [] }))
  assert.equal(idle.actionable, false)
  assert.equal(idle.code, 'idle')

  const dirty = evaluateFactoryStatus(readyStatus({ clean: false }))
  assert.equal(dirty.actionable, false)
  assert.equal(dirty.code, 'dirty')

  const wrongBranch = evaluateFactoryStatus(
    readyStatus({ branch: 'factory/21-surveys-page-height' }),
  )
  assert.equal(wrongBranch.actionable, false)
  assert.equal(wrongBranch.code, 'not-main')

  const detached = evaluateFactoryStatus(readyStatus({ branch: null }))
  assert.equal(detached.actionable, false)
  assert.equal(detached.code, 'not-main')
})

test('malformed status is rejected instead of triggering', () => {
  assert.throws(() => evaluateFactoryStatus(null), /non-object/)
  assert.throws(() => evaluateFactoryStatus({ queue: 'nope' }), /no queue array/)
  assert.throws(
    () => evaluateFactoryStatus(readyStatus({ queue: [{}] })),
    /invalid first queue item/,
  )
})

test('the state fingerprint detects queue, lock, pause, and main changes', () => {
  const original = readyStatus()
  const fingerprint = factoryStateFingerprint(original)
  assert.equal(factoryStateFingerprint(readyStatus()), fingerprint)
  assert.notEqual(
    factoryStateFingerprint(readyStatus({ queue: [original.queue[0]] })),
    fingerprint,
  )
  assert.notEqual(
    factoryStateFingerprint(readyStatus({ mainSha: 'def456' })),
    fingerprint,
  )
  assert.notEqual(
    factoryStateFingerprint(readyStatus({ paused: { reason: 'blocked' } })),
    fingerprint,
  )
})

test('the worker prompt explicitly asks for take and the auto feature workflow', () => {
  const prompt = buildFactoryPrompt({
    root: '/tmp/kz-rush-sandbox',
    feature: { number: 21, slug: 'surveys-page-height' },
  })
  assert.match(prompt, /factory\.mjs take/)
  assert.match(prompt, /#21 surveys-page-height/)
  assert.match(prompt, /developing-features/)
  assert.match(prompt, /in auto mode/)
  assert.match(prompt, /do not start, stop, or edit the queue watcher/i)
})

test('CLI options default, override the interval, and reject bad input', () => {
  assert.deepEqual(parseArgs([], {}), {
    once: false,
    dryRun: false,
    help: false,
    intervalSeconds: 30,
  })
  assert.deepEqual(parseArgs(['--once', '--dry-run', '--interval', '5'], {}), {
    once: true,
    dryRun: true,
    help: false,
    intervalSeconds: 5,
  })
  assert.equal(parseArgs(['--interval=12.5'], {}).intervalSeconds, 12.5)
  assert.equal(parseArgs([], { FACTORY_WATCH_INTERVAL: '45' }).intervalSeconds, 45)
  assert.throws(() => parseArgs(['--interval', '0'], {}), /at least 1/)
  assert.throws(() => parseArgs(['--interval', 'soon'], {}), /at least 1/)
  assert.throws(() => parseArgs(['--unknown'], {}), /unknown argument/)
  assert.throws(() => parseArgs(['--interval'], {}), /needs a number/)
})

test('the watcher lock is exclusive, records the worker pid, and can be released', () => {
  const directory = mkdtempSync(join(tmpdir(), 'factory-watch-test-'))
  const lockFile = join(directory, 'watcher.lock.json')
  try {
    const first = acquireWatcherLock(lockFile)
    assert.equal(first.acquired, true)
    assert.equal(first.lock.pid, process.pid)
    assert.equal(first.lock.childPid, null)

    const second = acquireWatcherLock(lockFile)
    assert.equal(second.acquired, false)
    assert.equal(second.lock.token, first.lock.token)

    updateWatcherLock(lockFile, first.lock.token, { childPid: 12345 })
    assert.equal(readWatcherLock(lockFile).childPid, 12345)
    assert.throws(() => updateWatcherLock(lockFile, 'wrong-token', { childPid: null }), /no longer owns/)

    assert.equal(releaseWatcherLock(lockFile, 'wrong-token'), false)
    assert.ok(readWatcherLock(lockFile))
    assert.equal(releaseWatcherLock(lockFile, first.lock.token), true)
    assert.equal(readWatcherLock(lockFile), null)

    const again = acquireWatcherLock(lockFile)
    assert.equal(again.acquired, true)
    assert.equal(releaseWatcherLock(lockFile, again.lock.token), true)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

test('a dead same-host watcher lock is reclaimed and its pid no longer blocks triggers', () => {
  const directory = mkdtempSync(join(tmpdir(), 'factory-watch-test-'))
  const lockFile = join(directory, 'watcher.lock.json')
  try {
    writeFileSync(
      lockFile,
      JSON.stringify({
        version: 1,
        pid: 999_999_999,
        hostname: hostname(),
        childPid: null,
        startedAt: '2026-12-27T00:00:00.000Z',
        token: 'stale-token',
      }),
    )
    const acquired = acquireWatcherLock(lockFile)
    assert.equal(acquired.acquired, true)
    assert.notEqual(acquired.lock.token, 'stale-token')
    assert.equal(releaseWatcherLock(lockFile, acquired.lock.token), true)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

test(
  '--once runs one fake DSH session, passes the take prompt, and leaves the claimed run locked',
  { skip: process.platform === 'win32' },
  () => {
    const base = mkdtempSync(join(tmpdir(), 'factory-watch-e2e-'))
    const repo = join(base, 'repo')
    const canonicalRepo = join(realpathSync(base), 'repo')
    const recordFile = join(base, 'fake-dsh-record.json')
    const sourceDir = dirname(fileURLToPath(import.meta.url))
    const scriptsDir = join(repo, '.agents', 'skills', 'delivering-features-locally', 'scripts')
    let watcherOutput = ''

    const git = (...args) =>
      execFileSync('git', args, { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

    try {
      mkdirSync(scriptsDir, { recursive: true })
      for (const file of ['factory.mjs', 'factory-watch.mjs', 'factory-watch-headless.patch.yml']) {
        copyFileSync(join(sourceDir, file), join(scriptsDir, file))
      }
      mkdirSync(join(repo, 'features', '#1 temp-feature'), { recursive: true })
      writeFileSync(
        join(repo, 'features', '#1 temp-feature', 'request.md'),
        '# Temp feature\n\nA fake request used only by the watcher test.\n',
      )
      writeFileSync(join(repo, '.gitignore'), '.agents/\nfeatures/\n')
      git('init', '-b', 'main')
      git('config', 'user.email', 'factory-watch-test@example.invalid')
      git('config', 'user.name', 'Factory Watch Test')
      git('add', '.gitignore')
      git('commit', '-m', 'test: initialize temporary repository')
      execFileSync(
        process.execPath,
        [join(scriptsDir, 'factory.mjs'), 'enqueue', '1'],
        { cwd: repo, encoding: 'utf8' },
      )

      const fakeDsh = join(base, 'fake-dsh.mjs')
      writeFileSync(
        fakeDsh,
        [
          '#!/usr/bin/env node',
          "import { execFileSync } from 'node:child_process'",
          "import { writeFileSync } from 'node:fs'",
          "import { join } from 'node:path'",
          'const chunks = []',
          'for await (const chunk of process.stdin) chunks.push(chunk)',
          "const prompt = Buffer.concat(chunks).toString('utf8')",
          'writeFileSync(process.env.FAKE_DSH_RECORD, JSON.stringify({ args: process.argv.slice(2), cwd: process.cwd(), prompt }))',
          "const factory = join(process.cwd(), '.agents', 'skills', 'delivering-features-locally', 'scripts', 'factory.mjs')",
          'execFileSync(process.execPath, [factory, \'take\'], { cwd: process.cwd(), encoding: \'utf8\' })',
          "console.log(JSON.stringify({ type: 'session', sessionId: 'session-fake-e2e' }))",
          "console.log(JSON.stringify({ type: 'final', reason: { kind: 'completed' }, text: 'fake worker done' }))",
          '',
        ].join('\n'),
      )
      chmodSync(fakeDsh, 0o755)

      watcherOutput = execFileSync(
        process.execPath,
        [join(scriptsDir, 'factory-watch.mjs'), '--once'],
        {
          cwd: repo,
          encoding: 'utf8',
          env: {
            ...process.env,
            PATH: `${dirname(process.execPath)}${process.env.PATH ? `:${process.env.PATH}` : ''}`,
            FACTORY_WATCH_DSH_BIN: fakeDsh,
            FAKE_DSH_RECORD: recordFile,
          },
        },
      )

      if (!existsSync(recordFile)) {
        const logFile = join(repo, 'features', 'factory', 'watcher.log')
        throw new Error(
          `fake DSH record missing.\nWatcher output:\n${watcherOutput}\nWatcher log:\n${
            existsSync(logFile) ? readFileSync(logFile, 'utf8') : '(missing)'
          }`,
        )
      }
      const record = JSON.parse(readFileSync(recordFile, 'utf8'))
      assert.equal(record.cwd, canonicalRepo)
      assert.ok(record.args.includes('--profile'))
      assert.equal(record.args[record.args.indexOf('--profile') + 1], 'headless')
      assert.equal(record.args[record.args.indexOf('--permission-mode') + 1], 'workspace-write')
      assert.equal(record.args[record.args.indexOf('--approval-policy') + 1], 'never')
      assert.ok(record.args.includes('--json'))
      assert.equal(record.args.at(-1), '-')
      assert.equal(
        record.args[record.args.indexOf('--patch') + 1],
        join(canonicalRepo, '.agents', 'skills', 'delivering-features-locally', 'scripts', 'factory-watch-headless.patch.yml'),
      )
      assert.equal(
        record.args[record.args.indexOf('--add-dir') + 1],
        join(canonicalRepo, '.git'),
      )
      assert.match(record.prompt, /factory\.mjs take/)
      assert.match(record.prompt, /#1 temp-feature/)
      assert.match(record.prompt, /in auto mode/)
      assert.match(watcherOutput, /session-fake-e2e/)
      assert.match(watcherOutput, /final completed/)

      const status = JSON.parse(
        execFileSync(
          process.execPath,
          [join(scriptsDir, 'factory.mjs'), 'status'],
          { cwd: repo, encoding: 'utf8' },
        ),
      )
      assert.equal(status.branch, 'factory/1-temp-feature')
      assert.equal(status.lock.feature, 1)
      assert.equal(status.queue.length, 0)
      assert.equal(existsSync(join(repo, 'features', 'factory', 'watcher.lock.json')), false)

      const watchLog = readFileSync(join(repo, 'features', 'factory', 'watcher.log'), 'utf8')
      assert.match(watchLog, /DSH worker exited with code 0; session session-fake-e2e; final completed/)
      assert.match(watchLog, /watcher stopped/)
    } finally {
      rmSync(base, { recursive: true, force: true })
    }
  },
)
