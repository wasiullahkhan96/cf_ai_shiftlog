// Explicit trusted smoke test. Uses one synthetic room and a real model call.
import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'

const origin = new URL(process.env.APP_URL ?? 'http://localhost:8794').origin
assert.ok(origin === 'http://localhost:8794' || origin === 'https://cf-ai-shiftlog.wasiullahkhan96.workers.dev')
const root = '/api/v2/rooms'
let cookie = ''
async function request(path, data, revision, method = data ? 'POST' : 'GET') {
  const response = await fetch(origin + path, { method, redirect: 'error',
    headers: { Origin: origin, 'Content-Type': 'application/json', Cookie: cookie,
      ...(revision && { 'If-Match': '"' + revision + '"' }) },
    body: JSON.stringify(data)
  })
  assert.ok(response.ok, method + ' ' + path.split('/').pop()?.replace(/[0-9a-f-]{36}/,'room') + ' ' + response.status)
  return response
}

const start = await request(root, { mode: 'simulation', severity: 'SEV-2', service: 'Checkout API', title: 'Checkout service degradation' })
const path = start.headers.get('location')
cookie = start.headers.get('set-cookie').split(';')[0]
const room = await start.json()
assert.equal(room.simulation.step, 0)
console.log('Simulation created', origin, room.status)
try {
  const question = 'What is the impact in Frankfurt?'
  const reply = (await (await request(path + '/chat', { question })).json()).messages.at(-1)
  const evidence = (await (await request(path + '/observations')).json()).observations
  console.log('Response', reply.mode, reply.answer, reply.citations.length, 'citations')
  assert.equal(reply.mode, 'ai')
  assert.ok(reply.citations.length && reply.citations.every(id => evidence.some(r => r.id === id)))
  assert.ok(reply.citations.some(id => evidence.some(r => r.id === id && r.region === 'Frankfurt' &&
    r.type === 'metric' && reply.answer.includes(r.value + '%'))))
  if (process.env.FULL_JOURNEY === '1') {
    await sleep(Math.max(0, room.createdAt + 96000 - Date.now()))
    const reconnected = Date.now()
    const result = await (await request(path + '/observations')).json()
    const checks = result.checks.filter(row => row.step > 0)
    assert.equal(checks.length, 6)
    assert.ok(checks.every(row => row.checkedAt < reconnected && !row.error))
    assert.equal(result.room.status, 'Recovery pending')
    const resolution = await request(path + '/resolve', {}, result.revision)
    assert.equal((await resolution.json()).status, 'Resolved')
    console.log('Six checks completed before reconnect. Human recovery command succeeded.')
  }
} finally {
  const state = await (await request(path)).json()
  await request(path, undefined, state.revision, 'DELETE')
  assert.equal((await fetch(origin + path, {headers:{Cookie:cookie}})).status, 404)
  console.log('Deleted room denied old cookie.')
}
