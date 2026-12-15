#!/usr/bin/env node
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { connect } from 'node:net'
import { constants, tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const WEB_APP = path.join(ROOT, 'apps', 'web')
const DEFAULT_CONFIG = path.join(ROOT, 'scripts', 'web-quality.config.json')
const PORT = 4000
const BUILT_APP_URL = `http://localhost:${PORT}`
const LOGIN_PATH = '/login'
// The web app and the server already default to these in development; naming them here
// lets the script check the server before it builds.
const DEFAULT_ENVIRONMENT = {
  VITE_BALCATO_SERVER_APP_URL: 'http://localhost:4444',
}
// A measured build never uploads source maps to Sentry nor sends analytics.
const FIXED_ENVIRONMENT = {
  NODE_ENV: 'production',
  VITE_BALCATO_WEB_APP_MODE: 'dev',
  BALCATO_WEB_APP_MODE: 'dev',
  VITE_POSTHOG_ENABLED: 'false',
}
// The public development account that `db:seed` creates; only used on this machine.
const SEED_CREDENTIALS = {
  email: 'balcato.team+manager@gmail.com',
  password: '12345678',
}
const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '[::1]']
const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo']
const METRIC_AUDITS = {
  lcp: 'largest-contentful-paint',
  tbt: 'total-blocking-time',
  cls: 'cumulative-layout-shift',
}
const USAGE = `Usage: node scripts/check-web-quality.mjs [options]

Builds the web app for production, serves it on ${BUILT_APP_URL}, measures the
pages with Lighthouse, checks each metric against the limits declared in the config
and stops what it started. Port ${PORT} must be free, and the local server and its
database must be running: the built pages depend on them.

Options:
  --base <url>      Measure an application that is already running; no build, no server
  --config <path>   Thresholds file (default: scripts/web-quality.config.json)
  --route <name>    Check only the route with this name (repeatable)
  --runs <n>        Lighthouse runs per route and preset (default: 3; the median is checked)
  --json <path>     Write the full result as JSON
  --help            Show this message

Build variables come from the shell and apps/web/.env*. The measured build always runs in
dev mode, with Sentry and PostHog off.

Authenticated routes sign in with WEB_QUALITY_EMAIL and WEB_QUALITY_PASSWORD. On a local
address they default to the seeded Manager account (pnpm --filter server db:seed).`

export function median(values) {
  if (values.length === 0) throw new Error('median requires at least one value')
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle]
}

export function extractMetrics(report) {
  const metrics = {}
  for (const category of CATEGORIES) {
    const score = report.categories?.[category]?.score
    if (typeof score === 'number') metrics[category] = Math.round(score * 100)
  }
  for (const [name, auditId] of Object.entries(METRIC_AUDITS)) {
    const value = report.audits?.[auditId]?.numericValue
    if (typeof value === 'number') metrics[name] = value
  }
  return metrics
}

export function medianMetrics(runs) {
  const names = new Set(runs.flatMap((metrics) => Object.keys(metrics)))
  const result = {}
  for (const name of names) {
    const values = runs.map((metrics) => metrics[name]).filter(Number.isFinite)
    if (values.length > 0) result[name] = median(values)
  }
  return result
}

/**
 * Compares measured metrics with thresholds. Category thresholds are minimum scores
 * (`{ "min": 90 }`); `lcp`, `tbt` and `cls` thresholds are upper limits (`{ "max": 2500 }`).
 */
export function evaluate(metrics, thresholds) {
  const failures = []
  for (const [name, rule] of Object.entries(thresholds)) {
    const value = metrics[name]
    if (!Number.isFinite(value)) {
      failures.push({ metric: name, reason: 'missing', value: null, rule })
      continue
    }
    if (rule.min !== undefined && value < rule.min)
      failures.push({ metric: name, reason: 'below-minimum', value, rule })
    if (rule.max !== undefined && value > rule.max)
      failures.push({ metric: name, reason: 'above-maximum', value, rule })
  }
  return failures
}

export function validateConfig(config) {
  const errors = []
  if (!config || !Array.isArray(config.routes) || config.routes.length === 0)
    return ['config.routes must be a non-empty array']
  const known = new Set([...CATEGORIES, ...Object.keys(METRIC_AUDITS)])
  for (const route of config.routes) {
    const label = route?.name ?? '(unnamed route)'
    if (!route?.name || !route?.path?.startsWith('/'))
      errors.push(`${label}: name and a path starting with "/" are required`)
    if (!route?.presets || Object.keys(route.presets).length === 0)
      errors.push(`${label}: at least one preset (mobile or desktop) is required`)
    for (const [preset, thresholds] of Object.entries(route?.presets ?? {})) {
      if (!['mobile', 'desktop'].includes(preset))
        errors.push(`${label}: unknown preset "${preset}"`)
      for (const [metric, rule] of Object.entries(thresholds)) {
        if (!known.has(metric))
          errors.push(`${label}/${preset}: unknown metric "${metric}"`)
        else if (rule.min === undefined && rule.max === undefined)
          errors.push(`${label}/${preset}/${metric}: "min" or "max" is required`)
      }
    }
  }
  return errors
}

export function parseArguments(argv) {
  const options = {
    base: null,
    config: DEFAULT_CONFIG,
    routes: [],
    runs: 3,
    json: null,
    help: false,
  }
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    const next = () => {
      const value = argv[(index += 1)]
      if (value === undefined) throw new Error(`${argument} requires a value`)
      return value
    }
    if (argument === '--help') options.help = true
    else if (argument === '--base') options.base = next().replace(/\/+$/, '')
    else if (argument === '--config') options.config = path.resolve(next())
    else if (argument === '--route') options.routes.push(next())
    else if (argument === '--json') options.json = path.resolve(next())
    else if (argument === '--runs') {
      options.runs = Number(next())
      if (!Number.isInteger(options.runs) || options.runs < 1)
        throw new Error('--runs must be a positive integer')
    } else throw new Error(`Unknown option: ${argument}`)
  }
  return options
}

function formatValue(metric, value) {
  if (!Number.isFinite(value)) return 'n/a'
  if (metric === 'cls') return value.toFixed(3)
  if (metric === 'lcp' || metric === 'tbt') return `${Math.round(value)} ms`
  return String(Math.round(value))
}

function formatRule(rule) {
  return rule.min !== undefined ? `>= ${rule.min}` : `<= ${rule.max}`
}

export function buildEnvironment(environment) {
  const result = { ...environment }
  for (const [name, value] of Object.entries(DEFAULT_ENVIRONMENT))
    if (!result[name]) result[name] = value
  return { ...result, ...FIXED_ENVIRONMENT }
}

const startedProcesses = new Set()

/** Starts a command in its own process group, so that stopping it reaches its children. */
export function startProcess(command, args, options) {
  const child = spawn(command, args, { ...options, detached: true })
  startedProcesses.add(child)
  child.once('exit', () => startedProcesses.delete(child))
  child.once('error', () => startedProcesses.delete(child))
  return child
}

function signalProcess(child, signal) {
  if (!child.pid) return
  try {
    process.kill(-child.pid, signal)
  } catch (error) {
    if (error.code !== 'ESRCH') throw error
  }
}

function hasExited(child) {
  return child.exitCode !== null || child.signalCode !== null
}

export async function stopProcess(child, { grace = 5000 } = {}) {
  if (!child.pid || hasExited(child)) return
  const exited = new Promise((resolve) => child.once('exit', resolve))
  signalProcess(child, 'SIGTERM')
  const timer = setTimeout(() => signalProcess(child, 'SIGKILL'), grace)
  await exited
  clearTimeout(timer)
}

export function runProcess(command, args, { timeout, ...options } = {}) {
  return new Promise((resolve, reject) => {
    const child = startProcess(command, args, options)
    const timer = timeout && setTimeout(() => signalProcess(child, 'SIGKILL'), timeout)
    child.once('error', reject)
    child.once('exit', (code, signal) => {
      clearTimeout(timer)
      if (code === 0) resolve()
      else
        reject(
          new Error(
            `${path.basename(command)} failed (${signal ?? `exit code ${code}`}): ${args.join(' ')}`,
          ),
        )
    })
  })
}

/**
 * Stops whatever is still running however the script ends. SIGINT is the signal that
 * makes Lighthouse close its Chrome.
 */
function stopStartedProcessesOnExit(cleanUp) {
  process.on('exit', () => {
    for (const child of startedProcesses) signalProcess(child, 'SIGINT')
    cleanUp()
  })
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'])
    process.on(signal, () => process.exit(128 + constants.signals[signal]))
}

export function isPortInUse(port) {
  return new Promise((resolve) => {
    const socket = connect({ port, host: 'localhost' })
    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('error', () => resolve(false))
  })
}

async function assertPortIsFree() {
  if (await isPortInUse(PORT))
    throw new Error(
      `Port ${PORT} is already in use. Stop that application, or measure it with --base ${BUILT_APP_URL}.`,
    )
}

export async function waitForServer(url, server, { timeout = 60000 } = {}) {
  const deadline = Date.now() + timeout
  let lastStatus = null
  while (Date.now() < deadline) {
    if (hasExited(server)) throw new Error('The web app server stopped before answering.')
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(5000) })
      lastStatus = response.status
      if (response.status < 500) return
    } catch {
      // Not listening yet.
    }
    await sleep(500)
  }
  throw new Error(
    `The web app did not answer ${url} in time${lastStatus ? ` (last status: ${lastStatus})` : ''}.`,
  )
}

function loadBuildEnvironment() {
  const require = createRequire(path.join(WEB_APP, 'package.json'))
  const { loadEnv } = require('vite')
  return buildEnvironment({ ...loadEnv('production', WEB_APP, ''), ...process.env })
}

async function assertServerIsReachable(url) {
  try {
    await fetch(url, { signal: AbortSignal.timeout(10000) })
  } catch {
    throw new Error(`Cannot reach the server at ${url}. Start it and its database first.`)
  }
}

async function buildAndServe() {
  await assertPortIsFree()
  const env = loadBuildEnvironment()
  await assertServerIsReachable(env.VITE_BALCATO_SERVER_APP_URL)

  console.log('Building the web app for production...')
  await runProcess('pnpm', ['--filter', 'web', 'build'], {
    cwd: ROOT,
    env,
    stdio: ['ignore', 'inherit', 'inherit'],
  })

  await assertPortIsFree()
  console.log(`Serving the build on ${BUILT_APP_URL}...`)
  // The same command as `apps/web/Dockerfile`.
  const server = startProcess(
    process.execPath,
    ['--import', './.output/server/instrument.server.mjs', '.output/server/index.mjs'],
    {
      cwd: WEB_APP,
      env: { ...env, PORT: String(PORT), HOST: 'localhost' },
      stdio: ['ignore', 'ignore', 'inherit'],
    },
  )
  try {
    await waitForServer(`${BUILT_APP_URL}${LOGIN_PATH}`, server)
  } catch (error) {
    await stopProcess(server)
    throw error
  }
  return server
}

/** The seeded account is public, so it is never tried against a remote address. */
export function resolveCredentials(environment, base) {
  const { WEB_QUALITY_EMAIL: email, WEB_QUALITY_PASSWORD: password } = environment
  if (email && password) return { email, password }
  if (!email && !password && LOOPBACK_HOSTS.includes(new URL(base).hostname))
    return SEED_CREDENTIALS
  throw new Error(
    'Authenticated routes need WEB_QUALITY_EMAIL and WEB_QUALITY_PASSWORD (see --help).',
  )
}

async function loadPlaywright() {
  const require = createRequire(path.join(WEB_APP, 'package.json'))
  return require('@playwright/test')
}

async function signIn(page, base, { email, password }) {
  await page.goto(`${base}${LOGIN_PATH}`)
  // Until the page hydrates, submitting reloads it instead of signing in.
  await page.waitForLoadState('networkidle')
  await page.getByLabel('E-mail', { exact: true }).fill(email)
  await page.getByLabel('Senha', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Entrar no Balcato' }).click()
  try {
    await page.waitForURL((url) => url.pathname !== LOGIN_PATH, { timeout: 30000 })
  } catch {
    const [message] = await page.getByRole('alert').allInnerTexts()
    throw new Error(`Could not sign in as ${email}${message ? `: ${message}` : '.'}`)
  }
}

/**
 * Opens the browser that measures the authenticated routes. Lighthouse joins it instead of
 * receiving the session as a `Cookie` header: Chrome drops that header on a redirect, such
 * as the one that adds the default filters to a list page.
 */
async function openSignedInBrowser({ chromium, base, credentials, workDirectory }) {
  const profile = path.join(workDirectory, 'profile')
  const context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    args: ['--remote-debugging-port=0'],
  })
  try {
    const page = context.pages()[0] ?? (await context.newPage())
    await signIn(page, base, credentials)
    await page.goto('about:blank')
    const [port] = readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(
      '\n',
    )
    return { port, close: () => context.close() }
  } catch (error) {
    await context.close()
    throw error
  }
}

/** Looks for the hot reload client, which only the Vite dev server sends. */
export function looksLikeDevelopmentServer(html) {
  return /\/@vite\/client|\/@react-refresh|\/@id\//.test(html)
}

async function warnIfDevelopmentServer(base) {
  try {
    const html = await (await fetch(`${base}${LOGIN_PATH}`)).text()
    if (looksLikeDevelopmentServer(html))
      console.warn(
        `warning: ${base} looks like a Vite dev server; measure a production build for real numbers.`,
      )
  } catch {
    throw new Error(
      `Cannot reach ${base}. Start the application, or drop --base to build and serve it.`,
    )
  }
}

async function runLighthouse({ url, preset, browserPort, chromePath, outputPath }) {
  const bin = path.join(ROOT, 'node_modules', '.bin', 'lighthouse')
  const args = [
    url,
    browserPort ? `--port=${browserPort}` : '--chrome-flags=--headless=new --no-sandbox',
    '--output=json',
    `--output-path=${outputPath}`,
    `--only-categories=${CATEGORIES.join(',')}`,
    '--quiet',
  ]
  if (preset === 'desktop') args.push('--preset=desktop')
  await runProcess(bin, args, {
    // On WSL, Lighthouse creates its Chrome profile in the current directory.
    cwd: path.dirname(outputPath),
    stdio: ['ignore', 'ignore', 'inherit'],
    timeout: 300000,
    env: { ...process.env, CHROME_PATH: chromePath },
  })
  return JSON.parse(readFileSync(outputPath, 'utf8'))
}

async function measureRoutes({
  routes,
  base,
  runCount,
  browserPort,
  chromePath,
  workDirectory,
}) {
  const results = []
  for (const route of routes) {
    for (const [preset, thresholds] of Object.entries(route.presets)) {
      const runs = []
      for (let run = 1; run <= runCount; run += 1) {
        console.log(`Measuring ${route.name} (${preset}, run ${run} of ${runCount})...`)
        const report = await runLighthouse({
          url: `${base}${route.path}`,
          preset,
          browserPort: route.auth ? browserPort : null,
          chromePath,
          outputPath: path.join(workDirectory, `${route.name}-${preset}-${run}.json`),
        })
        const { pathname } = new URL(report.finalDisplayedUrl)
        if (pathname !== new URL(route.path, base).pathname)
          throw new Error(
            `${route.name}: redirected to ${pathname}, so ${route.path} was not measured.`,
          )
        runs.push(extractMetrics(report))
      }
      const metrics = medianMetrics(runs)
      const failures = evaluate(metrics, thresholds)
      results.push({
        route: route.name,
        preset,
        runs: runs.length,
        metrics,
        thresholds,
        failures,
      })
    }
  }
  return results
}

async function main() {
  const options = parseArguments(process.argv.slice(2))
  if (options.help) {
    console.log(USAGE)
    return 0
  }
  const config = JSON.parse(readFileSync(options.config, 'utf8'))
  const configErrors = validateConfig(config)
  if (configErrors.length > 0) {
    for (const error of configErrors) console.error(`config error: ${error}`)
    return 2
  }
  const routes = config.routes.filter(
    (route) => options.routes.length === 0 || options.routes.includes(route.name),
  )
  if (routes.length === 0) {
    console.error(`No route matches: ${options.routes.join(', ')}`)
    return 2
  }

  const base = options.base ?? BUILT_APP_URL
  const credentials = routes.some((route) => route.auth)
    ? resolveCredentials(process.env, base)
    : null
  const { chromium } = await loadPlaywright()
  const chromePath = chromium.executablePath()
  if (!existsSync(chromePath))
    throw new Error(
      'Chromium is missing: run pnpm --filter web exec playwright install chromium',
    )

  const workDirectory = mkdtempSync(path.join(tmpdir(), 'web-quality-'))
  const removeWorkDirectory = () =>
    rmSync(workDirectory, { recursive: true, force: true })
  stopStartedProcessesOnExit(removeWorkDirectory)

  let server = null
  let browser = null
  let results
  try {
    if (options.base) await warnIfDevelopmentServer(base)
    else server = await buildAndServe()
    if (credentials)
      browser = await openSignedInBrowser({ chromium, base, credentials, workDirectory })
    results = await measureRoutes({
      routes,
      base,
      runCount: options.runs,
      browserPort: browser?.port,
      chromePath,
      workDirectory,
    })
  } finally {
    if (browser) await browser.close()
    if (server) await stopProcess(server)
    removeWorkDirectory()
  }

  for (const result of results) {
    console.log(`\n${result.route} (${result.preset}, median of ${result.runs})`)
    for (const [metric, rule] of Object.entries(result.thresholds)) {
      const failed = result.failures.some((failure) => failure.metric === metric)
      console.log(
        `  ${failed ? 'FAIL' : 'ok  '} ${metric.padEnd(15)} ${formatValue(metric, result.metrics[metric]).padStart(9)}  (required ${formatRule(rule)})`,
      )
    }
  }
  if (options.json) writeFileSync(options.json, `${JSON.stringify(results, null, 2)}\n`)

  const failedCount = results.reduce((total, result) => total + result.failures.length, 0)
  console.log(
    failedCount === 0
      ? '\nWeb quality check passed.'
      : `\nWeb quality check failed: ${failedCount} metric(s) outside the limits.`,
  )
  return failedCount === 0 ? 0 : 1
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(
    (code) => process.exit(code),
    (error) => {
      console.error(error instanceof Error ? error.message : error)
      process.exit(2)
    },
  )
}
