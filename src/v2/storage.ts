import { DurableObject } from 'cloudflare:workers'
import { Agent } from 'agents'
import { canAccess, hour, retention, retryAfter, type Input, type Room } from './domain'
import { advanceSimulation, currentRoom, resolveRoom, seedSimulation, simulationPlan, type SimulationWake } from './simulation'
import { chat, reserveChat } from './chat'
import { historyOf } from './history'
import { canRun, delays, freshness, Full, put, type BaselineQuery,
  type Measurement, type Observation, type Pending, type Projection, type Wake } from './evidence'

export interface Env {
  AI?: Ai
  AI_DISABLED?: string
  MANUAL_ROOMS: DurableObjectNamespace<ManualRoom>
  BUDGET: DurableObjectNamespace<Budget>
}

export class Budget extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    const sql = ctx.storage.sql
    sql.exec('CREATE TABLE IF NOT EXISTS attempts (source TEXT, at INTEGER)')
    sql.exec('CREATE INDEX IF NOT EXISTS by_source ON attempts(source, at)')
    sql.exec('CREATE INDEX IF NOT EXISTS by_time ON attempts(at)')
  }

  reserveChat(ip: string, id: string, inference: boolean) {
    return reserveChat(this.ctx.storage, ip, id, inference)
  }

  async reserve(ip: string, operation: 'create' | 'observe' = 'create') {
    const db = this.ctx.storage
    const key = operation + ':' + ip
    const [window, limit] = operation === 'observe' ? [60000, 30] : [hour, 5]
    if (await db.getAlarm() === null) await db.setAlarm(Date.now() + hour)
    return db.transactionSync(() => {
      const now = Date.now()
      const { count, oldest } = db.sql.exec<{ count: number, oldest: number | null }>(
        'SELECT count(*) AS count, min(at) AS oldest FROM attempts WHERE source = ? AND at > ?',
        key, now - window
      ).one()
      const wait = retryAfter(count, oldest, now, limit, window)
      if (!wait) db.sql.exec('INSERT INTO attempts VALUES (?, ?)', key, now)
      return wait
    })
  }

  async alarm() {
    const db = this.ctx.storage
    const now = Date.now()
    db.sql.exec('DELETE FROM attempts WHERE at <= ?', now - hour)
    if (db.sql.exec('SELECT 1 FROM attempts LIMIT 1').toArray().length) {
      await db.setAlarm(now + hour)
    }
  }
}

export class ManualRoom extends Agent<Env> {
  private save(room: Room, operation: string, at: number) {
    const db = this.ctx.storage
    put(db, 'snapshot', room)
    put(db, 'audit:' + room.revision, {
      actor: 'owner', operation, at, outcome: 'accepted', revision: room.revision, severity: room.severity
    })
    return room
  }

  protected deadline(input: Input, createdAt: number) {
    return createdAt + retention(input.mode)
  }

  private async armExpiry(expiresAt: number) {
    // The scheduler stores whole seconds. Round up so we never expire early.
    const when = Math.max(Date.now() + 1000, expiresAt)
    await this.schedule(new Date(Math.ceil(when / 1000) * 1000), 'expire', expiresAt,
      { idempotent: true })
  }

  async onStart() {
    // Backfill the expiry job on first wake for rooms created before V06.
    const room = this.ctx.storage.kv.get<Room>('snapshot')
    if (this.ctx.storage.kv.get('purging')) {
      await this.schedule(1, 'expire', 0, { idempotent: true })
      return
    }
    if (room && !(await this.listSchedules()).some(job => job.callback === 'expire')) {
      await this.armExpiry(room.expiresAt)
    }
  }

  async create(id: string, input: Input, owner: string) {
    const db = this.ctx.storage
    const now = Date.now()
    const expiresAt = this.deadline(input, now)
    await this.armExpiry(expiresAt)
    if (input.mode === 'simulation') {
      for (const { at, payload } of simulationPlan(id, now)) {
        await this.schedule(at, 'stepSimulation', payload)
      }
    }
    return db.transactionSync(() => {
      if (db.kv.get('snapshot') || db.kv.get('purging')) throw new Error('Already initialized')
      put(db, 'owner', owner)
      const room = this.save({ ...input, id, createdAt: now, expiresAt,
        status: 'Investigating', revision: 1 }, 'create', now)
      return input.mode === 'simulation' ? seedSimulation(db, room) : room
    })
  }

  chat(credential: string, ip: string, question?: string) {
    return chat(this.ctx.storage, this.env, credential, ip, question)
  }

  stepSimulation(wake: SimulationWake) {
    advanceSimulation(this.ctx.storage, wake)
  }

  resolve(credential: string, revision: number, reason?: string) {
    return resolveRoom(this.ctx.storage, credential, revision, reason)
  }

  async remove(credential: string, revision: number) {
    return this.ctx.blockConcurrencyWhile(async () => {
      const room = this.access(credential)
      if (!room) return 404
      if (room.revision !== revision) return 412
      // An interruption before commit leaves a harmless callback on a live room.
      await this.schedule(1, 'expire', 0)
      this.eraseRecords()
      return 204
    })
  }

  private eraseRecords() {
    const db = this.ctx.storage
    db.transactionSync(() => {
      for (const [key] of db.kv.list()) {
        if (!key.startsWith('cf_agents:')) db.kv.delete(key)
      }
      db.kv.put('purging', true)
    })
  }

  async expire(deadline: number) {
    const kv = this.ctx.storage.kv
    const room = kv.get<Room>('snapshot')
    if (room) {
      if (deadline !== room.expiresAt) return
      if (Date.now() < deadline) return this.armExpiry(deadline)
      this.eraseRecords()
    }
    if (kv.get('purging')) await this.destroy()
  }

  access(credential: string, severity?: Input['severity']) {
    const db = this.ctx.storage
    return db.transactionSync(() => {
      const room = db.kv.get<Room>('snapshot')
      const now = Date.now()
      if (!room || !canAccess(db.kv.get<string>('owner') ?? '', credential, room.expiresAt, now)) return null
      if (!severity || room.severity === severity) return currentRoom(room, now)
      return this.save({ ...currentRoom(room, now), severity, revision: room.revision + 1 }, 'severity', now)
    })
  }

  private rows() {
    return Array.from(this.ctx.storage.kv.list<Observation>({ prefix: 'observation:' }), ([, row]) => row)
      .sort((a, b) => a.revision - b.revision)
  }

  baselines(credential: string, query: BaselineQuery) {
    const room = this.access(credential)
    if (!room) return null
    return { revision: room.revision, at: query.at, baselines: historyOf(this.rows()).lookup(query) }
  }

  history(credential: string, id?: string) {
    const room = this.access(credential)
    if (!room) return null
    const kv = this.ctx.storage.kv
    const pending = kv.get<Pending>('pending')
    const observations = this.rows()
    const history = historyOf(observations)
    const now = Date.now()
    const checks = Array.from(kv.list<{ revision: number, observationId?: string | null }>({ prefix: 'check:' }),
      ([, row]) => ({ ...row, challengedBy: history.challengedBy(row.observationId) }))
      .sort((a, b) => a.revision - b.revision)
    if (id) {
      const observation = observations.find(row => row.id === id)
      if (!observation) return null
      return { revision: room.revision, observation, ...history.describe(observation, now),
        ageMs: now - observation.observedAt, checks: checks.filter(check => check.observationId === id) }
    }
    return {
      revision: room.revision, room,
      observations,
      latest: history.projection().latest,
      pending: pending ? { since: pending.since, through: pending.through,
        delayed: Date.now() - pending.since >= delays[1] * 1000 } : null,
      checks
    }
  }

  async record(credential: string, ip: string, key: string, input: Measurement) {
    const db = this.ctx.storage
    // Serialize the short admission path, never an investigation or model call.
    return this.ctx.blockConcurrencyWhile(async () => {
      const authorized = this.access(credential)
      if (!authorized) return { status: 404 }
      if (authorized.mode === 'simulation' || authorized.status === 'Resolved') return { status: 403 }
      const receipt = db.kv.get<{ payload: string, id: string }>('receipt:' + key)
      const payload = JSON.stringify(input)
      if (receipt) {
        if (receipt.payload !== payload) return { status: 409 }
        return { status: 200, row: db.kv.get<Observation>('observation:' + receipt.id) }
      }
      const rows = this.rows()
      const type = input.type ?? 'metric'
      if (input.supersedes) {
        const target = rows.find(row => row.id === input.supersedes)
        if (!target) return { status: 404 }
        if (target.type !== type || rows.some(row => row.supersedes === target.id)) return { status: 409 }
      }
      if (rows.length >= 500) return { status: 507 }
      const wait = await this.env.BUDGET.getByName('global').reserve(ip, 'observe')
      if (wait) return { status: 429, wait }

      const prior = db.kv.get<Pending>('pending')
      const batch = prior?.batch ?? crypto.randomUUID()
      // Arm first. An orphaned wake sees no matching batch and cannot apply.
      if (!prior) {
        for (const [i, seconds] of delays.entries()) {
          await this.schedule<Wake>(seconds, 'investigate',
            { batch, roomId: authorized.id, attempt: i + 1 }, { retry: { maxAttempts: 1 } })
        }
      }
      const room = this.access(credential)
      if (!room) return { status: 404 }
      try {
        return db.transactionSync(() => {
          const revision = room.revision + 1
          const row: Observation = { ...input, type, source: 'owner', service: room.service,
            id: crypto.randomUUID(), receivedAt: Date.now(), revision }
          put(db, 'observation:' + row.id, row)
          put(db, 'receipt:' + key, { payload, id: row.id })
          put(db, 'snapshot', { ...room, revision })
          put(db, 'projection', historyOf([...rows, row]).projection())
          put(db, 'pending', { batch, since: prior?.since ?? row.receivedAt, through: revision })
          return { status: 201, row }
        })
      } catch (error) {
        return { status: error instanceof Full ? 507 : 503 }
      }
    })
  }

  investigate(wake: Wake) {
    const db = this.ctx.storage
    const room = db.kv.get<Room>('snapshot')
    const pending = db.kv.get<Pending>('pending')
    const now = Date.now()
    if (!room || !pending || !canRun(room, pending, wake, now)) return
    const latest = db.kv.get<Projection>('projection')!.latest
    const revision = room.revision + 1
    const result = { revision, through: pending.through, checkedAt: now, attempt: wake.attempt,
      delayed: now - pending.since >= delays[1] * 1000,
      observationId: latest?.id ?? null,
      freshness: latest ? freshness(latest.observedAt, now) : 'unknown' }
    const finish = (check: object) => db.transactionSync(() => {
      put(db, 'check:' + wake.batch, check, true)
      put(db, 'snapshot', { ...room, revision }, true)
      put(db, 'pending', null, true)
    })
    try {
      finish(result)
    } catch {
      // Later deliveries are already durable. Leave the pending batch intact.
      if (wake.attempt < delays.length) return
      finish({ revision, through: pending.through, checkedAt: now, error: 'Check failed' })
    }
  }
}
