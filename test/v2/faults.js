// Miniflare-only module. The harness supplies a constant fault for this isolate.
import worker, { ManualRoom as Room } from './index.js'
export { Incident, Budget } from './index.js'

export default {
  async fetch(request, env) {
    const [, scope, id, action] = new URL(request.url).pathname.split('/')
    if (scope !== 'test') return worker.fetch(request, env)
    const agent = env.MANUAL_ROOMS.getByName(id)
    return Response.json(await agent.probe(action, await request.json().catch(() => null)))
  }
}

export class ManualRoom extends Room {
  deadline(input, now) {
    return fault === 'fast-expiry' ? now + 2000 : super.deadline(input, now)
  }

  async probe(action, wake) {
    if (action === 'redeliver') {
      await this.expire(0)
      await this.expire(0)
      if (wake) this.investigate(wake)
    }
    const jobs = await this.listSchedules()
    return { records: Array.from(this.ctx.storage.kv.list(), ([k]) => k).filter(k => k !== 'cf_agents:schema_versions'), schedules: jobs.length,
      wake: jobs.find(job => job.callback === 'investigate')?.payload ?? null }
  }

  async schedule(...args) {
    if (fault === 'fast-expiry' && args[1] === 'expire') args[0] = 6
    const scheduled = await super.schedule(...args)
    if (fault === 'before-commit' && args[1] === 'investigate') {
      await this.ctx.storage.sync()
      this.ctx.abort('Interrupted after scheduling')
    }
    return scheduled
  }

  async record(...args) {
    if (fault === 'write') {
      // Fail a real SQLite statement at the final write inside the transaction.
      const storage = this.ctx.storage
      const kv = storage.kv
      const put = kv.put.bind(kv)
      kv.put = (key, value) => {
        if (key === 'pending') storage.sql.exec('INSERT INTO missing_test_table VALUES (1)')
        return put(key, value)
      }
    }
    const result = await super.record(...args)
    if (fault === 'after-commit' && result.status === 201) {
      await this.ctx.storage.sync()
      this.ctx.abort('Interrupted after commit')
    }
    return result
  }

  investigate(wake) {
    if (fault === 'retry' && wake.attempt === 1) {
      const storage = this.ctx.storage
      const kv = storage.kv
      const put = kv.put.bind(kv)
      kv.put = (key, value) => {
        if (key.startsWith('check:')) storage.sql.exec('INSERT INTO missing_test_table VALUES (1)')
        return put(key, value)
      }
      try {
        super.investigate(wake)
      } finally {
        kv.put = put
      }
      return
    }
    super.investigate(wake)
    super.investigate(wake)
  }
}
