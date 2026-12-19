import { DurableObject } from 'cloudflare:workers'
import { summarize } from './brief.js'

const reply = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
const fail = (error, status) => reply({ error }, status)

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/incident') return fail('Unknown route', 404)
    const key = request.headers.get('X-Incident')
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(key))
      return fail('Invalid incident key', 400)
    if (!['GET','POST','DELETE'].includes(request.method)) return fail('Unsupported method', 405)
    if (request.method === 'POST' && !(Number(request.headers.get('Content-Length') ?? Infinity) <= 8192))
      return fail('Request too large', 413)
    if (request.method === 'POST' && env.DEMO !== 'true') {
      const ip = request.headers.get('CF-Connecting-IP') ?? 'local'
      const { success } = await env.UPDATES.limit({ key: ip })
      if (!success) return fail('Too many updates. Try again in a minute.', 429)
    }
    return env.ROOMS.getByName(key).fetch(request)
  }
}

export class Incident extends DurableObject {
  busy = false

  async fetch(request) {
    const db = this.ctx.storage
    const read = () => db.kv.get('state') ?? { notes: [], brief: null, version: null }
    const show = state => reply({ ...state, demo: this.env.DEMO === 'true' })
    if (request.method === 'GET') return show(read())
    const body = request.method === 'POST' ? await request.json().catch(() => null) : null
    // No yield between revision check and lock. Readers see the last committed pair.
    const state = read()
    if (this.busy || request.headers.get('If-Match') !== (state.version ?? 'empty'))
      return fail('Another update is in progress or saved. Refresh and retry.', 409)
    if (request.method === 'DELETE') {
      db.kv.delete('state')
      return show(read())
    }
    const text = typeof body?.text === 'string' && body.text.trim()
    if (!text || text.length > 600) return fail('Enter 1–600 characters.', 400)
    if (state.notes.length >= 50) return fail('Copy the handoff and start a new incident.', 409)
    this.busy = true
    try {
      const notes = [...state.notes, { id: state.notes.length + 1, at: Date.now(), text, answering: state.brief?.question }]
      const brief = await summarize(this.env, notes)
      const updated = { notes, brief, version: crypto.randomUUID() }
      db.kv.put('state', updated)
      return show(updated)
    } catch {
      return fail('Could not save this update. Your draft is still here. Try again.', 502)
    } finally {
      this.busy = false
    }
  }
}
