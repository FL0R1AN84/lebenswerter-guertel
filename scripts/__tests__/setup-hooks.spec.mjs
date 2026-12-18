import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const script = resolve('scripts/setup-hooks.mjs')
let directory

afterEach(() => {
  if (directory) rmSync(directory, { recursive: true, force: true })
})

describe('hook setup', () => {
  it('skips setup when the deployment has no Git metadata', () => {
    directory = mkdtempSync(join(tmpdir(), 'hook-setup-'))
    const result = execFileSync(process.execPath, [script], { cwd: directory, encoding: 'utf8' })
    expect(result).toContain('skipping hook setup')
  })

  it('configures hooks in a Git checkout', () => {
    directory = mkdtempSync(join(tmpdir(), 'hook-setup-'))
    execFileSync('git', ['init', '-q'], { cwd: directory })
    execFileSync(process.execPath, [script], { cwd: directory })
    const hooksPath = execFileSync('git', ['config', '--local', 'core.hooksPath'], {
      cwd: directory,
      encoding: 'utf8',
    })
    expect(hooksPath.trim()).toBe('.githooks')
  })

  it('reports an invalid Git checkout instead of hiding the error', () => {
    directory = mkdtempSync(join(tmpdir(), 'hook-setup-'))
    writeFileSync(join(directory, '.git'), 'invalid')
    const result = spawnSync(process.execPath, [script], { cwd: directory, encoding: 'utf8' })
    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('fatal:')
  })
})
