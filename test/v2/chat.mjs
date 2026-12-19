import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runtime } from './worker.mjs'

test('chat persists scoped citations during an inference outage, bounds bursts and rejects secrets', async t => {
  const path = await mkdtemp(join(tmpdir(), 'chat-'))
  let mf = runtime(path)
  t.after(async () => {
    await mf.dispose()
    await rm(path, { recursive:true, force:true })
  })
  const api = (path, cookie = '', data) => mf.dispatchFetch('https://shiftlog.test' + path, {
    method: data ? 'POST' : 'GET', body: JSON.stringify(data),
    headers: { Cookie:cookie, Origin:'https://shiftlog.test', 'CF-Connecting-IP':'192.0.2.1',
      'Content-Type':'application/json', 'Idempotency-Key':crypto.randomUUID() }
  })
  const create = async () => {
    const response = await api('/api/v2/rooms', '', { title:'Synthetic outage', service:'Web', severity:'SEV-2' })
    assert.equal(response.status,201)
    return { cookie:response.headers.get('set-cookie').split(';')[0], path:response.headers.get('location') }
  }
  const room = await create()
  const other = await create()
  const url = room.path + '/chat'
  const ask = question => api(url,room.cookie,{ question })
  assert.equal((await api(url,other.cookie,{question:'Why?'})).status,404)
  assert.equal((await ask('password=synthetic')).status,400)
  const data = { metric:'Checkout errors', region:'Frankfurt', value:8, unit:'%', observedAt:Date.now()-2000 }
  const first = await (await api(room.path+'/observations',room.cookie,data)).json()
  const response = await ask('Why did checkout fail?')
  assert.equal(response.status,200)
  const state = await response.json()
  assert.equal(state.messages.length,1)
  const [message] = state.messages
  assert.equal(message.mode,'fallback')
  assert.match(message.answer,/8%/)
  assert.match(message.answer,/unknown/i)
  assert.deepEqual(message.citations,[first.id])
  assert.equal(state.remaining,12)
  await mf.dispose()
  mf = runtime(path)
  assert.deepEqual((await (await api(url,room.cookie)).json()).messages,state.messages)
  assert.equal((await api(url,other.cookie)).status,404)
  const corrected = await (await api(room.path+'/observations',room.cookie,
    {...data,value:1,supersedes:first.id,reason:'Bad transcription'})).json()
  const update = (await (await ask('What changed?')).json()).messages.at(-1)
  assert.deepEqual(update.citations,[corrected.id])
  assert.match(update.answer,/1%/)
  for(let i=0;i<4;i++) assert.equal((await ask('Can we resolve?')).status,200)
  assert.equal((await api(other.path+'/chat',other.cookie,{question:'What changed?'})).status,429)
})
