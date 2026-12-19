import { DurableObject } from 'cloudflare:workers'
import { Agent } from 'agents'
import { canAccess, hour, lifetime, retryAfter, type Input, type Room } from './domain'

export interface Env {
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

  async reserve(key: string) {
    const db = this.ctx.storage
    if (await db.getAlarm() === null) await db.setAlarm(Date.now() + hour)
    return db.transactionSync(() => {
      const now = Date.now()
      const { count, oldest } = db.sql.exec<{ count: number, oldest: number | null }>(
        'SELECT count(*) AS count, min(at) AS oldest FROM attempts WHERE source = ? AND at > ?',
        key, now - hour
      ).one()
      const wait = retryAfter(count, oldest, now)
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
    db.kv.put('snapshot', room)
    db.kv.put('audit:' + room.revision, {
      actor: 'owner', operation, at, outcome: 'accepted', revision: room.revision, severity: room.severity
    })
    return room
  }

  create(id: string, input: Input, owner: string) {
    const db = this.ctx.storage
    return db.transactionSync(() => {
      if (db.kv.get('snapshot')) throw new Error('Already initialized')
      db.kv.put('owner', owner)
      const now = Date.now()
      return this.save({ ...input, id, createdAt: now, expiresAt: now + lifetime,
        status: 'Investigating', revision: 1 }, 'create', now)
    })
  }

  access(credential: string, severity?: Input['severity']) {
    const db = this.ctx.storage
    return db.transactionSync(() => {
      const room = db.kv.get<Room>('snapshot')
      const now = Date.now()
      if (!room || !canAccess(db.kv.get<string>('owner') ?? '', credential, room.expiresAt, now)) return null
      if (!severity || room.severity === severity) return room
      return this.save({ ...room, severity, revision: room.revision + 1 }, 'severity', now)
    })
  }
}
