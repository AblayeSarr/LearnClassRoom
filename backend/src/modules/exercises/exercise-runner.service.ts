import { isDeepStrictEqual } from 'node:util'
import { spawnSync } from 'node:child_process'

import type { Exercise, ExerciseTest } from './exercise.model.js'
import { runInTempDir, type ProcessResult } from './process-runner.js'
import { checkHtmlTest, renderHtmlDocument } from './html-checks.js'
import { testName } from './exercise-result.js'
import { checkCssTest, parseCss } from './css-checks.js'

export const RESULT_MARKER = '__LEARNCLASS_RESULT__'

// ============================================
// Types de résultat (ré-exportés)
// ============================================

export type {
  ExerciseErrorType,
  ExerciseRunError,
  ExerciseTestResult,
  ExerciseRunResult,
} from './exercise-result.js'

import type {
  ExerciseRunError,
  ExerciseRunResult,
  ExerciseTestResult,
} from './exercise-result.js'

type HtmlTest = Extract<ExerciseTest, { kind: 'html' }>
type CssTest = Extract<ExerciseTest, { kind: 'css' }>
type ExpressionTest = Extract<ExerciseTest, { kind: 'expression' }>
type FunctionTest = Extract<ExerciseTest, { kind: 'function' }>
type HarnessTest = ExpressionTest | FunctionTest

// ============================================
// Options
// ============================================

const DEFAULT_TIMEOUT_MS = Number(process.env.EXERCISE_TIMEOUT_MS ?? 5_000)
const NODE_BIN = process.execPath

// Preload Node : retire l'accès aux opérations sensibles pour le code apprenant.
const PYTHON_SITE_CUSTOMIZE = `
import sys as __sys
__BLOCKED = {
    'os.kill', 'os.killpg', 'os.system', 'os.popen', 'os.exec', 'os.execl', 'os.execle',
    'os.execlp', 'os.execlpe', 'os.execv', 'os.execve', 'os.execvp', 'os.execvpe',
    'os.spawnl', 'os.spawnle', 'os.spawnlp', 'os.spawnlpe', 'os.spawnv', 'os.spawnve',
    'os.spawnvp', 'os.spawnvpe', 'os.posix_spawn', 'os.posix_spawnp', 'os.fork',
    'os.forkpty', 'os.openpty', 'os.setuid', 'os.setgid', 'os.seteuid', 'os.setegid',
    'os.setreuid', 'os.setregid', 'os.chown', 'os.chmod', 'os.setsid', 'subprocess.Popen',
    'os.startfile', 'os.remove', 'os.unlink', 'os.rmdir', 'os.removedirs', 'shutil.rmtree',
    'os.rename', 'os.replace', 'os.symlink', 'os.link', 'pty.spawn',
}
def __audit(event, args):
    if event in __BLOCKED or event.startswith('os.exec') or event.startswith('os.spawn') or event.startswith('subprocess'):
        raise PermissionError('Operation not permitted: ' + event)
__sys.addaudithook(__audit)
`

const NODE_LOCKDOWN_PRELOAD = `
const __block = () => { throw new Error('Operation not permitted') }
const __def = (obj, key, value) => { try { Object.defineProperty(obj, key, { value, configurable: false, writable: false }) } catch {} }
__def(process, 'kill', __block)
__def(process, 'ppid', 0)
__def(process, 'binding', __block)
__def(process, 'dlopen', __block)
__def(process, 'abort', __block)
__def(process, 'reallyExit', __block)
__def(process, '_linkedBinding', __block)
`

const PHP_DISABLED_FUNCTIONS = [
  'exec', 'system', 'shell_exec', 'passthru', 'proc_open', 'popen',
  'proc_close', 'proc_terminate', 'proc_nice', 'pcntl_exec', 'dl',
  'mail', 'syslog', 'openlog', 'ftp_connect', 'fsockopen', 'pfsockopen',
  'stream_socket_client', 'socket_create', 'curl_init',
  'posix_kill', 'posix_setuid', 'posix_setgid', 'posix_seteuid', 'posix_setegid', 'kill', 'posix_mkfifo',
].join(',')

// ============================================
// Registre de langages externes (extensible)
// ============================================

/**
 * Ajoute un langage exécuté par un runtime externe SANS modifier le reste du système.
 * Seuls les tests `no_error` et `stdout` sont supportés (pas de harness `function`).
 */
export interface ExternalLanguageConfig {
  language: string
  /** Binaire du runtime (ex: 'ruby', 'lua', 'go'). Doit être installé. */
  command: string
  /** Nom du fichier temporaire (avec extension appropriée). */
  fileName: string
  /** Arguments insérés avant le fichier. */
  args?: string[]
  /** Filtres `--experimental-permission`-style ou autres flags. */
  leadingArgs?: string[]
  /** Variables d'environnement (aucun secret serveur transmis). */
  env?: Record<string, string>
}

const EXTERNAL_LANGUAGES = new Map<string, ExternalLanguageConfig>()

export function registerLanguage(config: ExternalLanguageConfig): void {
  EXTERNAL_LANGUAGES.set(config.language, config)
}

export function unregisterLanguage(language: string): void {
  EXTERNAL_LANGUAGES.delete(language)
}

export function listExtraLanguages(): string[] {
  return [...EXTERNAL_LANGUAGES.keys()]
}

/** Détecte si un runtime est installé. */
export function isRuntimeAvailable(command: string): boolean {
  try {
    const result = spawnSync(command, ['--version'], { stdio: 'ignore', timeout: 3_000 })
    return !result.error && result.status === 0
  } catch {
    return false
  }
}

// ============================================
// Service
// ============================================

export class ExerciseRunnerService {
  constructor(private readonly timeoutMs: number = DEFAULT_TIMEOUT_MS) {}

  async run(
    exercise: Pick<Exercise, 'language' | 'tests'>,
    code: string,
  ): Promise<ExerciseRunResult> {
    const language = exercise.language
    const tests = Array.isArray(exercise.tests) ? exercise.tests : []

    switch (language) {
      case 'html':
        return this.runHtml(code, tests)
      case 'css':
        return this.runCss(code, tests)
      case 'javascript':
        return this.runScript(code, tests, 'javascript')
      case 'typescript':
        return this.runScript(code, tests, 'typescript')
      case 'python':
        return this.runPython(code, tests)
      case 'php':
        return this.runPhp(code, tests)
      default: {
        const external = EXTERNAL_LANGUAGES.get(language)
        if (external) return this.runExternal(external, code, tests)
        throw new Error(`Langage non supporté : ${String(language)}`)
      }
    }
  }

  // ---------------- Langage externe (registre) ----------------

  private async runExternal(config: ExternalLanguageConfig, code: string, tests: ExerciseTest[]): Promise<ExerciseRunResult> {
    const startedAt = Date.now()
    const language = config.language

    const base = await runInTempDir({
      fileName: config.fileName, content: code, command: config.command, args: config.args ?? [],
      leadingArgs: config.leadingArgs ?? [], env: config.env ?? {}, timeoutMs: this.timeoutMs, stdin: '',
    })
    const baseErrors = collectProcessErrors(base, language)

    const results = await this.collectResults(tests, {
      runProgram: (input) => runInTempDir({
        fileName: config.fileName, content: code, command: config.command, args: config.args ?? [],
        leadingArgs: config.leadingArgs ?? [], env: config.env ?? {}, timeoutMs: this.timeoutMs, stdin: input,
      }),
      harnessResults: new Map(), // pas de harness pour les langages externes
    })

    const errors = baseErrors
    return finalize(language, results, errors, base.stdout, base.stderr, Date.now() - startedAt, errors.length === 0)
  }

  // ---------------- HTML ----------------

  private runHtml(code: string, tests: ExerciseTest[]): ExerciseRunResult {
    const startedAt = Date.now()
    const htmlTests = tests.filter((t): t is HtmlTest => t.kind === 'html')
    const errors: ExerciseRunError[] = []
    let document: Document | null = null

    try {
      document = renderHtmlDocument(code)
    } catch (error) {
      errors.push({ type: 'syntax', message: `HTML invalide : ${errMsg(error)}` })
    }

    const results: ExerciseTestResult[] = htmlTests.map((test, i) =>
      document
        ? checkHtmlTest(document, test, i)
        : { name: testName(test, `Test HTML #${i + 1}`), passed: false, message: 'HTML non analysable' },
    )

    return finalize('html', results, errors, '', '', Date.now() - startedAt)
  }

  // ---------------- CSS ----------------

  private runCss(code: string, tests: ExerciseTest[]): ExerciseRunResult {
    const startedAt = Date.now()
    const cssTests = tests.filter((t): t is CssTest => t.kind === 'css')
    const errors: ExerciseRunError[] = []
    const parsed = parseCss(code)

    if (parsed.error) {
      errors.push({ type: 'syntax', message: `CSS invalide : ${parsed.error}` })
    }

    const results: ExerciseTestResult[] = parsed.root
      ? cssTests.map((test, i) => checkCssTest(parsed.root!, test, i))
      : cssTests.map((test, i) => ({ name: testName(test, `Test CSS #${i + 1}`), passed: false, message: 'CSS non analysable' }))

    return finalize('css', results, errors, '', '', Date.now() - startedAt)
  }

  // ---------------- JavaScript / TypeScript ----------------

  private async runScript(
    code: string,
    tests: ExerciseTest[],
    language: 'javascript' | 'typescript',
  ): Promise<ExerciseRunResult> {
    const fileName = language === 'typescript' ? 'main.ts' : 'main.mjs'
    const startedAt = Date.now()

    const base = await this.runNode(code, fileName, '')
    const baseErrors = collectProcessErrors(base, languageLabel(language))

    const harnessTests = collectHarness(tests)
    let harnessResults = new Map<number, { actual?: unknown; error?: string }>()
    let harnessErrors: ExerciseRunError[] = []

    if (harnessTests.length > 0) {
      const run = await this.runNode(buildJsHarness(code, harnessTests), fileName, '')
      harnessResults = parseMarkers(run.stdout)
      if (!run.ok && harnessResults.size === 0) harnessErrors = collectProcessErrors(run, languageLabel(language))
    }

    const results = await this.collectResults(tests, {
      runProgram: (input) => this.runNode(code, fileName, input),
      harnessResults,
    })

    const errors = [...baseErrors, ...harnessErrors]
    const success = baseErrors.length === 0 && harnessErrors.length === 0

    return finalize(language, results, errors, base.stdout, base.stderr, Date.now() - startedAt, success)
  }

  private runNode(code: string, fileName: string, stdin: string): Promise<ProcessResult> {
    return runInTempDir({
      fileName,
      content: code,
      command: NODE_BIN,
      args: [],
      leadingArgs: (workDir) => [
        '--no-warnings',
        '--experimental-permission',
        `--allow-fs-read=${workDir}`,
        '--import',
        `${workDir}/lockdown.mjs`,
      ],
      env: { NODE_NO_WARNINGS: '1' },
      timeoutMs: this.timeoutMs,
      stdin,
      extraFiles: { 'lockdown.mjs': NODE_LOCKDOWN_PRELOAD },
    })
  }

  // ---------------- Python ----------------

  private async runPython(code: string, tests: ExerciseTest[]): Promise<ExerciseRunResult> {
    const startedAt = Date.now()
    const pythonArgs = ['-P', '-s', '-X', 'utf8']
    const pythonEnv = (workDir: string): Record<string, string> => ({ PYTHONDONTWRITEBYTECODE: '1', PYTHONNOUSERSITE: '1', PYTHONPATH: workDir })

    const base = await runInTempDir({
      fileName: 'main.py', content: code, command: 'python3', args: [],
      leadingArgs: pythonArgs, env: pythonEnv, timeoutMs: this.timeoutMs, stdin: '', extraFiles: { 'sitecustomize.py': PYTHON_SITE_CUSTOMIZE },
    })
    const baseErrors = collectProcessErrors(base, 'Python')

    const harnessTests = collectHarness(tests)
    let harnessResults = new Map<number, { actual?: unknown; error?: string }>()
    let harnessErrors: ExerciseRunError[] = []

    if (harnessTests.length > 0) {
      const run = await runInTempDir({
        fileName: 'main.py', content: buildPythonHarness(code, harnessTests), command: 'python3', args: [],
        leadingArgs: pythonArgs, env: pythonEnv, timeoutMs: this.timeoutMs, stdin: '', extraFiles: { 'sitecustomize.py': PYTHON_SITE_CUSTOMIZE },
      })
      harnessResults = parseMarkers(run.stdout)
      if (!run.ok && harnessResults.size === 0) harnessErrors = collectProcessErrors(run, 'Python')
    }

    const results = await this.collectResults(tests, {
      runProgram: (input) => runInTempDir({
        fileName: 'main.py', content: code, command: 'python3', args: [],
        leadingArgs: pythonArgs, env: pythonEnv, timeoutMs: this.timeoutMs, stdin: input, extraFiles: { 'sitecustomize.py': PYTHON_SITE_CUSTOMIZE },
      }),
      harnessResults,
    })

    const errors = [...baseErrors, ...harnessErrors]
    return finalize('python', results, errors, base.stdout, base.stderr, Date.now() - startedAt, errors.length === 0)
  }

  // ---------------- PHP ----------------

  private async runPhp(code: string, tests: ExerciseTest[]): Promise<ExerciseRunResult> {
    const startedAt = Date.now()
    const phpArgs = (workDir: string): string[] => [
      '-n',
      '-d', 'display_errors=stderr',
      '-d', 'error_reporting=E_ALL',
      '-d', `open_basedir=${workDir}`,
      '-d', `disable_functions=${PHP_DISABLED_FUNCTIONS}`,
    ]

    const base = await runInTempDir({
      fileName: 'main.php', content: code, command: 'php', args: [], leadingArgs: phpArgs, timeoutMs: this.timeoutMs, stdin: '',
    })
    const baseErrors = collectProcessErrors(base, 'PHP')

    const harnessTests = collectHarness(tests, false)
    let harnessResults = new Map<number, { actual?: unknown; error?: string }>()
    let harnessErrors: ExerciseRunError[] = []

    if (harnessTests.length > 0) {
      const run = await runInTempDir({
        fileName: 'main.php', content: buildPhpHarness(code, harnessTests), command: 'php', args: [],
        leadingArgs: phpArgs, timeoutMs: this.timeoutMs, stdin: '',
      })
      harnessResults = parseMarkers(run.stdout)
      if (!run.ok && harnessResults.size === 0) harnessErrors = collectProcessErrors(run, 'PHP')
    }

    const results = await this.collectResults(tests, {
      runProgram: (input) => runInTempDir({
        fileName: 'main.php', content: code, command: 'php', args: [], leadingArgs: phpArgs, timeoutMs: this.timeoutMs, stdin: input,
      }),
      harnessResults,
    })

    const errors = [...baseErrors, ...harnessErrors]
    return finalize('php', results, errors, base.stdout, base.stderr, Date.now() - startedAt, errors.length === 0)
  }

  // ---------------- Commun ----------------

  private async collectResults(
    tests: ExerciseTest[],
    ctx: {
      runProgram: (input: string) => Promise<ProcessResult>
      harnessResults: Map<number, { actual?: unknown; error?: string }>
    },
  ): Promise<ExerciseTestResult[]> {
    const results: ExerciseTestResult[] = []

    for (let index = 0; index < tests.length; index++) {
      const test = tests[index]
      if (!test) continue
      if (test.kind === 'html' || test.kind === 'css') continue

      if (test.kind === 'no_error') {
        const run = await ctx.runProgram('')
        const ok = run.ok
        results.push({
          name: testName(test, `Test #${index + 1}`),
          passed: ok,
          ...(ok ? {} : { message: run.timedOut ? 'Délai dépassé.' : trim(run.stderr) || 'Le code a échoué.' }),
        })
        continue
      }

      if (test.kind === 'stdout') {
        const run = await ctx.runProgram(test.input ?? '')
        const actual = run.stdout
        const expected = test.expected
        const match = test.match ?? 'trim'
        let passed = match === 'contains'
          ? actual.includes(expected)
          : match === 'exact'
            ? actual === expected
            : actual.trim() === expected.trim()

        if (!run.ok) passed = false

        results.push({
          name: testName(test, `Sortie standard #${index + 1}`),
          passed,
          expected,
          actual,
          ...(passed ? {} : { message: run.ok ? 'Sortie différente de la sortie attendue.' : (trim(run.stderr) || 'Le code a échoué.') }),
        })
        continue
      }

      // expression / function
      const entry = ctx.harnessResults.get(index)
      const fallbackName = test.kind === 'expression' ? `Expression #${index + 1}` : `Fonction ${test.functionName}`

      if (!entry) {
        results.push({
          name: testName(test, fallbackName),
          passed: false,
          expected: test.expected,
          message: 'Test non exécuté (erreur dans le code).',
        })
        continue
      }

      if (entry.error !== undefined) {
        results.push({
          name: testName(test, fallbackName),
          passed: false,
          expected: test.expected,
          message: entry.error,
        })
        continue
      }

      const passed = isDeepStrictEqual(entry.actual, test.expected)
      results.push({
        name: testName(test, fallbackName),
        passed,
        expected: test.expected,
        actual: entry.actual,
        ...(passed ? {} : { message: 'Résultat différent du résultat attendu.' }),
      })
    }

    return results
  }
}

// ============================================
// Finalisation
// ============================================

function finalize(
  language: string,
  tests: ExerciseTestResult[],
  errors: ExerciseRunError[],
  stdout: string,
  stderr: string,
  durationMs: number,
  success?: boolean,
): ExerciseRunResult {
  const passed = tests.filter((t) => t.passed).length
  const failed = tests.length - passed
  const ok = success ?? errors.length === 0

  return {
    success: ok,
    all_passed: ok && failed === 0,
    language,
    tests,
    passed,
    failed,
    total: tests.length,
    errors,
    stdout,
    stderr,
    duration_ms: durationMs,
  }
}

// ============================================
// Harness
// ============================================

interface HarnessEntry {
  index: number
  test: HarnessTest
}

function collectHarness(tests: ExerciseTest[], allowExpression = true): HarnessEntry[] {
  const entries: HarnessEntry[] = []
  tests.forEach((test, index) => {
    if (test.kind === 'function' || (allowExpression && test.kind === 'expression')) {
      entries.push({ index, test })
    }
  })
  return entries
}

function jsString(value: string): string {
  return JSON.stringify(value)
}

function buildJsHarness(userCode: string, tests: HarnessEntry[]): string {
  const parts: string[] = []

  for (const { index, test } of tests) {
    if (test.kind === 'expression') {
      parts.push(`
  try {
    const __actual = await (${test.expression})
    __lcEmit({ i: ${index}, actual: __lcSafe(__actual) })
  } catch (__err) {
    __lcEmit({ i: ${index}, error: __lcErr(__err) })
  }`)
    } else {
      const argsJson = JSON.stringify(test.args ?? [])
      parts.push(`
  try {
    const __args = JSON.parse(${jsString(argsJson)})
    const __fn = eval(${jsString(test.functionName)})
    if (typeof __fn !== 'function') throw new Error(${jsString(`La fonction « ${test.functionName} » n'est pas définie.`)})
    const __actual = await __fn(...__args)
    __lcEmit({ i: ${index}, actual: __lcSafe(__actual) })
  } catch (__err) {
    __lcEmit({ i: ${index}, error: __lcErr(__err) })
  }`)
    }
  }

  return `${userCode}

// ---- LearnClassRoom test harness ----
const __lcEmit = (obj) => { process.stdout.write('\\n${RESULT_MARKER}' + JSON.stringify(obj) + '\\n') }
const __lcSafe = (v) => { try { JSON.stringify(v); return v === undefined ? null : v } catch { return null } }
const __lcErr = (e) => String((e && e.stack) || e)
;await (async () => {
${parts.join('\n')}
})()
`
}

function buildPythonHarness(userCode: string, tests: HarnessEntry[]): string {
  const parts: string[] = []

  for (const { index, test } of tests) {
    if (test.kind === 'function') {
      const argsJson = JSON.stringify(test.args ?? [])
      parts.push(`
try:
    __args = __json.loads(${pyString(argsJson)})
    __fn = eval(${pyString(test.functionName)})
    if not callable(__fn):
        raise TypeError(${pyString(`La fonction « ${test.functionName} » n'est pas définie.`)})
    __actual = __fn(*__args)
    if __inspect.isawaitable(__actual):
        __actual = __asyncio.run(__actual)
    __lc_emit({"i": ${index}, "actual": __lc_clean(__actual)})
except Exception as __err:
    __lc_emit({"i": ${index}, "error": repr(__err)})`)
    } else if (test.kind === 'expression') {
      parts.push(`
try:
    __actual = eval(${pyString(test.expression)})
    if __inspect.isawaitable(__actual):
        __actual = __asyncio.run(__actual)
    __lc_emit({"i": ${index}, "actual": __lc_clean(__actual)})
except Exception as __err:
    __lc_emit({"i": ${index}, "error": repr(__err)})`)
    }
  }

  return `${userCode}

# ---- LearnClassRoom test harness ----
import json as __json
import sys as __sys
import inspect as __inspect
import asyncio as __asyncio

def __lc_emit(obj):
    __sys.stdout.write("\\n${RESULT_MARKER}" + __json.dumps(obj) + "\\n")
    __sys.stdout.flush()

def __lc_clean(value):
    try:
        return __json.loads(__json.dumps(value, default=str))
    except Exception:
        return str(value)

${parts.join('\n')}
`
}

function pyString(value: string): string {
  return `'''${value.replace(/\\/g, '\\\\').replace(/'''/g, "\\'\\'\\'")}'''`
}

export function buildPhpHarness(userCode: string, tests: HarnessEntry[]): string {
  const parts: string[] = []

  for (const { index, test } of tests) {
    if (test.kind !== 'function') continue
    const argsJson = JSON.stringify(test.args ?? [])
    const name = test.functionName.replace(/'/g, "\\'")
    parts.push(`
try {
    $__args = json_decode(${phpSingle(argsJson)}, true);
    if (!is_callable('${name}')) { throw new \\Exception(${phpSingle(`La fonction « ${test.functionName} » n'est pas définie.`)}); }
    $__actual = call_user_func_array('${name}', $__args);
    __lc_emit(array('i' => ${index}, 'actual' => $__actual));
} catch (\\Throwable $__err) {
    __lc_emit(array('i' => ${index}, 'error' => $__err->getMessage()));
}`)
  }

  return `${userCode}

?>
<?php
function __lc_emit($obj) { echo "\n${RESULT_MARKER}" . json_encode($obj) . "\n"; }

${parts.join('\n')}
`
}

function phpSingle(value: string): string {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
}

// ============================================
// Sortie / erreurs
// ============================================

function collectProcessErrors(run: ProcessResult, label: string): ExerciseRunError[] {
  const errors: ExerciseRunError[] = []

  if (run.timedOut) {
    errors.push({ type: 'timeout', message: 'Délai d\'exécution dépassé.' })
    return errors
  }
  if (run.truncated) {
    errors.push({ type: 'truncated', message: 'Sortie trop volumineuse : exécution interrompue.' })
  }
  if (run.error) {
    errors.push({ type: 'system', message: `${label} n'a pas pu démarrer : ${run.error}` })
  }
  if (!run.ok) {
    const message = trim(run.stderr) || trim(run.stdout) || `Le code ${label} s'est terminé avec une erreur.`
    const line = extractLine(message)
    errors.push({
      type: looksLikeSyntaxError(message) ? 'syntax' : 'runtime',
      message: message.slice(0, 4_000),
      ...(line !== undefined ? { line } : {}),
    })
  }

  return errors
}

function looksLikeSyntaxError(message: string): boolean {
  return /SyntaxError|syntax error|Parse error|unexpected token|Uncaught SyntaxError/i.test(message)
}

function extractLine(message: string): number | undefined {
  const match = message.match(/:(\d+)(?::\d+)?/) ?? message.match(/\bline\s+(\d+)/i)
  if (!match?.[1]) return undefined
  const line = Number(match[1])
  return Number.isFinite(line) ? line : undefined
}

function trim(value: string): string {
  return value.trim().slice(0, 4_000)
}

function errMsg(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function languageLabel(language: 'javascript' | 'typescript'): string {
  return language === 'typescript' ? 'TypeScript' : 'JavaScript'
}

// ============================================
// Marqueurs de résultat
// ============================================

export function parseMarkers(stdout: string): Map<number, { actual?: unknown; error?: string }> {
  const map = new Map<number, { actual?: unknown; error?: string }>()
  const regex = new RegExp(`${RESULT_MARKER}(\\{[^\\n]*\\})`, 'g')
  let match: RegExpExecArray | null

  while ((match = regex.exec(stdout)) !== null) {
    try {
      const payload = match[1]
      if (!payload) continue
      const parsed = JSON.parse(payload) as { i?: number; actual?: unknown; error?: string }
      if (typeof parsed.i === 'number') {
        map.set(parsed.i, { actual: parsed.actual, error: parsed.error })
      }
    } catch {
      // marqueur illisible : ignoré
    }
  }

  return map
}
