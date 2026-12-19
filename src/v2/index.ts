import { getAgentByName } from 'agents'
import legacy from '../index.js'
import { z } from 'zod'
import { creation, change, label, retention } from './domain'
import { chatInput } from './chat'
import { baselineQuery, keySchema, measurement } from './evidence'
import type { Env } from './storage'

export { Incident } from '../index.js'
export { Budget, ManualRoom } from './storage'

const root = '/api/v2/rooms'
const roomPath = /^\/api\/v2\/rooms\/([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})(\/chat|\/resolve|\/severity|\/observations|\/baselines\/query)?(?:\/([a-f0-9-]{36}))?$/
const cookieName = (id: string) => '__Host-shiftlog-' + id
const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
async function digest(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))))
}

function reply(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } })
}
const denied = () => reply({ error: 'Room unavailable' }, 404)

async function handle(request: Request, env: Env, url: URL) {
  const match = roomPath.exec(url.pathname)
  const creating = url.pathname === root
  if ((!creating && !match) || url.search || request.headers.has('Upgrade')) return denied()
  const detail = match?.[3]
  if (detail && (match?.[2] !== '/observations' || !keySchema.safeParse(detail).success)) return denied()
  const lookup = match?.[2] === '/baselines/query'
  const chatting = match?.[2] === '/chat'
  const evidence = match?.[2] === '/observations' && !detail
  const resolving = match?.[2] === '/resolve'
  const deleting = !!match && !match[2] && request.method === 'DELETE'
  const method = deleting ? 'DELETE' : (evidence || chatting) ? (request.method === 'POST' ? 'POST' : 'GET')
    : creating || lookup || resolving ? 'POST' : match?.[2] === '/severity' ? 'PATCH' : 'GET'
  if (request.method !== method) return reply({ error: 'Unsupported method' }, 405, { Allow: evidence || chatting ? 'GET, POST' : method })

  let body: unknown
  if (method !== 'GET') {
    const headers = request.headers
    if (headers.get('Origin') !== url.origin) return reply({ error: 'Forbidden' }, 403)
    if (!deleting && headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json')
      return reply({ error: 'JSON required' }, 415)
    if (!deleting && !(Number(headers.get('Content-Length') ?? Infinity) <= 2048))
      return reply({ error: 'Body too large' }, 413)
    if (!deleting) body = await request.json().catch(() => null)
  }

  if (creating) {
    const input = creation.safeParse(body)
    if (!input.success) return reply({ error: 'Invalid room or sensitive input' }, 400)
    const ip = request.headers.get('CF-Connecting-IP')
    if (!ip) return reply({ error: 'Creation unavailable' }, 503)
    const wait = await env.BUDGET.getByName('global').reserve(await digest(ip))
    if (wait) return reply({ error: 'Creation limit reached' }, 429, { 'Retry-After': String(wait) })

    const id = crypto.randomUUID()
    const token = hex(crypto.getRandomValues(new Uint8Array(32)))
    const agent = await getAgentByName(env.MANUAL_ROOMS, id)
    const room = await agent.create(id, input.data, await digest(token))
    return reply(room, 201, {
      Location: root + '/' + id,
      'Set-Cookie': cookieName(id) + '=' + token + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=' + retention(input.data.mode) / 1000
    })
  }

  const id = match![1]
  const prefix = cookieName(id) + '='
  const token = request.headers.get('Cookie')?.split(';').map(s => s.trim())
    .find(s => s.startsWith(prefix))?.slice(prefix.length)
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return denied()
  const update = method === 'PATCH' ? change.safeParse(body) : undefined
  if (update && !update.success) return reply({ error: 'Invalid severity' }, 400)
  const agent = await getAgentByName(env.MANUAL_ROOMS, id)
  const credential = await digest(token)
  if (deleting || resolving) {
    const tag = request.headers.get('If-Match')?.match(/^"([1-9]\d*)"$/)
    if (!tag) return reply({ error: 'Current room revision required' }, 428)
    if (resolving) {
      const input = z.strictObject({ reason: label.optional() }).safeParse(body)
      if (!input.success) return reply({ error: 'Invalid or sensitive rationale' }, 400)
      const result = await agent.resolve(credential, Number(tag[1]), input.data.reason)
      if (result.status === 404) return denied()
      return result.room ? reply(result.room) : reply({ error: result.status === 412
        ? 'Room changed. Refresh first.' : 'Recovery requires fresh evidence and owner confirmation.' }, result.status)
    }
    const result = await agent.remove(credential, Number(tag[1]))
    if (result === 404) return denied()
    if (result === 412) return reply({ error: 'Refresh before deleting this room' }, 412)
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store',
      'Set-Cookie': prefix + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0' } })
  }
  if (chatting) {
    const data = method === 'POST' ? chatInput.safeParse(body) : undefined
    if (data && !data.success) return reply({ error: 'Check question length and remove secrets' }, 400)
    const ip = request.headers.get('CF-Connecting-IP')
    if (!ip && data) return reply({ error: 'Chat unavailable' }, 503)
    const result = await agent.chat(credential, ip ? await digest(ip) : '', data?.data.question)
    return reply(result.body, result.status)
  }
  if (lookup) {
    const query = baselineQuery.safeParse(body)
    if (!query.success || query.data.at > Date.now()) return reply({ error: 'Invalid baseline query' }, 400)
    const result = await agent.baselines(credential, query.data)
    return result ? reply(result) : denied()
  }
  if (evidence || detail) {
    if (method === 'GET') {
      const history = await agent.history(credential, detail)
      return history ? reply(history) : denied()
    }
    const key = keySchema.safeParse(request.headers.get('Idempotency-Key'))
    const input = measurement.safeParse(body)
    if (!key.success || !input.success || input.data.observedAt > Date.now())
      return reply({ error: 'Check measurement, timestamp and request key. Remove any secrets.' }, 400)
    const ip = request.headers.get('CF-Connecting-IP')
    if (!ip) return reply({ error: 'Submission unavailable' }, 503)
    const result = await agent.record(credential, await digest(ip), key.data.toLowerCase(), input.data)
    if (result.status === 404) return denied()
    if (result.status === 403) return reply({ error: 'This room does not accept manual evidence' }, 403)
    if (result.status === 409) return reply({ error: 'Key conflict or correction target is no longer valid' }, 409)
    if (result.status === 429) return reply({ error: 'Observation limit reached' }, 429, { 'Retry-After': String(result.wait) })
    if (result.status === 507) return reply({ error: 'Room capacity reached' }, 507)
    if (!result.row) return reply({ error: 'Submission unavailable' }, 503)
    return reply(result.row, result.status)
  }
  const room = await agent.access(credential, update?.data.severity)
  return room ? reply(room) : denied()
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/api/incident') {
      // Retain V1 readback and erasure without a second path to inference.
      if (request.method === 'POST') return reply({ error: 'Start a V2 room for new reports' }, 405)
      return legacy.fetch(request, env)
    }
    try {
      return await handle(request, env, url)
    } catch {
      return reply({ error: 'Room service unavailable' }, 503)
    }
  }
} satisfies ExportedHandler<Env>
