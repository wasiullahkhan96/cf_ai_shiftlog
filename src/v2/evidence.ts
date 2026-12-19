import { z } from 'zod'
import { hour, label, lifetime, type Room } from './domain'

export const keySchema = z.uuid()
export const measurement = z.strictObject({
  metric: label,
  region: label.optional(),
  value: z.number(),
  unit: label,
  observedAt: z.int().nonnegative(),
  type: z.enum(['metric', 'baseline']).optional(),
  validUntil: z.int().positive().optional(),
  supersedes: keySchema.optional(),
  reason: label.optional()
}).refine(row => Boolean(row.supersedes) === Boolean(row.reason))
  .refine(row => row.type === 'baseline'
    ? row.validUntil !== undefined && row.validUntil > row.observedAt && row.validUntil - row.observedAt <= lifetime
    : row.validUntil === undefined)

export const baselineQuery = z.strictObject({
  service: label, region: label.optional(), at: z.int().nonnegative(),
  metric: label.optional(), unit: label.optional()
})
export type BaselineQuery = z.infer<typeof baselineQuery>
export type Measurement = z.infer<typeof measurement>
export type Observation = Omit<Measurement, 'type'> & {
  id: string
  type: 'metric' | 'baseline' | 'event'
  service: string
  source: 'owner' | 'simulator'
  receivedAt: number
  revision: number
}
export type Projection = { count: number, latest: Observation | null }
export type Pending = { batch: string, since: number, through: number }
export type Wake = { batch: string, roomId: string, attempt: number }
export const delays = [3, 8, 18]

export function freshness(observedAt: number, now: number) {
  return now - observedAt < hour / 2 ? 'fresh' : 'stale'
}

export function canRun(room: Room, pending: Pending, wake: Wake, now: number) {
  return room.id === wake.roomId && pending.batch === wake.batch &&
    room.status === 'Investigating' && room.expiresAt > now &&
    wake.attempt >= 1 && wake.attempt <= delays.length
}

export class Full extends Error {}
const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length

// Only call inside transactionSync. Older V03 rooms predate the byte counter.
export function put(db: DurableObjectStorage, key: string, value: unknown, completing = false) {
  const kv = db.kv
  let used = kv.get<number>('usage')
  if (used === undefined) {
    used = 12 // usage key and up to seven digits for the counter
    for (const [k, v] of kv.list()) used += k.length + bytes(v)
  }
  const prior = kv.get(key)
  used += bytes(value) + (prior === undefined ? key.length : -bytes(prior))
  if (used > 2_000_000 - (completing ? 0 : 1024)) throw new Full()
  kv.put(key, value)
  kv.put('usage', used)
}
