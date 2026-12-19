import { getAgentByName } from 'agents'
import legacy from '../index.js'
import { creation, change, lifetime } from './domain'
import type { Env } from './storage'

export { Incident } from '../index.js'
export { Budget, ManualRoom } from './storage'

const root = '/api/v2/rooms'
const roomPath = /^\/api\/v2\/rooms\/([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})(\/severity)?$/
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
  const method = creating ? 'POST' : match?.[2] ? 'PATCH' : 'GET'
  if (request.method !== method) return reply({ error: 'Unsupported method' }, 405, { Allow: method })

  let body: unknown
  if (method !== 'GET') {
    const headers = request.headers
    if (headers.get('Origin') !== url.origin) return reply({ error: 'Forbidden' }, 403)
    if (headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json')
      return reply({ error: 'JSON required' }, 415)
    if (!(Number(headers.get('Content-Length') ?? Infinity) <= 2048))
      return reply({ error: 'Body too large' }, 413)
    body = await request.json().catch(() => null)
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
      'Set-Cookie': cookieName(id) + '=' + token + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=' + lifetime / 1000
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
  const room = await agent.access(await digest(token), update?.data.severity)
  return room ? reply(room) : denied()
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/api/incident') return legacy.fetch(request, env)
    try {
      return await handle(request, env, url)
    } catch {
      return reply({ error: 'Room service unavailable' }, 503)
    }
  }
} satisfies ExportedHandler<Env>
