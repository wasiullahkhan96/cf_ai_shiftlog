# Shiftlog

[Try the live demo](https://cf-ai-shiftlog.wasiullahkhan96.workers.dev) · [Deployment history](https://github.com/wasiullahkhan96/cf_ai_shiftlog/actions/workflows/shiftlog.yml)

A handoff assistant for the engineer taking over an incident. Report observations in chat, answer a follow-up question, then copy a brief with current impact, a suggested verification and links back to the reports behind the impact statement.

[AI coding prompt history](PROMPTS.md) · [Worker](src/index.js) · [Model contract](src/brief.js)

## Try it locally

Use Node.js 22.12+ and npm. From the repository root run

```sh
npm ci
npm run dev
```

Open [localhost:8787](http://localhost:8787). This mode runs the Worker and SQLite-backed Durable Objects locally. The labeled demo uses rules to repeat the latest report and suggest a check. It requires no API key and makes no model calls.

1. Choose **Regional checkout errors** and send the sample.
2. Send “14:18 UTC · Frankfurt errors returned to baseline after rollback. Cause still unknown.”
3. Follow **#2** to inspect the evidence. Reload, then copy the brief. Clear the incident when done.

## Use Workers AI

With a Cloudflare account that has Workers AI access and a registered workers.dev subdomain for remote preview, run

```sh
npx wrangler login
npm run live
```

Open [localhost:8788](http://localhost:8788). The preview has its own local database so the rules demo can run alongside it. The AI binding is remote. Use synthetic data, clear any existing demo incident and send the two reports again. Look for an impact assessment that distinguishes recovery from confirmed cause. Model output varies. Calls consume Cloudflare quota and may incur costs.

Run `npm run check` to dry-build. `npm run deploy` publishes the live configuration to your Cloudflare account. The public demo limits updates to six per minute per IP at each Cloudflare location. This is not a global spending cap. Add authentication before using it for private incidents.

## How a turn works

- A Worker serves static files and routes /api/incident by a random browser-held incident key. Each incident has its own [Durable Object](https://developers.cloudflare.com/durable-objects/).
- The object checks the client's revision and admits one writer during inference. A second writer gets HTTP 409. The client reloads saved state and keeps the unsent draft. Reads can continue during inference.
- [Llama 3.3 70B](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/) receives the last 12 reports with their preceding questions. [JSON mode](https://developers.cloudflare.com/workers-ai/features/json-mode/) constrains the response. The app validates text lengths and source IDs, then saves notes and brief together in one storage write. A model failure leaves the prior state intact.
- The UI renders plain text. A valid citation proves the note exists, not that the model interpreted it correctly. Review the evidence before sharing. The assistant has no access to infrastructure or tools.

## Boundaries

One incident per browser origin, up to 50 reports of 600 characters each. The incident key in local storage acts as a bearer credential. Anyone with it can read or clear the incident. Records persist until cleared. Clearing browser data loses the key without deleting stored records. Use only sanitized examples. Older reports remain visible but may fall outside the model window.

## Checks

```sh
npm test              # model adapter and validation, mocked AI
npm run integration   # requires npm run dev in a second terminal
npm run test:live     # optional, requires npm run live and consumes two model calls
npm run check         # live configuration, no deployment
```

The integration suite races two writes, tests isolation between keys and checks stale deletes, follow-up context, invalid input and readback. Live model quality requires a separate authenticated run.

## Continuous delivery

[GitHub Actions](.github/workflows/shiftlog.yml) is the single publisher. Leave Cloudflare Git auto-builds off. After npm ci, run `bash scripts/ci.sh` to reproduce verification locally. Pull requests run verification without production credentials. Pushes to main and manual runs on main also deploy when enabled. The deploy job serializes releases and checks the current branch tip before publishing.

### One-time activation

1. Push the repository to GitHub with deployment disabled. Confirm the Shiftlog verify job passes. Require that check on pull requests to main where supported.
2. Review the update limit and decide who can access the demo. Use synthetic data only.
3. Create a GitHub environment named `production` restricted to main. Store `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as environment secrets following [Cloudflare's GitHub Actions guide](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/). Scope the token to the intended account. Set the environment variable `APP_URL` to the HTTPS Worker origin without a trailing slash.
4. Set the repository Actions variable `DEPLOY_ENABLED` to `true`. Run Shiftlog manually on main for the first release. Subsequent merges deploy automatically.

After deployment the workflow checks the HTML and reads an empty incident without invoking AI. A failed post-deploy check flags the release but leaves it live. Revert the offending commit on main to redeploy through the same checks. Review storage migrations separately because a code revert cannot restore deleted records. Set DEPLOY_ENABLED to false to pause future releases.

## V2 backend development

See [manual rooms](docs/v03.md) for the isolated local API, session limits and regression tests.

See [recording evidence](docs/v04.md) for retry semantics, scheduled checks and interruption tests.

See [corrections and baselines](docs/v05.md) for evidence inspection and historical lookup.
