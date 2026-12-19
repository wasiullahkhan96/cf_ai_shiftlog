import { test } from 'node:test'
import assert from 'node:assert/strict'

const request = (key, method = 'GET', version = 'empty', text) =>
  fetch(`http://localhost:${process.env.TEST_PORT ?? 8787}/api/incident`, {
    method, headers: { 'X-Incident': key, 'If-Match': version, 'Content-Type': 'application/json' },
    body: text === undefined ? undefined : JSON.stringify({ text })
  })

test('rejects bad keys and empty or oversized notes', async () => {
  assert.equal((await request('bad')).status, 400)
  for (const text of [' ', 'x'.repeat(601)]) {
    assert.equal((await request(crypto.randomUUID(), 'POST', 'empty', text)).status, 400)
  }
})

test('parallel writes, readback, isolation, follow-up context and deletion', async () => {
  const key = crypto.randomUUID()
  assert.equal((await (await request(key)).json()).demo, true)
  const responses = await Promise.all(['A','B'].map(text => request(key, 'POST', 'empty', text)))
  assert.deepEqual(responses.map(r => r.status).sort(), [200,409])
  const first = await responses.find(r => r.ok).json()
  assert.deepEqual(await (await request(key)).json(), first)
  assert.equal((await (await request(crypto.randomUUID())).json()).notes.length, 0)
  const second = await (await request(key, 'POST', first.version, 'baseline')).json()
  assert.equal(second.notes[1].answering, first.brief.question)
  assert.deepEqual(second.brief.sources, [2])
  assert.equal((await request(key, 'DELETE', first.version)).status, 409)
  assert.equal((await request(key, 'DELETE', second.version)).status, 200)
  assert.equal((await (await request(key)).json()).notes.length, 0)
})
