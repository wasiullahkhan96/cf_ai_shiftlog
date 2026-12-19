import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { runtime } from './worker.mjs'

const origin = 'https://shiftlog.test'
const report = { metric: 'Checkout errors', region: 'Frankfurt', value: 8, unit: '%',
  observedAt: Date.now() - 15000 }

async function setup(t, fault) {
  const path = await mkdtemp(join(tmpdir(), 'evidence-'))
  let mf = runtime(path, false, fault)
  t.after(async () => {
    await mf.dispose()
    await rm(path, { recursive: true, force: true })
  })
  const request = (url, body, cookie = '', key = crypto.randomUUID()) =>
    mf.dispatchFetch(origin + url, {
      method: body ? 'POST' : 'GET', body: JSON.stringify(body),
      headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1',
        'Idempotency-Key': key, Cookie: cookie }
    })
  const create = async () => {
    const response = await request('/api/v2/rooms', { title: 'Latency', service: 'Web', severity: 'SEV-2' })
    assert.equal(response.status, 201)
    const cookie = response.headers.get('set-cookie').split(';')[0]
    const path = response.headers.get('location') + '/observations'
    return {
      submit: (key, body = report, session = cookie) => request(path, body, session, key),
      inspect: (id, session = cookie) => request(path + '/' + id, undefined, session),
      baselines: (query, session = cookie) => request(path.replace('/observations', '/baselines/query'), query, session),
      read: async () => (await request(path, undefined, cookie)).json(),
      cookie
    }
  }
  return { create, restart: async () => {
    await mf.dispose()
    mf = runtime(path)
    await mf.ready
  } }
}

test('ten independent reports converge, including a lost response and a key collision', async t => {
  const { create } = await setup(t)
  const { submit, read } = await create()
  const key = crypto.randomUUID()
  const writes = await Promise.all(Array.from({ length: 10 }, (_, i) =>
    submit(i ? crypto.randomUUID() : key, { ...report, value: i })))
  assert.ok(writes.every(r => r.status === 201), writes.map(r => r.status).join())
  const rows = await Promise.all(writes.map(r => r.json()))
  assert.deepEqual(rows.map(r => r.revision).sort((a,b) => a-b), [2,3,4,5,6,7,8,9,10,11])
  const replay = await submit(key, { ...report, value: 0 })
  assert.equal(replay.status, 200)
  assert.deepEqual(await replay.json(), rows[0])
  assert.equal((await submit(key)).status, 409)
  const state = await read()
  assert.equal(state.observations.length, 10)
  assert.equal(state.observations[0].source, 'owner')
  assert.equal(state.observations[0].service, 'Web')
  assert.ok(state.observations[0].receivedAt >= report.observedAt)
  assert.equal(state.observations[0].observedAt, report.observedAt)
  assert.equal(state.observations.at(-1).revision, 11)
})

test('authorization, secret rejection, same-key races and per-IP limits across rooms', async t => {
  const { create } = await setup(t)
  const a = await create(), b = await create()
  const key = crypto.randomUUID()
  assert.equal((await a.submit(key, report, b.cookie)).status, 404)
  assert.equal((await a.submit('bad')).status, 400)
  for (const fields of [{ metric: 'token=synthetic' }, { source: 'agent' }, { observedAt: Date.now() + 60000 }]) {
    const rejected = await a.submit(key, { ...report, ...fields })
    assert.equal(rejected.status, 400)
    assert.doesNotMatch(await rejected.text(), /token=synthetic/)
  }
  assert.equal((await a.read()).observations.length, 0)
  const race = await Promise.all([a.submit(key), a.submit(key)])
  assert.deepEqual(race.map(r => r.status).sort(), [200, 201])
  assert.deepEqual(await race[0].json(), await race[1].json())
  assert.equal((await b.submit(key)).status, 201)
  for (let i = 0; i < 28; i++) assert.equal((await a.submit()).status, 201)
  assert.equal((await b.submit()).status, 429)
  assert.equal((await a.submit(key)).status, 200)
})

test('restarting immediately after acknowledgement still runs one diagnostic without clients', async t => {
  const { create, restart } = await setup(t)
  const { submit, read } = await create()
  const key = crypto.randomUUID()
  const response = await submit(key)
  assert.equal(response.status, 201)
  const receipt = await response.json()
  await restart()
  await sleep(10500)
  const beforeReconnect = Date.now()
  const state = await read()
  assert.ok(state.checks[0].checkedAt < beforeReconnect)
  assert.equal(state.pending, null)
  assert.equal(state.checks.length, 1)
  assert.equal(state.checks[0].observationId, receipt.id)
  assert.equal(state.checks[0].freshness, 'fresh')
  assert.deepEqual(await (await submit(key)).json(), receipt)
  const corrected = await submit(undefined, { ...report, value: 1, supersedes: receipt.id, reason: 'Misread chart' })
  assert.equal(corrected.status, 201)
  const updated = await read()
  assert.equal(updated.checks[0].observationId, receipt.id)
  assert.deepEqual(updated.checks[0].challengedBy, [(await corrected.json()).id])
  assert.equal(updated.checks[0].checkedAt, state.checks[0].checkedAt)
})

for (const fault of ['write', 'before-commit']) {
  test('no false acknowledgement or partial transaction on ' + fault, async t => {
    const { create, restart } = await setup(t, fault)
    const { submit, read } = await create()
    const key = crypto.randomUUID()
    assert.equal((await submit(key)).status, 503)
    await restart()
    const { room, ...state } = await read()
    assert.equal(room.revision, 1)
    assert.deepEqual(state, { observations: [], revision: 1, pending: null, latest: null, checks: [] })
    const retry = await submit(key)
    assert.equal(retry.status, 201)
    assert.equal((await retry.json()).revision, 2)
  })
}

test('commit survives agent loss before the HTTP response', async t => {
  const { create } = await setup(t, 'after-commit')
  const { submit, read } = await create()
  const key = crypto.randomUUID()
  assert.equal((await submit(key)).status, 503)
  await sleep(5000)
  const state = await read()
  assert.equal(state.checks.length, 1)
  assert.equal(state.observations.length, 1)
  const retry = await submit(key)
  assert.equal(retry.status, 200)
  assert.deepEqual(await retry.json(), state.observations[0])
})

test('fallback executes once despite duplicate delivery and preserves the newest measurement', async t => {
  const { create } = await setup(t, 'retry')
  const { submit, read } = await create()
  const current = await (await submit()).json()
  await submit(undefined, { ...report, observedAt: report.observedAt - 3600000 })
  const waiting = await read()
  assert.equal(waiting.pending.through, 3)
  assert.equal(waiting.latest.id, current.id)
  await sleep(10500)
  const state = await read()
  assert.equal(state.checks.length, 1)
  assert.equal(state.checks[0].attempt, 2)
  assert.equal(state.checks[0].through, 3)
  assert.equal(state.revision, 4)
  assert.equal(state.pending, null)
})

test('corrections preserve history, resolve conflicts and serialize competing replacements', async t => {
  const { create } = await setup(t)
  const room = await create(), other = await create()
  const original = await (await room.submit()).json()
  const disagree = await (await room.submit(undefined, { ...report, value: 1 })).json()
  const inspect = async id => (await room.inspect(id)).json()
  assert.equal((await room.read()).latest, null)
  assert.deepEqual((await inspect(original.id)).conflicts, [disagree.id])
  const correction = { ...report, value: 1, supersedes: original.id, reason: 'Corrected transcription' }
  assert.equal((await other.submit(undefined, correction)).status, 404)
  assert.equal((await other.inspect(original.id)).status, 404)
  assert.equal((await room.inspect(original.id, other.cookie)).status, 404)
  assert.equal((await room.submit(undefined, { ...correction, reason: 'token=example' })).status, 400)
  const keys = [crypto.randomUUID(), crypto.randomUUID()]
  const responses = await Promise.all(keys.map(key => room.submit(key, correction)))
  assert.deepEqual(responses.map(r => r.status).sort(), [201,409])
  const winner = responses.findIndex(r => r.ok)
  const fixed = await responses[winner].json()
  const replay = await room.submit(keys[winner], correction)
  assert.equal(replay.status, 200)
  assert.deepEqual(await replay.json(), fixed)
  assert.deepEqual((await inspect(original.id)).observation, original)
  assert.equal((await inspect(original.id)).supersededBy, fixed.id)
  assert.equal((await inspect(fixed.id)).status, 'current')
  assert.deepEqual((await inspect(disagree.id)).conflicts, [])
  assert.equal((await room.read()).latest.id, fixed.id)
  const next = await room.submit(undefined, { ...correction, supersedes: fixed.id, observedAt: 1 })
  assert.equal(next.status, 201)
  assert.equal((await inspect((await next.json()).id)).status, 'stale')
  assert.equal((await room.read()).latest.id, disagree.id)
})

test('historical baselines survive 13 newer reports, corrections and restart', async t => {
  const { create, restart } = await setup(t)
  const room = await create(), other = await create()
  const start = report.observedAt - 7200000
  const baseline = { ...report, type: 'baseline', observedAt: start, validUntil: start + 3600000, value: 0.2 }
  const query = { service: 'Web', region: report.region, at: start }
  const lookup = async (q = query) => (await (await room.baselines(q)).json()).baselines
  assert.equal((await room.submit(undefined, { ...baseline, validUntil: undefined })).status, 400)
  assert.equal((await room.submit(undefined, { ...baseline, validUntil: start })).status, 400)
  const response = await room.submit(undefined, baseline)
  assert.equal(response.status, 201)
  const original = await response.json()
  assert.equal((await room.read()).latest, null)
  for (let i = 0; i < 13; i++) {
    assert.equal((await room.submit(undefined, { ...report, observedAt: report.observedAt + i })).status, 201)
  }
  await restart()
  assert.deepEqual((await lookup()).map(r => r.id), [original.id])
  assert.equal((await (await room.inspect(original.id)).json()).status, 'stale')
  for (const fields of [{ at: start - 1 }, { at: baseline.validUntil }, { region: 'London' }, { service: 'Other' }]) {
    assert.deepEqual(await lookup({ ...query, ...fields }), [])
  }
  assert.equal((await room.baselines(query, other.cookie)).status, 404)
  assert.deepEqual((await (await other.baselines(query)).json()).baselines, [])
  const fixed = await room.submit(undefined, { ...baseline, value: 0.3, supersedes: original.id, reason: 'Unit conversion' })
  assert.equal(fixed.status, 201)
  assert.deepEqual((await lookup()).map(r => r.id), [(await fixed.json()).id])
  assert.equal((await room.submit(undefined, baseline)).status, 201)
  const conflict = await lookup()
  assert.equal(conflict.length, 2)
  assert.ok(conflict.every(r => r.status === 'conflicting'))
})
