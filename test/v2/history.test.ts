import { expect, test } from 'vitest'
import { hour, lifetime } from '../../src/v2/domain'
import { measurement, type Observation } from '../../src/v2/evidence'
import { historyOf } from '../../src/v2/history'

const input = { metric: 'errors', unit: '%', value: 8, observedAt: 100, region: 'Frankfurt' }
const first: Observation = { ...input, type: 'metric', id: 'a', service: 'Web',
  receivedAt: 110, revision: 1, source: 'owner' }

test('manual baselines require explicit bounded validity, corrections require a reason', () => {
  const baseline = { ...input, type: 'baseline' }
  const end = input.observedAt + lifetime
  expect(measurement.safeParse({ ...baseline, validUntil: end }).success).toBe(true)
  for (const invalid of [baseline, { ...baseline, validUntil: end + 1 },
    { ...input, validUntil: end }, { ...input, supersedes: crypto.randomUUID() },
    { ...input, reason: 'Unlinked correction' }]) {
    expect(measurement.safeParse(invalid).success).toBe(false)
  }
})

test('only comparable measurements conflict, and age remains visible during a dispute', () => {
  const second = { ...first, value: 2, id: 'b', revision: 2 }
  for (const delta of [{ region: 'London' }, { unit: 'ms' }, { metric: 'timeouts' },
    { observedAt: 200 }, { value: 8 }]) {
    const history = historyOf([first, { ...second, ...delta }])
    expect(history.describe(first, 200).status).toBe('current')
  }
  const history = historyOf([first, second])
  expect(history.describe(first, hour)).toMatchObject({ status: 'conflicting', stale: true, conflicts: ['b'] })
  expect(history.projection().latest).toBeNull()
})

test('baseline conflicts apply only to overlapping intervals and matching dimensions', () => {
  const a: Observation = { ...first, type: 'baseline', validUntil: 300 }
  const b = { ...a, id: 'b', observedAt: 200, validUntil: 400, value: 3, revision: 2 }
  const lookup = (at: number) => historyOf([a, b]).lookup({ service: 'Web', region: 'Frankfurt', at })
  expect(lookup(199).map(r => r.status)).toEqual(['current'])
  expect(lookup(200).map(r => r.status)).toEqual(['conflicting', 'conflicting'])
  expect(lookup(300).map(r => r.id)).toEqual(['b'])
  expect(lookup(400)).toEqual([])
})
