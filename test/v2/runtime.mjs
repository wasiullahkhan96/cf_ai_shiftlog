import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { Miniflare } from 'miniflare'

const origin = 'https://shiftlog.test'
const root = '/api/v2/rooms'
const input = { title: 'Checkout latency', service: 'Checkout', severity: 'SEV-2' }
const ip = '192.0.2.1'
function runtime(path, legacy = false) {
  const name = 'shiftlog-test'
  const config = JSON.parse(readFileSync(legacy ? 'demo.jsonc' : 'v2.jsonc', 'utf8'))
  const contents = readFileSync('.wrangler/' + (legacy ? 'v01' : 'v03') + '-build/index.js', 'utf8')
  const env = { DEMO: { type: 'text', value: 'true' } }
  const exports = {}
  for (const binding of config.durable_objects.bindings) {
    env[binding.name] = { type: 'durable-object', worker: name, exportName: binding.class_name }
    exports[binding.class_name] = { type: 'durable-object', storage: 'sqlite' }
  }
  return new Miniflare({
    cf: false, resourcePersistencePath: path, enableDevRegistry: false,
    workers: [{
      config: {
        name, env, exports, compatibilityDate: config.compatibility_date,
        compatibilityFlags: config.compatibility_flags ?? [],
        manifest: { mainModule: 'index.js', modules: { 'index.js': { type: 'esm', contents } } }
      },
      dev: { rootPath: process.cwd(), stripCfConnectingIp: false }
    }]
  })
}

test('manual rooms in workerd', async t => {
  const path = await mkdtemp(join(tmpdir(), 'shiftlog-'))
  let mf = runtime(path, true)
  t.after(async () => {
    await mf.dispose()
    await rm(path, { recursive: true, force: true })
  })
  const restart = async (legacy = false) => {
    await mf.dispose()
    mf = runtime(path, legacy)
  }
  const api = (path, method = 'GET', data, cookie = '', headers = {}) =>
    mf.dispatchFetch(origin + path, { method, headers: {
      Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': ip, Cookie: cookie, ...headers
    }, body: JSON.stringify(data) })
  const create = (headers = {}) => api(root, 'POST', input, '', headers)
  const key = crypto.randomUUID()
  const v1 = { 'X-Incident': key, 'If-Match': 'empty' }
  const fixture = await api('/api/incident', 'POST', { text: 'Synthetic V1 baseline' }, '', v1)
  assert.equal(fixture.status, 200)
  const original = await fixture.json()
  assert.equal((await create()).status, 404)
  await restart()
  const readV1 = () => api('/api/incident', 'GET', undefined, '', v1).then(r => r.json())
  assert.deepEqual(await readV1(), original)

  const first = await create()
  assert.equal(first.status, 201)
  const snapshot = await first.json()
  const url = root + '/' + snapshot.id
  const set = first.headers.get('set-cookie')
  const cookie = set.split(';')[0]
  await t.test('server-issued room identity and protected cookie', async () => {
    assert.equal(first.headers.get('location'), url)
    assert.equal(first.headers.get('cache-control'), 'no-store')
    assert.match(set, /^__Host-shiftlog-[a-f0-9-]+=[a-f0-9]{64}; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=604800$/)
    assert.deepEqual(snapshot, { ...input, id: snapshot.id, createdAt: snapshot.createdAt,
      expiresAt: snapshot.createdAt + 604800000, status: 'Investigating', revision: 1 })
    assert.equal((await api(root + '/' + key, 'GET', undefined, '', v1)).status, 404)
  })
  const read = (c = cookie) => api(url, 'GET', undefined, c)
  const patch = (data, c = cookie) => api(url + '/severity', 'PATCH', data, c)
  const severity = { severity: 'SEV-1' }
  await t.test('reject foreign credentials, forged cookies, cross-origin writes and extra fields', async () => {
    const other = (await create()).headers.get('set-cookie').split(';')[0]
    for (const c of ['', other, cookie.split('=')[0] + '=' + other.split('=')[1]]) {
      assert.equal((await read(c)).status, 404)
      assert.equal((await patch(severity, c)).status, 404)
    }
    assert.equal((await create({ Origin: 'https://elsewhere.test' })).status, 403)
    assert.equal((await api(url + '/severity', 'PATCH', severity, cookie, { Origin: 'null' })).status, 403)
    assert.equal((await patch({ ...severity, status: 'Resolved' })).status, 400)
    assert.equal((await api(root, 'POST', { ...input, service: 'password=example' })).status, 400)
    assert.equal((await api(root, 'POST', { ...input, title: 'x'.repeat(2100) })).status, 413)
    assert.equal((await api('/agents/manual-room/' + snapshot.id)).status, 404)
    assert.deepEqual(await (await read()).json(), snapshot)
  })
  const updated = { ...snapshot, ...severity, revision: 2 }
  await t.test('owner severity changes survive restart without changing lifecycle', async () => {
    assert.deepEqual(await (await patch(severity)).json(), updated)
    assert.deepEqual(await (await patch(severity)).json(), updated)
    await restart()
    assert.deepEqual(await (await read()).json(), updated)
    assert.equal((await read('')).status, 404)
    assert.deepEqual(await readV1(), original)
  })
  await t.test('only three slots remain after restart and concurrent requests cannot overbook', async () => {
    const responses = await Promise.all(Array.from({ length: 5 }, () => create()))
    assert.deepEqual(responses.map(r => r.status).sort(), [201,201,201,429,429])
    assert.ok(Number(responses.find(r => r.status === 429).headers.get('retry-after')) > 0)
    assert.equal((await create({ 'CF-Connecting-IP': '192.0.2.2' })).status, 201)
    assert.equal((await read()).status, 200)
  })
  await restart(true)
  assert.deepEqual(await readV1(), original)
  assert.equal((await read()).status, 404)
})
