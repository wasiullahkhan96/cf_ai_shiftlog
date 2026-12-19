import { expect, test } from 'vitest'
import { chatInput, render, validatePlan, reservation } from '../../src/v2/chat'

const sample = { id: 'fr', metric: 'Errors', region: 'Frankfurt', unit: '%', value: 8, type: 'metric',
  service: 'Web', observedAt: 1, receivedAt: 2, source: 'owner', revision: 1 } as const
const room = { service: 'Web', id: 'one', title: 'Errors', status: 'Investigating',
  severity: 'SEV-2', createdAt: 0, expiresAt: 999999, revision: 1 } as const

test('never trust free text, invalid indices, invented metrics or mutation commands', () => {
  for (const invalid of ['malformed', { intent:'impact', picks:[0], answer:'18%' },
    { intent:'impact', picks:[1] }, { intent:'resolve', picks:[0] }, {intent:'cause',picks:[]}]) {
    expect(() => validatePlan(invalid, 1)).toThrow()
  }
  expect(chatInput.safeParse({question:'Bearer secret'}).success).toBe(false)
  const plan = validatePlan('{"intent":"impact","picks":[0]}', 1)
  const message = render(room, [sample], plan, 50)
  expect(message.answer).toContain('8%')
  expect(message.citations).toEqual(['fr'])
})

test('downgrade stale evidence and flag conflicts', () => {
  const plan = { intent: 'cause', picks:[0] } as const
  expect(render(room,[sample],plan,1800002).answer).toMatch(/stale/i)
  const message = render(room,[sample, { ...sample, id:'other',value:1 }],plan,50)
  expect(message.answer).toMatch(/conflict/i)
  expect(message.answer).toMatch(/unknown/i)
  expect(message.citations).toContain('other')
})

test('global daily reservations serialize, deduplicate and reset on UTC boundary', () => {
  const day = { day: 0, ids: Array.from({length:79},(_,i) => String(i)) }
  const last = reservation(day,'last',1)
  expect(last?.ids).toHaveLength(80)
  expect(reservation(last!, 'last', 1)?.ids).toHaveLength(80)
  expect(reservation(last!, 'extra', 1)).toBeNull()
  expect(reservation(last!, 'next', 86400000)?.ids).toEqual(['next'])
})

import { chat } from '../../src/v2/chat'
import type { Env } from '../../src/v2/storage'

function fixture(run: (...args: unknown[])=>Promise<unknown>) {
  const values = new Map<string, unknown>([
    ['owner','authorized'],['snapshot',{...room,expiresAt:Date.now()+10000}],
    ['observation:fr',{...sample,observedAt:Date.now()}],['projection',{}]
  ])
  const db = {
    transactionSync: (fn:()=>unknown) => fn(),
    kv: { get:(k:string)=>values.get(k), put:(k:string,v:unknown)=>values.set(k,v),
      list:({prefix=''}={}) => Array.from(values).filter(([k])=>k.startsWith(prefix)) }
  } as unknown as DurableObjectStorage
  const env = {
    AI: {run},
    BUDGET: {getByName:()=>({reserveChat:async()=> 'ok'})}
  } as unknown as Env
  const ask = (q='What changed?') => chat(db,env,'authorized','ip',q)
  return {values,env,ask}
}

test('constrained completion produces only cited facts, and the final two reservations are restricted', async () => {
  let calls = 0
  const {ask,values} = fixture(async ()=>{
    calls++
    return {response:{intent:'impact',picks:[0]}}
  })
  values.set('chat:used',9)
  expect((await ask()).body).toMatchObject({messages:[{mode:'ai',citations:['fr']}]})
  await ask()
  expect(calls).toBe(1)
  await Promise.all([ask('handover'),ask('handover'),ask('handover')])
  expect(calls).toBe(3)
  expect(values.get('chat:used')).toBe(12)
})

test('AI outage is safe, ambiguous failures count and the kill switch skips inference', async () => {
  let calls = 0
  const {ask,env,values} = fixture(async ()=>{
    calls++
    throw Error('unavailable')
  })
  expect((await ask()).body).toMatchObject({messages:[{mode:'fallback',citations:['fr']}]})
  env.AI_DISABLED = 'true'
  await ask()
  expect(calls).toBe(1)
  expect(values.get('chat:used')).toBe(1)
})

test('a late completion cannot revive erased room data', async () => {
  const {ask,values} = fixture(async ()=>{
    values.clear()
    return {response:{intent:'impact',picks:[0]}}
  })
  expect((await ask()).status).toBe(404)
  expect(values.size).toBe(0)
})

test('a midflight correction invalidates the plan and falls back on the latest evidence', async () => {
  const {ask,values} = fixture(async ()=>{
    values.set('snapshot',{...room,revision:2,expiresAt:Date.now()+10000})
    values.set('observation:fix',{...sample,id:'fix',value:1,revision:2,supersedes:'fr'})
    return {response:{intent:'impact',picks:[0]}}
  })
  expect((await ask()).body).toMatchObject({messages:[{mode:'fallback',revision:2,citations:['fix']}]})
})
