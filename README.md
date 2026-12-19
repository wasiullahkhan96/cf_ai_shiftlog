# Shiftlog

**An incident room that keeps investigating after you close the tab, and hands the next engineer an assessment they can check.**

[**▶ Open the live demo**](https://cf-ai-shiftlog.wasiullahkhan96.workers.dev) · [Prompt history](PROMPTS.md) · [Specification](docs/specs/shiftlog-v2.md) · [89 design decisions](docs/design/decision-record.md) · [CI/CD runs](https://github.com/wasiullahkhan96/cf_ai_shiftlog/actions/workflows/shiftlog.yml)

Built for Cloudflare's optional AI assignment on **Workers, Durable Objects (Agents SDK), Workers AI (Llama 3.3 70B) and Workers static assets**. No login, no API keys, no real production data.

![The workspace after returning to a simulated outage: the room kept checking while nobody was connected](docs/images/while-you-were-away.jpg)

<sub>The engineer left during the outage. Six scheduled checks ran with no browser connected, saw the rollback take effect and moved the room to <b>Recovery pending</b>. Only a human can resolve it.</sub>

---

## Contents

1. [The problem](#1-the-problem)
2. [Try it in two minutes](#2-try-it-in-two-minutes)
3. [Assignment checklist](#3-assignment-checklist)
4. [Architecture](#4-architecture)
5. [Keeping the AI honest](#5-keeping-the-ai-honest)
6. [Working while nobody is connected](#6-working-while-nobody-is-connected)
7. [Reliability guarantees and the tests behind them](#7-reliability-guarantees-and-the-tests-behind-them)
8. [How it was built](#8-how-it-was-built)
9. [Planned versus shipped](#9-planned-versus-shipped)
10. [Run it yourself](#10-run-it-yourself)
11. [Repository map](#11-repository-map)

---

## 1. The problem

Picture taking over an incident halfway through a shift. The context is spread across chat threads, dashboards and half-finished notes. In the first minute you need to know four things:

| Question | Where Shiftlog answers it |
|---|---|
| What is broken right now, and is it getting better or worse? | Headline metrics, regional health chart and table |
| Which statements can I trust? | Every assistant claim cites stored evidence, with its age and conflict status |
| What happened while nobody was watching? | *While you were away* summary of the records added since you left |
| What do I check next, and who can call it resolved? | Next action, recovery criteria and an owner-only **Resolve** step |

The 30-second test: can an engineer who has never seen this incident state the current impact, the direction of change, how confident we are in recovery and the next useful action? Every screen was designed against that question ([decision Q2](docs/design/decision-record.md)).

## 2. Try it in two minutes

Open the [live demo](https://cf-ai-shiftlog.wasiullahkhan96.workers.dev) and choose **Start simulation**. A synthetic rollout breaks checkout in Frankfurt while London and Amsterdam stay healthy.

| Time | Do this | What it shows |
|---|---|---|
| 0:00 | **Start simulation** | One Durable Object is created for the room and its six checks are scheduled at once |
| 0:10 | Ask **Was it the rollout?** | Llama 3.3 picks the relevant evidence. The answer cites records and refuses to claim a cause from timing alone |
| 0:20 | Click a citation such as `[4]` | The exact stored observation, its source, time and freshness |
| 0:30 | **Leave room**, close the tab and wait about a minute | Checks continue with no browser connected |
| 1:30 | Reopen the site and the room | *While you were away*: new records, the rollback and the change in Frankfurt since you left |
| 1:40 | **Confirm recovery** → **Resolve incident** | Allowed only with two fresh healthy readings after the rollback |
| 1:50 | **Handover** | A text handover built from stored evidence at a specific revision, ready to copy or download |

> **Timing note.** The last scheduled check runs 90 seconds after the start. Each reading counts as fresh for 45 seconds, so recovery can only be confirmed for about half a minute after the last check. After that the room falls back to *Monitoring*. This is deliberate: stale evidence must not resolve an incident ([interpretation A](docs/design/decision-record.md#review-points-before-the-spec)).

**Create incident** opens a blank manual room for your own synthetic measurements. There you can record observations, correct them, look up historical baselines, change severity, delete the room and ask questions.

<table>
<tr>
<td width="50%"><img src="docs/images/cited-answer.jpg" alt="Assistant answer with citations"><br><sub><b>Cited answer.</b> Labelled “Workers AI” when the model ran and “Room summary” when the deterministic fallback answered.</sub></td>
<td width="50%"><img src="docs/images/confirm-recovery.jpg" alt="Confirm recovery dialog"><br><sub><b>Human-controlled recovery.</b> The two qualifying readings are shown and cited.</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/images/handover.jpg" alt="Revision-bound handover"><br><sub><b>Handover.</b> Bound to a revision and listing every record it relies on.</sub></td>
<td width="50%"><img src="docs/images/landing.jpg" alt="Landing page"><br><sub><b>Entry.</b> One click into a simulation or a blank incident. No account needed.</sub></td>
</tr>
</table>

<details>
<summary>Mobile layout</summary>
<br>
<img src="docs/images/mobile.jpg" alt="Mobile layout" width="320">
</details>

## 3. Assignment checklist

| Requirement | Implementation | Code |
|---|---|---|
| **LLM** | Llama 3.3 70B (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`) on Workers AI, constrained to a JSON schema | [`src/v2/chat.ts`](src/v2/chat.ts) |
| **Workflow / coordination** | One Agents SDK Durable Object per incident serialises writes and owns its scheduler. A singleton Durable Object enforces global rate and inference budgets | [`src/v2/storage.ts`](src/v2/storage.ts) |
| **User input via chat** | Incident assistant for questions, and a separate form for evidence (questions never change the record) | [`console/`](console) |
| **Memory or state** | SQLite-backed Durable Object storage: append-only evidence, corrections, checks, audit, chat history and room revision | [`src/v2/evidence.ts`](src/v2/evidence.ts), [`src/v2/history.ts`](src/v2/history.ts) |
| **Prompt history** | Chronological development requests and decisions | [`PROMPTS.md`](PROMPTS.md) |

## 4. Architecture

```mermaid
flowchart TB
  subgraph Browser
    UI["Console A workspace<br/>static HTML · CSS · JS"]
  end

  subgraph Worker["Cloudflare Worker · src/v2/index.ts"]
    R["Router<br/>Origin check · JSON only · 2 KB bodies<br/>Zod schemas · secret-pattern rejection<br/>room cookie → SHA-256 digest"]
  end

  subgraph Room["ManualRoom · one Agents SDK Durable Object per incident"]
    S[("SQLite storage<br/>snapshot + revision<br/>observations · receipts<br/>checks · audit · chat")]
    SCH["Agent scheduler<br/>6 simulation checks<br/>diagnostic retries<br/>expiry"]
  end

  subgraph Budget["Budget · singleton Durable Object"]
    B[("Rolling windows<br/>rooms 5/h per IP<br/>observations 30/min per IP<br/>questions 6/min per IP<br/>80 model calls/day")]
  end

  AI["Workers AI<br/>Llama 3.3 70B"]
  V1["V1 Incident DO<br/>read and erase only"]

  UI -- "HTTPS · polls every 3.5 s while visible" --> R
  R --> Room
  R -- "/api/incident" --> V1
  Room <--> Budget
  Room -- "1 constrained call per question" --> AI
  SCH -. "wakes the object with no client connected" .-> S
```

**Why these pieces**

- **One Durable Object per incident** ([Q38](docs/design/decision-record.md)). Every write to a room goes through a single thread with transactional SQLite storage. Revisions, idempotency and the "a late AI answer can't overwrite newer evidence" rule are then plain local checks, with no distributed locking.
- **Agents SDK scheduler instead of Workflows** ([Q42](docs/design/decision-record.md)). The schedule lives in the same object and storage as the data it acts on, so a check and the evidence it writes commit together.
- **A separate global Budget object** ([Q45](docs/design/decision-record.md)). Per-room limits can't stop many rooms together from draining the daily Workers AI allowance, so a singleton object reserves capacity across all of them.
- **No React, no D1, no Vectorize, no Workflows.** The frozen architecture required every service to earn its place ([Q86](docs/design/decision-record.md)). Structured SQL lookup was enough for historical evidence, so semantic search stayed out.

### Incident lifecycle

```mermaid
stateDiagram-v2
  [*] --> Investigating: room created
  Investigating --> Monitoring: rollback observed
  Monitoring --> Investigating: errors rise again
  Monitoring --> RecoveryPending: 2 consecutive fresh readings ≤ 0.5 %
  RecoveryPending --> Monitoring: a reading goes stale (45 s)
  RecoveryPending --> Resolved: owner confirms (If-Match revision)
  Investigating --> Resolved: manual room · fresh owner report + rationale
  Resolved --> [*]
  RecoveryPending: Recovery pending
```

From any state, the owner can **delete** the room, or its absolute deadline passes. Access is denied immediately, the data is purged and the room ID is never reused.

Simulations live for 24 hours and manual rooms for 7 days, both with absolute deadlines. Opening a room doesn't extend them.

## 5. Keeping the AI honest

The central design choice: **the model chooses which evidence answers the question. It never writes a fact.**

```mermaid
sequenceDiagram
  autonumber
  actor E as Engineer
  participant R as Room DO
  participant B as Budget DO
  participant L as Llama 3.3

  E->>R: "Was it the rollout?"
  R->>R: reject secrets, check owner cookie
  R->>B: reserve (6/min per IP, 80/day global)
  B-->>R: ok / fallback / limited
  R->>R: pick ≤ 11 candidate rows (newest per series)
  R->>L: rows as data + question<br/>JSON schema · temperature 0 · 96 tokens · 12 s timeout
  L-->>R: {"intent":"cause","picks":[0,4,2]}
  R->>R: Zod-validate intent and indices
  R->>R: revision changed during the call? → discard the plan
  R->>R: render facts from stored rows<br/>value · region · UTC time · stale/conflict flags
  R-->>E: answer + citations [4] [1] [3]
```

| Failure mode | What happens |
|---|---|
| Model invents a number or a region | Impossible. Numbers come from stored rows, and the model returns only indices into the rows it was shown |
| Model returns free text, extra fields or out-of-range indices | Schema validation fails and the deterministic fallback answers |
| Prompt injection inside an observation label | Rows are sent as data columns. The output can only be an intent plus indices, so there is nothing to act on |
| Workers AI is down, times out or the budget is spent | Same answer path without the model, labelled *Room summary*. Evidence, checks and recovery are unaffected |
| New evidence arrives while the model is thinking | The plan is discarded and the answer is rendered from the latest evidence |
| Question about cause | Always states that timing alone can't establish causation |

The rules are covered by unit tests in [`test/v2/chat.test.ts`](test/v2/chat.test.ts) (*never trust free text, invalid indices, invented metrics or mutation commands*; *a midflight correction invalidates the plan*; *a late completion cannot revive erased room data*). Each room gets 12 model calls, and the last two are reserved for handover questions.

## 6. Working while nobody is connected

Starting a simulation arms six scheduled checks, 15 seconds apart, in the room's own Durable Object. Each check wakes the object, samples synthetic telemetry and commits the readings, the check result and the new room state in one transaction.

```mermaid
xychart-beta
  title "Simulated checkout error rate in Frankfurt (%) · recovery threshold 0.5 %"
  x-axis ["start", "15 s", "30 s", "45 s", "60 s", "75 s", "90 s"]
  y-axis "error rate %" 0 --> 9
  line [8, 8.4, 8.1, 1, 0.2, 0.2, 0.2]
  line [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]
```

<sub>Deployment observed just before the start, rollback at 45 s. London and Amsterdam stay at 0.2 %. Healthy readings at 60 s and 75 s make recovery eligible at 75 s.</sub>

- **The investigator can't see the script** ([Q75](docs/design/decision-record.md)). Only the sampler knows future values. Clients and the assistant see only what has been recorded.
- **Duplicate or late wake-ups are harmless.** A check applies only if its step is the next one, it is not early, and the room is still the same and unexpired. A check that misses its window is recorded as *missed* and never back-filled.
- **Proven with no browser and a restart in between:** [`test/v2/simulation.mjs`](test/v2/simulation.mjs) — *six autonomous checks finish across a Worker restart with no clients before human confirmation*. The same journey was run against production for this README, and the screenshot at the top is the result.

Manual rooms use the same machinery. Each accepted observation arms diagnostic follow-ups at 3, 8 and 18 seconds **before** the write commits, so a crash between "saved" and "scheduled" can't leave a report unexamined.

## 7. Reliability guarantees and the tests behind them

| Guarantee | Mechanism | Test |
|---|---|---|
| An acknowledged report is never lost | Observation, idempotency receipt, room revision, projection and pending work commit in **one SQLite transaction** | *commit survives agent loss before the HTTP response* |
| A crash after acknowledgement still gets investigated | Follow-ups are scheduled before the commit. Orphaned wake-ups find no matching batch and do nothing | *restarting immediately after acknowledgement still runs one diagnostic without clients* |
| Retries don't duplicate | Client `Idempotency-Key`. Same key and body → original receipt. Same key, different body → 409 | *ten independent reports converge, including a lost response and a key collision* |
| Storage faults never produce a false "saved" | Faults are injected inside the transaction | *no false acknowledgement or partial transaction on …* |
| Concurrent corrections can't fork history | Only the newest version can be corrected, under the room's write lock | *corrections … serialize competing replacements* |
| Stale or disputed evidence can't confirm recovery | Freshness windows and conflict detection are checked at resolve time | *assessment refuses a disputed reading even if the cached status is eligible* |
| Destructive actions need the current state | `If-Match` revision on resolve and delete → 412 if outdated | *only the current owner revision can erase a room…* |
| Deleted data stays deleted | Tombstone, then purge, then destroy the object. Late model replies and wake-ups can't recreate it | *…durable denial and no resurrection*, *a late completion cannot revive erased room data* |
| Rooms are isolated | Per-room `__Host-` cookie (HttpOnly, Secure, SameSite=Strict). Only its SHA-256 digest is stored. Foreign or expired → 404 | *reject foreign credentials, forged cookies, cross-origin writes and extra fields* |
| The public demo can't be abused cheaply | Rolling per-IP windows and a global daily model budget in one Durable Object. 500 records and 2 MB per room | *only three slots remain after restart and concurrent requests cannot overbook* |

**49 automated tests** run on every pull request (V2: 23 unit and 20 integration tests in the Workers runtime; V1 regression: 6), followed by a production dry build. Merges to `main` deploy automatically and are smoke-tested.

```mermaid
flowchart LR
  PR["Pull request"] --> V["verify<br/>tsc --strict · Vitest · Workers-runtime integration<br/>V1 regression · wrangler dry builds"]
  V -->|merge to main| T{"still the tip<br/>of main?"}
  T -->|yes| D["wrangler deploy<br/>Worker + assets together"]
  D --> S["smoke check<br/>page title · V1 read API"]
  T -->|no| X["stop: the newer commit deploys"]
```

## 8. How it was built

The assignment allows AI-assisted coding. I used AI coding agents throughout and treated the work as a small engineering project: interview, specification, tickets, a design gate, test-first implementation and review before merge. The full record is in [PROMPTS.md](PROMPTS.md).

```mermaid
flowchart LR
  subgraph PLAN["Plan"]
    direction TB
    A["<b>V1 prototype</b><br/>chat → Llama brief<br/>Durable Object + CI/CD, live"] --> B["<b>Self-review</b><br/>6.5 / 10: the AI only<br/>summarised what the user typed"]
    B --> C["<b>Design interview</b><br/>8 rounds · 89 decisions<br/>interpretations A–F"]
    C --> D["<b>Specification</b><br/>51 user stories · 5 test boundaries<br/>issue #1"]
    D --> E["<b>Ticket graph</b><br/>31 issues · 51 dependencies<br/>3 milestones · 2 human gates"]
  end
  subgraph BUILD["Build"]
    direction TB
    F["<b>Prototype</b><br/>3 layouts: Console · Brief · Stream"] --> G(["<b>Visual gate</b><br/>Console A approved"])
    G --> H["<b>Test-first backend</b><br/>rooms #34 · evidence #35<br/>corrections #36"]
    H --> I(["<b>Scope cut</b><br/>ship the reviewer journey"])
    I --> J["<b>Reviewer demo #37</b><br/>retention · simulation<br/>cited chat · Console A"]
    J --> K["<b>Live</b>, checked in production"]
  end
  PLAN --> BUILD
```

| Phase | Output | Evidence |
|---|---|---|
| V1 | Chat-based handoff brief on Workers AI and a Durable Object, deployed by GitHub Actions | git history before V2 |
| Design interview | 89 decisions on product, lifecycle, evidence, security, architecture, UI, testing and a final challenge round | [decision record](docs/design/decision-record.md) |
| Specification | Problem, solution, 51 user stories, implementation and testing decisions, out of scope | [spec](docs/specs/shiftlog-v2.md) · [issue #1](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/1) |
| Tickets | 31 vertical slices, each independently demonstrable, with acceptance criteria | [ticket plan](docs/design/ticket-plan.md) · [published graph](docs/design/ticket-graph.md) |
| Design gate | Three interactive prototypes. Console A approved for desktop, mobile, empty and failure states | [#3](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/3), [#4](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/4) |
| Implementation | Each ticket started with failing tests, then the code, then CI and review | [#34](https://github.com/wasiullahkhan96/cf_ai_shiftlog/pull/34), [#35](https://github.com/wasiullahkhan96/cf_ai_shiftlog/pull/35), [#36](https://github.com/wasiullahkhan96/cf_ai_shiftlog/pull/36), [#37](https://github.com/wasiullahkhan96/cf_ai_shiftlog/pull/37) |

### The ticket graph today

<sub>🟩 merged and verified against its ticket · 🟧 shipped in reduced form in #37 · ⬜ roadmap</sub>

```mermaid
flowchart TB
  subgraph G0["Design gate"]
    direction TB
    V01["V01 · #3<br/>Prototype 3 layouts"]
    V02["V02 · #4<br/>Approve Console A"]
  end
  subgraph G1["Milestone 1 · Investigation core"]
    direction TB
    V03["V03 · #5<br/>Isolated rooms"]
    V04["V04 · #6<br/>Durable evidence"]
    V05["V05 · #7<br/>Corrections + baselines"]
    V06["V06 · #8<br/>Expiry + deletion"]
    V07["V07 · #9<br/>Investigate with no clients"]
    V08["V08 · #10<br/>Recovery criteria"]
    V09["V09 · #11<br/>Scenario disturbances"]
    V10["V10 · #12<br/>Manual follow-ups"]
    V11["V11 · #13<br/>Global AI budget"]
    V12["V12 · #14<br/>Cited answers"]
    V13["V13 · #15<br/>AI outage + races"]
  end
  subgraph G2["Milestone 2 · Collaborative experience"]
    direction TB
    V14["V14 · #16<br/>Workspace + observations"]
    V15["V15 · #17<br/>Manual room lifecycle"]
    V16["V16 · #18<br/>Explore the outage"]
    V17["V17 · #19<br/>Inspect + correct answers"]
    V18["V18 · #20<br/>Confirm recovery"]
    V19["V19 · #21<br/>Invitations"]
    V20["V20 · #22<br/>Live multi-browser sync"]
    V21["V21 · #23<br/>While you were away"]
    V22["V22 · #24<br/>Handover export"]
    V23["V23 · #25<br/>Ownership transfer"]
    V24["V24 · #26<br/>Reviewer guide"]
  end
  subgraph G3["Milestone 3 · Verification and release"]
    direction TB
    V25["V25 · #27<br/>AI evaluation set"]
    V26["V26 · #28<br/>Observability"]
    V27["V27 · #29<br/>Preview + V1 rollback"]
    V28["V28 · #30<br/>Security + fault matrix"]
    V29["V29 · #31<br/>Timed reviewer journeys"]
    V30["V30 · #32<br/>Release gate"]
    V31["V31 · #33<br/>Production release"]
  end
  V01 --> V02
  V03 --> V04
  V04 --> V05
  V04 --> V06
  V04 --> V07
  V05 --> V08
  V07 --> V09
  V08 --> V09
  V04 --> V10
  V03 --> V11
  V05 --> V12
  V11 --> V12
  V12 --> V13
  V02 --> V14
  V04 --> V14
  V06 --> V15
  V10 --> V15
  V14 --> V15
  V07 --> V16
  V14 --> V16
  V13 --> V17
  V14 --> V17
  V08 --> V18
  V14 --> V18
  V14 --> V19
  V19 --> V20
  V20 --> V21
  V16 --> V21
  V13 --> V22
  V18 --> V22
  V19 --> V22
  V20 --> V23
  V22 --> V23
  V09 --> V24
  V17 --> V24
  V21 --> V24
  V22 --> V24
  V13 --> V25
  V13 --> V26
  V03 --> V27
  V15 --> V28
  V23 --> V28
  V24 --> V28
  V26 --> V28
  V23 --> V29
  V24 --> V29
  V27 --> V29
  V25 --> V30
  V28 --> V30
  V29 --> V30
  V30 --> V31
  classDef done fill:#14532d,stroke:#22c55e,color:#ecfdf5
  classDef reduced fill:#78350f,stroke:#f59e0b,color:#fffbeb
  classDef roadmap fill:#1f2937,stroke:#6b7280,color:#d1d5db,stroke-dasharray:4 3
  class V01,V02,V03,V04,V05,V06 done
  class V07,V08,V11,V12,V13,V14,V15,V16,V17,V18,V21,V22,V24,V27 reduced
  class V09,V10,V19,V20,V23,V25,V26,V28,V29,V30,V31 roadmap
```

<details>
<summary>Ticket status as a list</summary>

| Status | Tickets |
|---|---|
| 🟩 Merged and verified | [V01 #3](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/3) Prototype the complete reviewer journey · [V02 #4](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/4) Approve the visual prototype · [V03 #5](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/5) Create and resume an isolated manual room · [V04 #6](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/6) Record evidence once and recover interrupted work · [V05 #7](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/7) Correct a report and retrieve the original baseline · [V06 #8](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/8) Expire or delete a room safely |
| 🟧 Shipped in reduced form (#37) | [V07 #9](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/9) Investigate a simulated outage with all clients disconnected · [V08 #10](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/10) Track recovery and reopen without reusing stale work · [V11 #13](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/13) Bound inference across competing rooms · [V12 #14](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/14) Ask an evidence-backed question under a strict tool budget · [V13 #15](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/15) Keep assessments useful during failure and rapid updates · [V14 #16](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/16) Open the approved workspace and submit an observation · [V15 #17](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/17) Operate a manual room through expiry · [V16 #18](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/18) Launch and explore the regional outage · [V17 #19](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/19) Inspect, correct and challenge cited answers · [V18 #20](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/20) Confirm recovery and reopen from the workspace · [V21 #23](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/23) Review changes since leaving the room · [V22 #24](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/24) Export a revision-bound handover · [V24 #26](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/26) Guide the reviewer through a changeable simulation · [V27 #29](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/29) Exercise a trusted preview and restore V1 |
| ⬜ Roadmap | [V09 #11](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/11) Prove the simulator reacts to disturbances · [V10 #12](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/12) Follow up on manual reports without inventing telemetry · [V19 #21](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/21) Invite a viewer or collaborator and revoke access · [V20 #22](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/22) Synchronize two authorized browsers and recover gaps · [V23 #25](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/25) Transfer ownership with explicit acceptance · [V25 #27](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/27) Evaluate grounded answers and prohibited actions · [V26 #28](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/28) Trace a failed investigation without leaking room data · [V28 #30](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/30) Verify security and resilience across the integrated product · [V29 #31](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/31) Time the two reviewer journeys in preview · [V30 #32](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/32) Prepare the release evidence and candidate decision · [V31 #33](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/33) Release the approved revision and verify production |

</details>

**The scope cut.** After the backend milestone, 25 tickets were left, many of them collaboration and release ceremony. For an optional assignment I chose to ship the one journey that shows the core engineering (durable state, autonomy without clients, grounded AI, human-controlled recovery) and to leave the rest documented as a roadmap rather than half-built. The design work isn't wasted: every remaining ticket has acceptance criteria and dependencies ready to pick up.

## 9. Planned versus shipped

| Decided in the design interview | Shipped | Why |
|---|---|---|
| React + Vite frontend (Q44) | Plain HTML, CSS and JavaScript served as Workers static assets | One screen, no build step, smaller attack surface |
| WebSocket state sync (Q41) | HTTP polling every 3.5 s while the tab is visible | Rooms have a single owner, so push only matters for multi-user collaboration, which was cut |
| Bounded tool-calling loop (Q16) | One schema-constrained call that selects evidence | Cheaper, deterministic to test, and the model can't take actions |
| Owner, collaborator and viewer roles, invitations, ownership transfer (Q28–Q30) | Single browser-bound owner per room | Largest remaining scope. Roadmap: #21, #22, #25 |
| Server-side per-participant return summary (Q55) | Browser-side summary from the last revision this browser acknowledged | Same experience for a single owner |
| Playwright journeys, 25–40 case AI evaluation set, isolated preview (Q62–Q71) | Workers-runtime integration tests, unit tests of model-output handling, manual production walk-through | Roadmap: #27, #29, #31 |
| Scenario disturbance controls (Q12) | One fixed outage scenario | Roadmap: #11 |

**Known limits.** Access is tied to the browser: clearing cookies loses the room by design, because there are no accounts. Use synthetic data only. The secret detector is pattern-based and incomplete. The rate limits protect the demo's budget; they aren't a substitute for authentication.

## 10. Run it yourself

Requires Node.js 22 and npm.

```sh
npm ci
npm run dev:v2            # V2 Worker + console on http://localhost:8793, no model calls
bash scripts/ci.sh        # everything CI runs: types, unit, Workers-runtime integration, V1 regression, dry builds
```

With a Cloudflare account and Workers AI access:

```sh
npx wrangler login
npm run preview:v2        # production config, remote Workers AI binding, local storage, port 8794
APP_URL=http://localhost:8794 node test/reviewer.mjs   # end-to-end smoke test with one real model call
```

<details>
<summary>API reference</summary>

All writes need a same-origin `Origin` header and a JSON body of at most 2 KB. Room access uses the per-room cookie set at creation.

| Method and path | Purpose |
|---|---|
| `POST /api/v2/rooms` | Create a room: `{ title, service, severity, mode: "simulation" \| "manual" }` |
| `GET /api/v2/rooms/{id}` | Room snapshot with status and revision |
| `DELETE /api/v2/rooms/{id}` | Erase the room (`If-Match: "<revision>"`) |
| `PATCH /api/v2/rooms/{id}/severity` | Change severity |
| `GET /api/v2/rooms/{id}/observations` | Evidence, checks and pending work |
| `POST /api/v2/rooms/{id}/observations` | Record or correct evidence (`Idempotency-Key: <uuid>`) |
| `GET /api/v2/rooms/{id}/observations/{oid}` | One observation with freshness, conflicts and links |
| `POST /api/v2/rooms/{id}/baselines/query` | Which baseline applied at a given time |
| `GET \| POST /api/v2/rooms/{id}/chat` | Read or ask the assistant |
| `POST /api/v2/rooms/{id}/resolve` | Confirm recovery (`If-Match`, optional `reason`) |

Details: [rooms](docs/v03.md) · [evidence and retries](docs/v04.md) · [corrections and baselines](docs/v05.md)
</details>

**Deployment.** [GitHub Actions](.github/workflows/shiftlog.yml) is the only publisher. Pull requests run verification without credentials. Merges to `main` deploy if they are still the tip of `main`, then smoke-test the live site. `rollback.jsonc` redeploys the V1 page while keeping both storage generations (`npm run check:rollback` dry-builds it).

## 11. Repository map

```
src/v2/index.ts        HTTP router, validation, cookies, CSRF and method checks
src/v2/storage.ts      ManualRoom agent (one per incident) and the global Budget object
src/v2/evidence.ts     evidence schema, freshness, storage accounting
src/v2/history.ts      corrections, conflicts, staleness and baseline lookup
src/v2/simulation.ts   scheduled synthetic outage and recovery rules
src/v2/chat.ts         Llama 3.3 evidence selection, validation and deterministic answers
console/               Console A workspace (static assets)
test/v2/               unit tests and Workers-runtime integration tests
docs/specs/            V2 specification
docs/design/           decision record, ticket plan and published dependency graph
src/index.js, public/  V1 prototype, kept for regression tests and rollback
PROMPTS.md             AI-assisted development history
```
