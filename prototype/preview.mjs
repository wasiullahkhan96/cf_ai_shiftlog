// Local V01 review server. Only the self-contained demo is served.
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
const demo = new URL('./index.html', import.meta.url)
createServer((req, res) => {
  if (!['localhost:4193','127.0.0.1:4193'].includes(req.headers.host) || req.url.split('?')[0] !== '/' || req.method !== 'GET') {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
  })
  res.end(readFileSync(demo))
}).listen(4193, '127.0.0.1', () => console.log('V01 review at http://127.0.0.1:4193/'))
