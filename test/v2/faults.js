// Miniflare-only module. The harness supplies a constant fault for this isolate.
import { ManualRoom as Room } from './index.js'
export { default, Incident, Budget } from './index.js'

export class ManualRoom extends Room {
  async schedule(...args) {
    const scheduled = await super.schedule(...args)
    if (fault === 'before-commit') {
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
