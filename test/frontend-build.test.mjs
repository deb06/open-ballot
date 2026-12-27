import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDirectory = path.join(projectRoot, 'dist')

test('production HTML links a built Tailwind stylesheet with the brass tokens', () => {
  const html = readFileSync(path.join(distDirectory, 'index.html'), 'utf8')
  const stylesheet = [...html.matchAll(/<link\b[^>]*>/g)]
    .map((match) => match[0])
    .filter((tag) => /\brel="stylesheet"/i.test(tag))
    .map((tag) => tag.match(/\bhref="([^"]+\.css)"/i)?.[1])
    .find((href) => href?.startsWith('/assets/'))

  assert.ok(stylesheet, 'dist/index.html must link a generated CSS asset from /assets/')

  const stylesheetPath = path.join(distDirectory, stylesheet.slice(1))
  assert.ok(existsSync(stylesheetPath), `linked stylesheet must exist: ${stylesheetPath}`)

  const css = readFileSync(stylesheetPath, 'utf8')
  assert.match(css, /--accent:\s*#d9a441/i, 'stylesheet must define the brass accent token')
  assert.match(css, /\.flex\s*\{/, 'stylesheet must include generated Tailwind utility rules')
})
