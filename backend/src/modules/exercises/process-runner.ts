import { spawn } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export interface ProcessRunOptions {
  /** Code écrit dans un fichier temporaire. */
  fileName: string
  content: string
  command: string
  args: string[]
  /** Données écrites sur l'entrée standard puis fermeture. */
  stdin?: string
  timeoutMs?: number
  maxOutputBytes?: number
  /** Arguments insérés avant le fichier temporaire. */
  leadingArgs?: string[] | ((workDir: string) => string[])
  /** Variables d'environnement supplémentaires (aucun secret du serveur n'est transmis). */
  env?: Record<string, string> | ((workDir: string) => Record<string, string>)
  /** Fichiers supplémentaires à écrire dans le répertoire temporaire. */
  extraFiles?: Record<string, string>
}

export interface ProcessResult {
  ok: boolean
  exitCode: number | null
  signal: NodeJS.Signals | null
  stdout: string
  stderr: string
  timedOut: boolean
  truncated: boolean
  durationMs: number
  error?: string
}

const DEFAULT_TIMEOUT_MS = 5_000
const DEFAULT_MAX_OUTPUT = 256 * 1024

// Environnement minimal : on ne transmet JAMAIS les secrets du serveur
// (JWT_SECRET, mot de passe base de données, clés SMTP, ...).
function scrubbedEnv(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    PATH: process.env.PATH ?? '/usr/local/bin:/usr/bin:/bin',
    LANG: 'C.UTF-8',
    LC_ALL: 'C.UTF-8',
    HOME: process.env.TMPDIR ?? tmpdir(),
    NODE_ENV: 'production',
    ...extra,
  }
  return env
}

export async function runInTempDir(
  options: ProcessRunOptions,
): Promise<ProcessResult> {
  const {
    fileName,
    content,
    command,
    args,
    stdin = '',
    timeoutMs = DEFAULT_TIMEOUT_MS,
    maxOutputBytes = DEFAULT_MAX_OUTPUT,
    leadingArgs = [] as string[] | ((workDir: string) => string[]),
    env = {},
    extraFiles = {},
  } = options

  const workDir = await mkdtemp(join(tmpdir(), 'learnclass-exercise-'))
  const filePath = join(workDir, fileName)
  const startedAt = Date.now()

  try {
    await writeFile(filePath, content, 'utf8')
    // Force le mode ESM pour Node (.js / .ts) dans le répertoire temporaire.
    await writeFile(join(workDir, 'package.json'), '{"type":"module"}', 'utf8')

    for (const [name, contents] of Object.entries(extraFiles)) {
      await writeFile(join(workDir, name), contents, 'utf8')
    }

    return await new Promise<ProcessResult>((resolve) => {
      let stdout = ''
      let stderr = ''
      let stdoutBytes = 0
      let stderrBytes = 0
      let truncated = false
      let timedOut = false
      let settled = false

      const resolvedLeadingArgs =
        typeof leadingArgs === 'function' ? leadingArgs(workDir) : leadingArgs

      const resolvedEnv = typeof env === 'function' ? env(workDir) : env

      const child = spawn(
        command,
        [...resolvedLeadingArgs, filePath, ...args],
        {
          cwd: workDir,
          env: scrubbedEnv(resolvedEnv),
          stdio: ['pipe', 'pipe', 'pipe'],
          // Groupe de processus séparé pour tuer toute la descendance.
          detached: process.platform !== 'win32',
        },
      )

      const killTree = (signal: NodeJS.Signals = 'SIGKILL') => {
        if (child.pid === undefined) return
        try {
          if (process.platform !== 'win32') {
            process.kill(-child.pid, signal)
          } else {
            child.kill(signal)
          }
        } catch {
          try {
            child.kill(signal)
          } catch {
            // déjà terminé
          }
        }
      }

      const timer = setTimeout(() => {
        timedOut = true
        killTree('SIGKILL')
      }, timeoutMs)

      child.stdout?.setEncoding('utf8')
      child.stderr?.setEncoding('utf8')

      child.stdout?.on('data', (chunk: string) => {
        stdoutBytes += Buffer.byteLength(chunk)
        if (stdoutBytes <= maxOutputBytes) {
          stdout += chunk
        } else if (!truncated) {
          truncated = true
          killTree('SIGKILL')
        }
      })

      child.stderr?.on('data', (chunk: string) => {
        stderrBytes += Buffer.byteLength(chunk)
        if (stderrBytes <= maxOutputBytes) {
          stderr += chunk
        } else if (!truncated) {
          truncated = true
          killTree('SIGKILL')
        }
      })

      child.on('error', (error) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolve({
          ok: false,
          exitCode: null,
          signal: null,
          stdout: stdout.slice(0, maxOutputBytes),
          stderr: stderr.slice(0, maxOutputBytes),
          timedOut,
          truncated,
          durationMs: Date.now() - startedAt,
          error: error.message,
        })
      })

      child.on('close', (exitCode, signal) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolve({
          ok: !timedOut && !truncated && exitCode === 0,
          exitCode,
          signal,
          stdout: stdout.slice(0, maxOutputBytes),
          stderr: stderr.slice(0, maxOutputBytes),
          timedOut,
          truncated,
          durationMs: Date.now() - startedAt,
        })
      })

      // Entrée standard : on écrit puis on ferme (EOF).
      child.stdin?.on('error', () => undefined)
      child.stdin?.end(stdin, 'utf8')
    })
  } finally {
    await rm(workDir, { recursive: true, force: true }).catch(() => undefined)
  }
}
