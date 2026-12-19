#!/usr/bin/env bash
set -euo pipefail

node --check public/app.js
npm test
npm run check
npm run test:v2

export TEST_PORT=8799
node_modules/.bin/wrangler dev --config demo.jsonc --port "$TEST_PORT" \
  --inspector-port 9242 --persist-to .wrangler/ci &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT

for attempt in {1..45}; do
  kill -0 "$server"
  if curl -fs --max-time 2 "http://localhost:$TEST_PORT/" | grep -q '<title>Shiftlog'; then
    npm run integration
    exit 0
  fi
  sleep 1
done
echo "Shiftlog did not start" >&2
exit 1
