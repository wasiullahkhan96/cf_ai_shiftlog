import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { runtime } from './worker.mjs'

const origin = 'https://shiftlog.test'
const root = '/api/v2/rooms'

async function environment(t) {
  const path = await mkdtemp(join(tmpdir(), 'simulation-'))
  let mf = runtime(path)
  t.after(async () => {
    await mf.dispose()
    await rm(path, { recursive: true, force: true })
  })
  const restart = async () => {
    await mf.dispose()
    mf = runtime(path)
    await mf.ready
  }
  const api = (path, body, cookie = '', revision) => mf.dispatchFetch(origin + path, {
    method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined, headers: {
      Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1',
      Cookie: cookie, 'Idempotency-Key': crypto.randomUUID(),
      ...(revision && { 'If-Match': '"' + revision + '"' })
    }
  })
  const start = async mode => {
    const response = await api(root, { mode, title: 'Checkout incident', severity: 'SEV-2', service: 'Checkout' })
    assert.equal(response.status, 201)
    const cookie = response.headers.get('set-cookie').split(';')[0]
    const path = response.headers.get('location')
    return {
      initial: await response.json(),
      read: async () => (await api(path, null, cookie)).json(),
      history: async () => (await api(path + '/observations', null, cookie)).json(),
      submit: () => api(path + '/observations', { metric: 'Errors', value: 0.1, unit: '%', observedAt: Date.now() - 3000 }, cookie),
      confirm: (revision, reason) => api(path + '/resolve', { reason }, cookie, revision)
    }
  }
  return { start, restart }
}

test('manual recovery requires fresh evidence, an owner rationale and current revision', async t => {
  const { start } = await environment(t)
  const room = await start('manual')
  const reason = 'Verified against the latest regional measurement'
  assert.equal((await room.confirm(1, reason)).status, 409)
  const receipt = await room.submit()
  assert.equal(receipt.status, 201)
  const { revision } = await receipt.json()
  assert.equal((await room.confirm(revision)).status, 400)
  assert.equal((await room.confirm(1, reason)).status, 412)
  assert.equal((await room.confirm(revision, reason)).status, 200)
  assert.equal((await room.read()).status, 'Resolved')
})

test('six autonomous checks finish across a Worker restart with no clients before human confirmation', async t => {
  const { start, restart } = await environment(t)
  const room = await start('simulation')
  assert.equal(room.initial.status, 'Investigating')
  assert.equal(room.initial.simulation.step, 0)
  assert.equal((await room.confirm(room.initial.revision)).status, 409)
  assert.equal((await room.submit()).status, 403)

  // No fetch requests between the disconnect and the captured reconnect time.
  await sleep(20000)
  await restart()
  await sleep(76000)
  const reconnect = Date.now()
  const state = await room.history()
  const current = await room.read()
  assert.equal(current.status, 'Recovery pending')
  assert.equal(current.simulation.step, 6)
  assert.equal(current.simulation.nextAt, null)
  const scheduled = state.checks.filter(row => row.step > 0)
  assert.equal(scheduled.length, 6)
  assert.ok(scheduled.every(row => row.checkedAt < reconnect && !row.error))
  const rows = state.observations.filter(r => r.type === 'metric' && r.region === 'Frankfurt')
  assert.deepEqual(rows.map(row => row.value), [8, 8.4, 8.1, 1, 0.2, 0.2, 0.2])
  assert.equal(new Set(state.observations.map(row => row.revision)).size, state.observations.length)
  assert.ok(rows.every(row => row.receivedAt >= row.observedAt))
  assert.equal((await room.confirm(room.initial.revision)).status, 412)
  assert.equal((await room.confirm(current.revision)).status, 200)
  await restart()
  assert.equal((await room.read()).status, 'Resolved')
})
