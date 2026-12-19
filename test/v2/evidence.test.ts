import { expect, test } from 'vitest'
import { canRun, freshness, measurement } from '../../src/v2/evidence'
import { retryAfter } from '../../src/v2/domain'

test('freshness depends on measurement time even at the exact 30-minute boundary', () => {
  expect(freshness(500, 1800499)).toBe('fresh')
  expect(freshness(500, 1800500)).toBe('stale')
})

test('bound metric inputs and reject credential-shaped labels', () => {
  const valid = { metric: 'errors', value: 0, unit: '%', observedAt: 1 }
  expect(measurement.safeParse(valid).success).toBe(true)
  for (const fields of [{ region: 'b'.repeat(64) }, { unit: 'Bearer example' }, { value: Infinity },
    { observedAt: -1 }, { receivedAt: 20 }, { value: '1' }]) {
    expect(measurement.safeParse({ ...valid, ...fields }).success).toBe(false)
  }
})

test('stale batches, other rooms, expiry and attempts beyond budget cannot apply', () => {
  const room = { id: 'one', title: 'Test', service: 'Web', severity: 'SEV-2',
    createdAt: 1, expiresAt: 100, status: 'Investigating', revision: 3 } as const
  const pending = { batch: 'a', since: 2, through: 3 }
  const wake = { batch: 'a', roomId: 'one', attempt: 1 }
  expect(canRun(room, pending, wake, 99)).toBe(true)
  expect(canRun(room, pending, wake, 100)).toBe(false)
  for (const stale of [{ batch: 'old' }, { roomId: 'two' }, { attempt: 4 }]) {
    expect(canRun(room, pending, { ...wake, ...stale }, 99)).toBe(false)
  }
})

test('submission quota uses the minute window', () => {
  expect(retryAfter(29, 0, 0, 30, 60000)).toBe(0)
  expect(retryAfter(30, 0, 0, 30, 60000)).toBe(60)
  expect(retryAfter(30, 0, 60000, 30, 60000)).toBe(0)
})
