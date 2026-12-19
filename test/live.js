import { test } from 'node:test'
import assert from 'node:assert/strict'

// Opt-in only. Each run makes two real Workers AI requests.
test('live Worker saves both turns and restores the generated brief', async t => {
  const key = crypto.randomUUID()
  let version = 'empty'
  async function request(method, text) {
    const response = await fetch('http://localhost:8788/api/incident', {
      method,
      headers: { 'X-Incident': key, 'If-Match': version, 'Content-Type': 'application/json' },
      body: text ? JSON.stringify({ text }) : undefined
    })
    const data = await response.json()
    assert.equal(response.status, 200, data.error)
    assert.equal(data.demo, false)
    version = data.version ?? 'empty'
    return data
  }

  await request('GET')
  t.after(async () => {
    if (version !== 'empty') await request('DELETE')
  })
  const first = await request('POST', '14:05 UTC · Checkout 5xx rose from 0.2% to 8% in Frankfurt after a rollout. London is steady.')
  const second = await request('POST', '14:18 UTC · Errors there fell to 1% after rollback. Cause still unknown.')
  assert.equal(second.notes.length, 2)
  assert.equal(second.notes[1].answering, first.brief.question)
  assert.deepEqual(await request('GET'), second)
  t.diagnostic(JSON.stringify(second.brief))
})
