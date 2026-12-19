import { expect, test } from 'vitest'
import { canAccess, change, creation, hour, lifetime, retryAfter } from '../../src/v2/domain'

test('owner access ends at the absolute deadline', () => {
  expect(lifetime).toBe(604800000)
  expect(canAccess('a', 'a', lifetime, lifetime - 1)).toBe(true)
  expect(canAccess('a', 'a', lifetime, lifetime)).toBe(false)
  expect(canAccess('a', 'b', lifetime, 1)).toBe(false)
  expect(canAccess('', '', lifetime, 1)).toBe(false)
})

test('the rolling window releases exactly the oldest elapsed slots', () => {
  expect(retryAfter(0, null, 0)).toBe(0)
  expect(retryAfter(4, 0, 0)).toBe(0)
  expect(retryAfter(5, 0, 0)).toBe(3600)
  expect(retryAfter(5, 0, hour - 1)).toBe(1)
  expect(retryAfter(5, 0, hour)).toBe(0)
})

test('manual fields are bounded, sanitized and independent of lifecycle', () => {
  const valid = { service: 'Web', title: 'Latency', severity: 'SEV-2' }
  for (const title of ['', ' ', 'x'.repeat(121), 'token=synthetic', 'Bearer example', 'ghp_example']) {
    expect(creation.safeParse({ ...valid, title }).success).toBe(false)
  }
  expect(creation.safeParse({ ...valid, owner: true }).success).toBe(false)
  expect(change.safeParse({ severity: 'SEV-5' }).success).toBe(false)
  expect(change.safeParse({ severity: 'SEV-1', status: 'Resolved' }).success).toBe(false)
})
