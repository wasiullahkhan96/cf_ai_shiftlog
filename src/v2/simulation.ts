import { canAccess, label, type Room } from './domain'
import { freshness, put, type Observation } from './evidence'
import { historyOf } from './history'

const interval = 15_000
const freshFor = 45_000
const finalStep = 6
export type SimulationWake = { id: string, createdAt: number, step: number }

function due(start: number, step: number) {
  return start + step * interval
}

export function simulationPlan(id: string, createdAt: number) {
  return Array.from({ length: finalStep }, (_, i) => {
    const step = i + 1
    // Agent schedules are second-granularity. Never deliver before the synthetic sample exists.
    const at = new Date(Math.ceil(due(createdAt, step) / 1000) * 1000)
    return { at, payload: { id, createdAt, step } }
  })
}

function evidence(db: DurableObjectStorage) {
  return Array.from(db.kv.list<Observation>({ prefix: 'observation:' }), ([, row]) => row)
}

// Only this sampler knows the scenario. Neither a client nor the assessment
// receives future readings. Observation and receipt timestamps are distinct.
function sample(room: Room, step: number, receivedAt: number) {
  const observedAt = due(room.createdAt, step)
  const rows: Observation[] = []
  function add(region: string, value: number, changes: Partial<Observation> = {}) {
    rows.push({ id: crypto.randomUUID(), service: room.service, source: 'simulator',
      type: 'metric', metric: 'Checkout errors', unit: '%', region, value, observedAt,
      receivedAt, revision: room.revision + rows.length + 1, ...changes })
  }
  if (step === 0) add('Frankfurt', 0.2, { type: 'baseline', validUntil: room.expiresAt })
  if (step === 2) add('Frankfurt', 1, { type: 'event', metric: 'Deployment observed',
    unit: 'event', observedAt: room.createdAt - 60_000 })
  if (step === 3) add('Frankfurt', 1, { type: 'event', metric: 'Rollback observed', unit: 'event' })
  add('London', 0.2)
  add('Amsterdam', 0.2)
  add('Frankfurt', [8, 8.4, 8.1, 1, 0.2, 0.2, 0.2][step])
  return rows
}

function apply(db: DurableObjectStorage, room: Room, step: number, now: number) {
  const late = now - due(room.createdAt, step)
  const missed = late >= interval
  const rows = missed ? [] : sample(room, step, now)
  const all = [...evidence(db), ...rows]
  const history = historyOf(all)
  const reading = rows.find(row => row.region === 'Frankfurt' && row.type === 'metric')
  const rolledBack = all.some(r => r.type === 'event' && r.metric === 'Rollback observed')
  const healthyNow = reading && reading.value <= 0.5 && rolledBack &&
    history.describe(reading, now).status === 'current'
  const previous = room.simulation
  const consecutive = previous && previous.step === step - 1
  const healthy = healthyNow ? (consecutive ? previous.healthy : 0) + 1 : 0
  const eligibleUntil = healthy >= 2 ? due(room.createdAt, step - 1) + freshFor : null
  const status = eligibleUntil ? 'Recovery pending'
    : !rolledBack || (step > 3 && reading && reading.value > 0.5) ? 'Investigating' : 'Monitoring'
  const nextAt = step === finalStep ? null : due(room.createdAt, step + 1)
  const revision = room.revision + rows.length + 1
  const updated: Room = { ...room, status, revision, simulation: { step, nextAt, healthy, eligibleUntil } }
  for (const row of rows) put(db, 'observation:' + row.id, row)
  put(db, 'projection', history.projection())
  put(db, 'check:simulation:' + step, {
    revision, checkedAt: now, through: revision - 1, step, delayed: late > 3000,
    missedSteps: previous ? step - previous.step - 1 : 0, observationId: reading?.id ?? null,
    ...(reading ? { freshness: 'fresh' } : { error: 'Missed sampling window' })
  })
  put(db, 'snapshot', updated)
  return updated
}

// Called inside the same transaction that writes the owner and initial room.
export function seedSimulation(db: DurableObjectStorage, room: Room) {
  return apply(db, room, 0, Date.now())
}

export function advanceSimulation(db: DurableObjectStorage, wake: SimulationWake) {
  db.transactionSync(() => {
    const room = db.kv.get<Room>('snapshot')
    const now = Date.now()
    if (!room || room.mode !== 'simulation' || !room.simulation || room.status === 'Resolved' ||
        now >= room.expiresAt || wake.id !== room.id || wake.createdAt !== room.createdAt ||
        !Number.isInteger(wake.step) || wake.step <= room.simulation.step || wake.step > finalStep ||
        now < due(room.createdAt, wake.step)) return
    apply(db, room, wake.step, now)
  })
}

export function currentRoom(room: Room, now = Date.now()): Room {
  const state = room.simulation
  if (!state || room.status === 'Resolved') return room
  const stale = now >= due(room.createdAt, state.step) + freshFor
  if (stale || (state.eligibleUntil && now >= state.eligibleUntil)) {
    return { ...room, status: room.status === 'Recovery pending' ? 'Monitoring' : room.status,
      simulation: { ...state, healthy: stale ? 0 : 1, eligibleUntil: null } }
  }
  return room
}

export function resolveRoom(db: DurableObjectStorage, credential: string, revision: number, reason?: string):
    { status: number, room?: Room } {
  return db.transactionSync(() => {
    const snapshot = db.kv.get<Room>('snapshot')
    const now = Date.now()
    if (!snapshot || !canAccess(db.kv.get<string>('owner') ?? '', credential, snapshot.expiresAt, now)) {
      return { status: 404 }
    }
    const room = currentRoom(snapshot, now)
    if (room.revision !== revision) return { status: 412 }
    if (room.status === 'Resolved') return { status: 409 }
    const rationale = label.safeParse(reason)
    if (reason !== undefined && !rationale.success) return { status: 400 }
    const rows = evidence(db)
    const history = historyOf(rows)
    let sources: string[]
    if (room.mode === 'simulation') {
      if (room.status !== 'Recovery pending' || !room.simulation?.eligibleUntil) return { status: 409 }
      const readings = rows.filter(r => r.type === 'metric' && r.region === 'Frankfurt')
        .sort((a, b) => b.observedAt - a.observedAt).slice(0, 2)
      if (readings.length !== 2 || readings[0].observedAt - readings[1].observedAt < interval ||
          readings.some(r => r.value > 0.5 || now - r.observedAt >= freshFor ||
            history.describe(r, now).status !== 'current')) return { status: 409 }
      sources = readings.map(r => r.id)
    } else {
      if (!rationale.success) return { status: 400 }
      const latest = history.projection().latest
      if (!latest || latest.source !== 'owner' || freshness(latest.observedAt, now) !== 'fresh' ||
          rows.some(r => r.type === 'metric' && history.describe(r, now).status === 'conflicting')) {
        return { status: 409 }
      }
      sources = [latest.id]
    }
    const updated: Room = { ...room, status: 'Resolved', resolvedAt: now, revision: revision + 1 }
    if (updated.simulation) updated.simulation = { ...updated.simulation, nextAt: null, eligibleUntil: null }
    put(db, 'snapshot', updated)
    if (db.kv.get('pending')) put(db, 'pending', null)
    put(db, 'audit:' + updated.revision, { actor: 'owner', operation: 'resolve', at: now,
      outcome: 'accepted', revision: updated.revision, sources, reason: rationale.data })
    return { status: 200, room: updated }
  })
}
