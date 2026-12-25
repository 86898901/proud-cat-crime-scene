const test = require('node:test')
const assert = require('node:assert/strict')
const { mkdtempSync, readFileSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')

test('renders a 1024 × 1024 PNG under 1 MiB', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'proud-cat-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const previous = process.env.OUTPUT_DIR
  process.env.OUTPUT_DIR = dir
  try {
    await import('../main.ts')
  } finally {
    if (previous === undefined) delete process.env.OUTPUT_DIR
    else process.env.OUTPUT_DIR = previous
  }
  const png = readFileSync(join(dir, 'entry.png'))
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.equal(png.toString('ascii', 12, 16), 'IHDR')
  assert.equal(png.readUInt32BE(16), 1024)
  assert.equal(png.readUInt32BE(20), 1024)
  assert.ok(png.length < 1024 * 1024, `PNG is ${png.length} bytes`)
})
