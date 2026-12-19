import { readFileSync } from 'node:fs'
import { Miniflare } from 'miniflare'

export function runtime(path, legacy = false, fault) {
  const name = 'shiftlog-test'
  const config = JSON.parse(readFileSync(legacy ? 'demo.jsonc' : 'v2.jsonc', 'utf8'))
  const contents = readFileSync('.wrangler/' + (legacy ? 'v01' : 'v03') + '-build/index.js', 'utf8')
  const modules = { 'index.js': { type: 'esm', contents } }
  if (fault) {
    // Only the in-memory local test Worker imports this substitute class.
    modules['faults.js'] = {
      type: 'esm',
      contents: 'const fault = ' + JSON.stringify(fault) + ';\n' +
        readFileSync(new URL('./faults.js', import.meta.url), 'utf8')
    }
  }
  const env = { DEMO: { type: 'text', value: 'true' } }
  const exports = {}
  for (const binding of config.durable_objects.bindings) {
    env[binding.name] = { type: 'durable-object', worker: name, exportName: binding.class_name }
    exports[binding.class_name] = { type: 'durable-object', storage: 'sqlite' }
  }
  return new Miniflare({
    cf: false, resourcePersistencePath: path, enableDevRegistry: false,
    workers: [{
      config: {
        name, env, exports, compatibilityDate: config.compatibility_date,
        compatibilityFlags: config.compatibility_flags ?? [],
        manifest: { mainModule: fault ? 'faults.js' : 'index.js', modules }
      },
      dev: { rootPath: process.cwd(), stripCfConnectingIp: false }
    }]
  })
}
