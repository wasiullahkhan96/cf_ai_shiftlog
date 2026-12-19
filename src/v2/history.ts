import { freshness, type BaselineQuery, type Observation, type Projection } from './evidence'

// The room has at most 500 records. Build the version graph from immutable
// observations so historical lookups cannot depend on a recent-message window.
export function historyOf(rows: Observation[]) {
  const byId = new Map(rows.map(row => [row.id, row]))
  const successor = new Map<string, string>()
  for (const row of rows) {
    if (row.supersedes) successor.set(row.supersedes, row.id)
  }
  const active = rows.filter(row => !successor.has(row.id))
  const metrics = active.filter(row => row.type === 'metric')
  const baselines = active.filter(row => row.type === 'baseline')

  function conflicts(row: Observation, at: number) {
    if (row.type === 'event' || successor.has(row.id)) return []
    const peers = row.type === 'baseline' ? baselines : metrics
    return peers.filter(other => other.service === row.service && other.region === row.region &&
      other.metric === row.metric && other.unit === row.unit && other.value !== row.value &&
      (row.type === 'metric' ? other.observedAt === row.observedAt :
        covers(row, at) && covers(other, at))).map(other => other.id)
  }

  function describe(row: Observation, at: number) {
    const supersededBy = successor.get(row.id) ?? null
    const disputed = conflicts(row, at)
    const stale = row.type === 'event' ? false : row.type === 'baseline' ? !covers(row, at)
      : row.source === 'simulator' ? at - row.observedAt >= 45000 : freshness(row.observedAt, at) === 'stale'
    const status = supersededBy ? 'superseded' : disputed.length ? 'conflicting' : stale ? 'stale' : 'current'
    return { status, stale, supersededBy, conflicts: disputed }
  }

  function challengedBy(id: string | null | undefined) {
    const source = id && byId.get(id)
    if (!source) return []
    const replacement = successor.get(source.id)
    return replacement ? [replacement] : conflicts(source, source.observedAt)
  }

  function projection(): Projection {
    const latest = metrics.reduce<Observation | null>((best, row) =>
      !best || row.observedAt > best.observedAt ||
        (row.observedAt === best.observedAt && row.revision > best.revision) ? row : best, null)
    return { count: rows.length, latest: latest && !conflicts(latest, latest.observedAt).length ? latest : null }
  }

  function lookup(query: BaselineQuery) {
    return baselines.filter(row => row.service === query.service && row.region === query.region &&
      (!query.metric || row.metric === query.metric) && (!query.unit || row.unit === query.unit) &&
      covers(row, query.at)).map(row => ({
        ...row, status: describe(row, query.at).status
      }))
  }

  return { challengedBy, describe, projection, lookup }
}

function covers(row: Observation, at: number) {
  return row.observedAt <= at && row.validUntil !== undefined && at < row.validUntil
}
