import { afterEach, expect, test, vi } from 'vitest'
import { advanceSimulation, currentRoom, resolveRoom, seedSimulation, simulationPlan } from '../../src/v2/simulation'

afterEach(() => vi.useRealTimers())

function scenario() {
  vi.useFakeTimers()
  const origin = 1700000000321
  vi.setSystemTime(origin)
  const data = new Map<string, any>([['owner', 'credential']])
  const db = { kv: {
    put: data.set.bind(data), get: data.get.bind(data),
    list: ({prefix = ''} = {}) => [...data.entries()].filter(([key]) => key.startsWith(prefix))
  }, transactionSync: (run: () => unknown) => run() } as unknown as DurableObjectStorage
  seedSimulation(db, { id: 'one', mode: 'simulation', service: 'Checkout', title: 'Errors', severity: 'SEV-2',
    createdAt: origin, expiresAt: origin + 86400000, status: 'Investigating', revision: 1 })
  const plan = simulationPlan('one', origin)
  const run = (step: number, offset = 0) => {
    vi.setSystemTime(plan[step - 1].at.getTime() + offset)
    advanceSimulation(db, plan[step - 1].payload)
  }
  const room = () => currentRoom(data.get('snapshot'))
  const confirm = () => resolveRoom(db, 'credential', room().revision)
  return { data, db, run, room, plan, confirm }
}

test('retries, mismatched identities and late callbacks cannot mint extra samples', () => {
  const { db, data, room, plan, run } = scenario()
  expect(plan).toHaveLength(6)
  expect(room().simulation?.step).toBe(0)
  run(1)
  const before = room()
  run(1)
  advanceSimulation(db, { ...plan[1].payload, id: 'another' })
  expect(room()).toEqual(before)
  data.clear()
  run(2)
  expect(data.size).toBe(0)
})

test('rollback is not recovery and only a current owner can confirm', () => {
  const { db, room, run, confirm } = scenario()
  for (let i = 1; i <= 3; i++) run(i)
  expect(room().status).toBe('Monitoring')
  expect(confirm().status).toBe(409)
  run(4)
  expect(confirm().status).toBe(409)
  run(5)
  expect(room().status).toBe('Recovery pending')
  expect(resolveRoom(db, 'other', room().revision).status).toBe(404)
  expect(resolveRoom(db, 'credential', room().revision - 1).status).toBe(412)
  expect(confirm().status).toBe(200)
  const resolved = room()
  run(6)
  expect(room()).toEqual(resolved)
  expect(room().status).toBe('Resolved')
})

test('the first of two healthy samples expiring invalidates confirmation', () => {
  const { run, room, confirm } = scenario()
  for (let i = 1; i <= 6; i++) run(i)
  vi.setSystemTime(room().simulation!.eligibleUntil!)
  expect(room().status).toBe('Monitoring')
  expect(confirm().status).toBe(409)
})

test('a missed check breaks the streak and no readings are backfilled', () => {
  const { run, room, data, confirm } = scenario()
  for (const step of [1, 2, 3, 4, 6]) run(step)
  expect(room().simulation?.healthy).toBe(1)
  expect(confirm().status).toBe(409)
  expect([...data.values()].filter(r => r.type === 'metric' && r.region === 'Frankfurt')).toHaveLength(6)
})

test('late telemetry records a missed window and expired rooms reject later ticks', () => {
  const { data, run, room } = scenario()
  run(1, 15000)
  expect(data.get('check:simulation:1').error).toBe('Missed sampling window')
  expect([...data.values()].filter(r => r.type === 'metric')).toHaveLength(3)
  const before = room()
  run(2, 86400000)
  expect(data.get('snapshot')).toEqual(before)
})

test('assessment refuses a disputed reading even if the cached status is eligible', () => {
  const { run, data, confirm } = scenario()
  for (let i = 1; i <= 5; i++) run(i)
  const sample = data.get('projection').latest
  data.set('observation:disputed', { ...sample, id: 'disputed', value: 7 })
  expect(confirm().status).toBe(409)
})
