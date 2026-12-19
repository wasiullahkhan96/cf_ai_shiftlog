import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { runtime } from './worker.mjs'

const origin = 'https://shiftlog.test'
const root = '/api/v2/rooms'
const input = { title: 'Errors', service: 'Web', severity: 'SEV-2' }
const reading = { metric: 'Errors', value: 3, unit: '%', observedAt: Date.now() - 5000 }

async function setup(t, fault) {
  const path = await mkdtemp(join(tmpdir(), 'retention-'))
  let mf = runtime(path, false, fault)
  t.after(async () => {
    await mf.dispose()
    await rm(path, { recursive: true, force: true })
  })
  async function restart() {
    await mf.dispose()
    mf = runtime(path, false, fault)
    await mf.ready
  }
  const api = (path, method, cookie, body, extra) => mf.dispatchFetch(origin + path, {
    method, headers: { Origin: origin, 'Content-Type': 'application/json', Cookie: cookie,
      'CF-Connecting-IP': '192.0.2.1', 'Idempotency-Key': crypto.randomUUID(), ...extra },
    body: JSON.stringify(body)
  })
  async function create(mode) {
    const res = await api(root, 'POST', '', { ...input, mode })
    assert.equal(res.status, 201)
    const snapshot = await res.json()
    const url = res.headers.get('location')
    const set = res.headers.get('set-cookie')
    const cookie = set.split(';')[0]
    return {
      snapshot, cookie, set,
      read: (suffix = '') => api(url + suffix, 'GET', cookie),
      submit: (data = reading) => api(url + '/observations', 'POST', cookie, data),
      remove: (revision, session = cookie, extra) => api(url, 'DELETE', session, undefined,
        { ...(revision && { 'If-Match': '"' + revision + '"' }), ...extra }),
      probe: async (action, body) => (await api('/test/' + snapshot.id + '/' + action, 'POST', '', body)).json()
    }
  }
  return { create, restart }
}

test('manual and simulation rooms have absolute deadlines and matching cookies', async t => {
  const { create } = await setup(t)
  for (const [mode, days] of [['simulation', 1], ['manual', 7]]) {
    const { snapshot, set, read } = await create(mode)
    assert.equal(snapshot.expiresAt - snapshot.createdAt, days * 86400000)
    assert.ok(set.endsWith('Max-Age=' + days * 86400))
    assert.deepEqual(await (await read()).json(), snapshot)
  }
})

test('only the current owner revision can erase a room, with durable denial and no resurrection', async t => {
  const { create, restart } = await setup(t, 'retention')
  const room = await create()
  const other = await create()
  const first = await (await room.submit()).json()
  const edit = await room.submit({ ...reading, supersedes: first.id, reason: 'Correct sample', value: 2 })
  assert.equal(edit.status, 201)
  const baseline = await room.submit({ ...reading, type: 'baseline', validUntil: reading.observedAt + 60000 })
  assert.equal(baseline.status, 201)
  const revision = (await baseline.json()).revision
  assert.equal((await room.remove(revision, other.cookie)).status, 404)
  assert.equal((await room.remove(revision, room.cookie, { Origin: 'https://other.test' })).status, 403)
  assert.equal((await room.remove()).status, 428)
  assert.equal((await room.remove(1)).status, 412)
  const before = await room.probe('inspect')
  assert.ok(before.wake && before.records.length > 0)
  const deleted = await room.remove(revision)
  assert.equal(deleted.status, 204)
  assert.match(deleted.headers.get('set-cookie'), /Max-Age=0/)
  assert.equal((await room.read()).status, 404)
  assert.equal((await room.remove(revision)).status, 404)
  assert.equal((await room.submit()).status, 404)
  await restart()
  await sleep(4000)
  await assertEmpty(room, before.wake)
  assert.equal((await other.read()).status, 200)
})

async function assertEmpty(room, wake) {
  const expected = { records: [], schedules: 0, wake: null }
  assert.deepEqual(await room.probe('inspect'), expected)
  assert.deepEqual(await room.probe('redeliver', wake), expected)
  for (const suffix of ['', '/observations']) assert.equal((await room.read(suffix)).status, 404)
  assert.equal((await room.submit()).status, 404)
}

test('expiry denies access before delayed cleanup and purges both modes without a client', async t => {
  const { create, restart } = await setup(t, 'fast-expiry')
  const rooms = await Promise.all(['manual', 'simulation'].map(mode => create(mode)))
  for (const room of rooms) {
    if (room.snapshot.mode === 'manual') assert.equal((await room.submit()).status, 201)
    room.wake = (await room.probe('inspect')).wake
  }
  await sleep(2500)
  for (const room of rooms) {
    assert.equal((await room.read()).status, 404)
    assert.equal((await room.submit()).status, 404)
    assert.ok((await room.probe('inspect')).records.length > 0)
  }
  await restart()
  await sleep(5500)
  for (const room of rooms) await assertEmpty(room, room.wake)
})
