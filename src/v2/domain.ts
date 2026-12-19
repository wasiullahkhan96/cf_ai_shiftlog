import { z } from 'zod'

export const hour = 3600000
export const lifetime = 7 * 24 * hour
const secret = /(?:\b[a-f0-9]{64}\b|bearer\s+\S+|(?:password|api[_-]?key|token|secret)\s*[:=]|-----BEGIN .*PRIVATE KEY-----|gh[pousr]_|github_pat_|sk-[\w-]{12,}|AKIA[A-Z0-9]{16}|eyJ[\w-]+\.[\w-]+\.)/i
export const label = z.string().trim().min(1).max(120).refine(value =>
  !secret.test(value) && !/[\x00-\x1f\x7f]/.test(value))
export const change = z.strictObject({ severity: z.enum(['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4']) })
export const creation = change.extend({
  title: label, service: label, mode: z.enum(['manual', 'simulation']).optional()
})
export function retention(mode: Input['mode']) {
  return mode === 'simulation' ? 24 * hour : lifetime
}
export type Input = z.infer<typeof creation>
export type Room = Input & {
  id: string
  createdAt: number
  expiresAt: number
  status: 'Investigating' | 'Monitoring' | 'Recovery pending' | 'Resolved'
  simulation?: { step: number, nextAt: number | null, healthy: number, eligibleUntil: number | null }
  resolvedAt?: number
  revision: number
}

export function canAccess(owner: string, presented: string, expiresAt: number, now: number) {
  return !!owner && owner === presented && now < expiresAt
}

export function retryAfter(count: number, oldest: number | null, now: number, limit = 5, window = hour) {
  if (count < limit || oldest === null) return 0
  return Math.max(0, Math.ceil((oldest + window - now) / 1000))
}
