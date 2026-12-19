import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validate, summarize } from '../src/brief.js'

const notes = Array.from({ length: 13 }, (_, i) => ({ id: i+1, text: 'report' }))
const brief = { impact: 'Unknown', next: 'Check metrics', question: 'Where?', sources: [13] }

test('AI receives a bounded history and returns structured output', async () => {
  const AI = { async run(model, payload) {
    assert.match(model, /llama-3.3/)
    assert.equal(payload.response_format.type, 'json_schema')
    assert.deepEqual(JSON.parse(payload.messages[1].content), notes.slice(1))
    return { response: JSON.stringify(brief) }
  } }
  assert.deepEqual(await summarize({ AI }, notes), brief)
})

test('rejects invalid text, missing fields and fabricated citations', () => {
  for (const raw of ['bad JSON', {}, { ...brief, impact: ' ' }, { ...brief, sources: [] },
    { ...brief, sources: [99] }, { ...brief, question: 'x'.repeat(701) }])
    assert.throws(() => validate(raw, notes))
})

test('deduplicates citations and drops unexpected properties', () => {
  assert.deepEqual(validate({ ...brief, sources: [13,13], extra: true }, notes), brief)
})

test('provider failures cannot silently switch to demo mode', async () => {
  await assert.rejects(summarize({ AI: { run: async () => { throw Error('offline') } } }, notes), /offline/)
})
