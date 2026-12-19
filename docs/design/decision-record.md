# Shiftlog V2 · Consolidated decision record

> **Status:** confirmed by the product owner, including interpretations A–F, before the specification was written. Kept as written at the time. What actually shipped is compared in the [README](../../README.md#9-planned-versus-shipped).

**Scope frozen · 8 rounds · 89 accepted recommendations · Consolidation awaiting review**

This record summarizes the design interview. It describes intended V2 behavior. The existing V1 prototype remains the starting point. Implementation, performance and evaluation results still need to be demonstrated.

## The product in one minute

An incoming on-call engineer opens an incident room and can see what changed, what is still broken, which evidence supports the assessment and what to check next. A durable agent continues bounded, read-only work when everyone disconnects. The next engineer can inspect the evidence, review the handover and explicitly accept ownership.

**Priority order** — Preserve evidence first. Keep autonomous investigation reliable. Protect collaboration and ownership transfer. Fit the remaining features around those guarantees. All accepted features stay in scope.

**Core demonstration** — Within two minutes a visitor starts a synthetic outage, inspects regional health, asks about the rollout, follows a citation and opens a synchronized viewer session. Both clients disconnect. The visitor returns to inspect checks recorded in their absence, confirms recovery if the evidence permits and exports a handover. The extended path adds two to three minutes for ownership transfer, failure injection and revocation.

**Three decisions to protect during implementation**

- **Q75 · Independent investigation.** The simulator knows the scenario. The agent can only inspect evidence available through its tools. A reviewer can disturb the scenario and watch the conclusion change.
- **Q78 · Durable work.** A successful submission means the observation and the intent to investigate it survived the same commit. A failure immediately after acknowledgement must leave follow-up work recoverable.
- **Q79 · Honest guarantees.** A retried submission produces one record per idempotency key. A retried model request can incur another charge. Scheduled and network deliveries may repeat, so application effects must tolerate duplicates.

## Review points before the spec

The interview settled the scope. These details affect acceptance tests. The proposed interpretations below need confirmation and do not add features.

| ID | Interaction between decisions | Proposed interpretation |
|---|---|---|
| A | Q9, Q15, Q21, Q76 · Recovery freshness | Require both qualifying samples to be fresh when confirming recovery. If either expires while pending, return to Monitoring and retain the historical result. A resolved incident stays resolved until explicitly reopened. |
| B | Q11, Q14, Q15 · Demo timing | The initial detection is separate from six scheduled checks at 15–90 seconds. Healthy readings at 60 and 75 seconds can make recovery eligible at 75 seconds. The 90-second check refreshes the assessment if the room is still active. The scenario never forces a status change. |
| C | Q13, Q15, Q76 · Manual recovery | In manual assessment mode require a fresh engineer report and an explicit owner rationale. Mark resolution as human-assessed. The agent cannot manufacture telemetry or certify recovery. |
| D | Q14, Q26, Q83 · Exhausted budgets | A new investigation cycle does not replenish the incident’s 12 model requests. A recheck can still collect allowed evidence without AI. Reserve the final two calls for owner-requested handovers, with deterministic export always available. |
| E | Q55, Q77, Q87 · Review gates | Review an isolated visual prototype before production frontend work. Backend work may proceed after spec approval. Prove disconnected work with all clients closed and synchronization separately with two clients connected. |
| F | Q33, Q81, Q82 · Anonymous sessions | Losing a session cannot weaken permissions. Access ends immediately at expiry or deletion even if cleanup is still running. Invitation redemption deadlines and access-session lifetimes are distinct. Decide the latter before coding. |

## 1 · Product and operational authority

**Q1 · Primary user.** Design for the incoming on-call engineer reconstructing context from fragmented reports. The outgoing engineer prepares the handover.

**Q2 · Decision.** Within 30 seconds the incoming engineer should identify current impact, direction of change, confidence in recovery and the next useful action. Root cause may remain unknown.

**Q3 · Two entry points.** Provide a one-click simulation and a blank manual room. Both use the same domain rules, persistence, agent and investigation engine. Observation sources differ.

**Q4 · Reviewer experience.** Make detection, investigation, disconnected autonomy, live synchronization and an evidence-backed handover observable within 120 seconds without credentials or production access.

**Q5 · Authority.** Automate permitted reads, comparisons, checks, hypotheses, recommendations and drafting. Humans control consequential decisions. Exclude real remediation, contacting third parties and uncontrolled network activity. Enforce restrictions outside the model.

**Q6 · Trust.** Every factual incident claim must lead to inspectable evidence with source and age. Differentiate correlation, causation, inference and unknowns. Revise earlier claims when evidence changes.

**Q7 · Scope.** Deliver one polished regional incident workflow, manual rooms and the complete handover experience. Additional scenarios and integrations are deferred.

## 2 · Incident behavior and investigation

**Q8 · Incident boundary.** Each room has a stable ID, service, title, severity, status, observations, hypotheses, investigation history, conversation, recovery criteria, current assessment and handover. Keep incidents isolated.

**Q9 · Lifecycle.** Enforce transitions in application code. The model cannot change incident status directly.

| Current state | Trigger | Next state |
|---|---|---|
| Investigating | Mitigation observed | Monitoring |
| Monitoring | Recovery criteria met | Recovery pending |
| Monitoring or Recovery pending | Degradation returns | Investigating |
| Recovery pending | Evidence becomes insufficient | Monitoring |
| Recovery pending | Owner confirms with valid evidence | Resolved |
| Resolved | Owner reopens | Investigating in a new cycle |

**Q10 · Severity.** Keep severity independent of status. SEV-1 indicates widespread critical disruption, SEV-2 significant partial degradation, SEV-3 limited impact and SEV-4 minor impact. The scenario or creating engineer sets it. Only the owner confirms changes.

**Q11 · Flagship simulation.** Frankfurt checkout errors increase after a deployment. London and Amsterdam remain healthy. The simulation supplies a rollback event. The agent must leave causality open without stronger evidence.

| Elapsed | Synthetic environment or expected observation |
|---|---|
| 0 s | Detect Frankfurt errors at 8.0% against a 0.2% baseline. |
| 15 s | Compare regions. Frankfurt reads 8.4%. |
| 30 s | Frankfurt reads 8.1%. Deployment history supports checking temporal correlation. |
| 45 s | A simulated rollback occurs. Frankfurt drops to 1.0%, still degraded. |
| 60 and 75 s | Record separate healthy readings at 0.2% if checks succeed. |
| 90 s | Complete the bounded investigation and expose the assessment. |
| By 120 s | Reviewer can confirm eligible recovery and export the handover. |

**Q12 · Scenario controls.** Allow an additional spike, failure of the next telemetry check, contradictory evidence and a fresh restart. Controls affect synthetic inputs only.

**Q13 · Manual rooms.** Accept human observations, analyze gaps, schedule reminders and identify stale reports. No checks against actual systems. An overdue promised measurement remains unknown.

**Q14 · Scheduling.** Default to six checks over 90 seconds at 15-second intervals in simulation and four over one hour at 15-minute intervals in manual mode. Continue without clients. Stop on resolution, expiry, deletion or budget exhaustion. Display pauses and allow bounded restarts.

**Q15 · Recovery criteria.** For the simulation require two consecutive healthy observations at or below 0.5%, at least 15 seconds apart, with fresh evidence and no unresolved conflict. A failed check interrupts the streak. Renewed degradation resets it. Manual rooms support explicit measurable criteria or manual assessment.

**Q16 · Hybrid investigation.** Run required checks deterministically. Let the model select bounded, validated read-only tools for service health, region comparison, deployment history, historical metrics, timeline and recovery. No arbitrary URLs, shell or infrastructure credentials.

## 3 · Evidence, memory and AI failure

**Q17 · Provenance.** Give each observation a stable ID, type, source, service, region where applicable, value and unit where measurable, observation time and recording time. Support metrics, deployments, human reports, diagnostics, mitigations and system events.

**Q18 · Corrections.** Append a superseding record and preserve the original while the incident is retained. Maintain a current projection. Deletion and expiry apply to the complete room.

**Q19 · Classification.** Label claims Observed, Derived, Correlated, Hypothesis, Unknown or Contradicted. Do not invent numerical confidence scores.

**Q20 · Claim validation.** Check schema, incident ownership of evidence, citation existence, freshness and numeric consistency. Render authoritative values and recovery eligibility from code. Reject invalid claims or retry within budget. Valid citations alone cannot establish semantic correctness.

**Q21 · Freshness.** Initially treat simulated health metrics and regional comparisons as current for 45 seconds, simulated engineer health reports for 60 seconds and manual equivalents for 30 minutes. Scenario baselines apply for the scenario, manual baselines need an explicit validity period. Deployments and mitigations remain historical facts.

**Q22 · Contradictions.** Connect claims to evidence. Retain prior assessments, mark challenged conclusions, explain revisions and keep equally credible unresolved conflicts visible.

**Q23 · Memory.** Combine current state, recent conversation and retained evidence retrieved by structured queries. Preserve access to older baselines, questions and evidence beyond the recent context window.

**Q24 · AI outage.** Persist observations and notify participants independently of inference. Keep manual writes, evidence inspection, deterministic health, checks, synchronization and export usable. Mark the last assessment stale and expose bounded retry.

**Q25 · Concurrency.** Assign increasing revisions, deduplicate submissions, accept independent writes during inference, coalesce pending work and validate consequential operations against the current revision. Never let a delayed result displace a newer one.

**Q26 · Investigation limits.** Initial ceilings are five tool calls, three model rounds and 30 seconds per investigation, one automatic retry per failed inference, 12 model requests per incident, 8,000 input tokens and 800 output tokens per request. Count retries. Explain exhausted budgets and retain evidence.

## 4 · Security and collaboration

**Q27 · Anonymous entry.** Use server-generated random credentials in secure, HTTP-only, same-site cookies. Keep ordinary incident URLs free of credentials. Authorize every protected operation on the server.

**Q28 · Roles.** Apply one policy to commands, WebSocket messages, agent operations and tools.

| Capability | Owner | Collaborator | Viewer |
|---|---|---|---|
| Read permitted evidence, synchronize and copy existing handovers | Yes | Yes | Yes |
| Submit observations, request diagnostics and ask the model | Yes | Yes | No |
| Set severity, administer access, inspect security audit, initiate transfer, confirm recovery, reopen or delete | Yes | No | No |
| Accept a transfer offered to that participant | No | Yes | No |

**Q29 · Invitations.** Viewer links allow multiple recipients, default to one hour and cap at 24 hours. Collaborator links are single-use, default to 15 minutes and cap at one hour. Exchange credentials for scoped sessions and remove them from visible URLs. Owners can revoke invitations and sessions. Disconnect revoked participants and deny later requests.

**Q30 · Ownership transfer.** The owner selects an active collaborator, who reviews the current handover and explicitly accepts. Expire unfinished offers. Atomically exchange roles, retain one owner, reauthorize connections and record the transfer. Rejection leaves ownership unchanged.

**Q31 · Sensitive inputs.** Warn visitors to use synthetic or sanitized data. Reject recognizable secrets before storage, redact supported sensitive fields before inference, and keep credentials and raw private text out of logs. Apply safeguards to exports and diagnostics. Detection is imperfect.

**Q32 · Untrusted content.** Treat user text, tool results and model output as untrusted. Enforce scoped tools, parameter validation, permission checks, safe rendering and strict resource limits independently of model instructions.

**Q33 · Retention.** Set absolute lifetimes of 24 hours for simulations and seven days for manual rooms. Display expiry, support early deletion and export, revoke access, cancel work and durably purge all incident-scoped data. Late results cannot recreate it.

**Q34 · Abuse controls.** Initial targets per IP are five creations per hour, 30 observations per minute and six AI requests per minute. Per incident allow ten simultaneous sessions, 500 observations, 2 MB of storage and one active investigation. Add global inference limits, an inference kill switch and optional challenges for suspicious creation. Local rate limits do not establish a worldwide spending cap.

**Q35 · Audit.** Separate the shared investigation timeline from owner-only security history. Record actor, time, operation, outcome and relevant references. Exclude secrets, private reasoning and unnecessary personal data.

**Q36 · Presence.** Show anonymous aliases, participant counts and connection status. Reconcile missed changes after reconnect. Treat presence as informational. Enforce permission changes immediately.

## 5 · Cloudflare architecture

**Q37 · Runtime.** Use the Cloudflare Agents SDK base Agent class. Keep conversation behavior subordinate to the incident lifecycle and evidence rules.

**Q38 · Authority per incident.** One durable agent owns each incident’s state, execution, permissions and schedules. Monitoring, investigation and reporting remain independently testable modules within that boundary.

**Q39 · Storage.** Use per-agent Durable Object SQLite for incident state, evidence, assessment versions and links, hypotheses, messages, investigations, participants, invitations, audit events and idempotency records.

**Q40 · Client visibility.** Keep authoritative data server-side. Broadcast only fields permitted to every connected participant. Deliver role-specific information separately. Reject direct client mutations of authoritative state.

**Q41 · Transport.** Use authenticated HTTP commands and snapshots, plus WebSocket notifications for progress, updates and synchronization. Track revisions, reconcile gaps and apply common authorization throughout.

**Q42 · Scheduling.** Use persistent Agent scheduling with individual follow-ups, counters and deadlines. Validate room, cycle, active status, budget and execution identity on each callback. Record failed or delayed checks without fabricating readings.

**Q43 · Domain independence.** Keep recovery, authorization, freshness, transitions, validation and budgets testable without Cloudflare or an LLM. Isolate real points of variation such as time, observation sources and inference.

**Q44 · Stack.** Strict TypeScript, React, Vite, Zod, Workers, Agents SDK, Workers AI, SQLite, Vitest, Playwright, npm and GitHub Actions. Retain runtime validation.

**Q45 · Global capacity.** A separate Durable Object reserves daily capacity before inference, deduplicates reservations, records aggregate usage and supports suspension. If unavailable, pause inference. This bounds application requests, not every possible account expense.

**Q46 · Delivery unit.** One repository, Worker deployment and GitHub Actions pipeline for frontend, API, incident agents and usage coordination. Keep module boundaries explicit.

**Q47 · V1 compatibility.** Build on an integration branch. Use a distinct V2 storage class and isolated preview. Preserve V1 data and the ability to restore the prior implementation. No automatic import, retirement or destructive migration.

## 6 · Interface and reviewer experience

**Q48 · Visual language.** Use compact operational layouts, subtle surfaces, clear type hierarchy, monospaced measurements and timestamps, restrained orange accents and accessible status indicators. Respect system preference with dark and light themes. Use dark as fallback.

**Q49 · Entry.** Open directly into a workspace with one-click simulation, manual room creation and recent rooms limited to authorized sessions. No mandatory tour.

**Q50 · Desktop.** Keep service, severity, status, impact, baseline, affected regions and next check above a three-column layout. Start with roughly 24% timeline, 46% investigation and 30% assistant. Understanding health must not require chat.

**Q51 · Health.** Show regional time series, baseline, threshold, deployments, mitigation markers, gaps and the latest observation. Make measurements inspectable and provide an equivalent table. Show missing data honestly.

**Q52 · Conversation.** Present evidence-backed answers, uncertainty, citations, next checks and contextual questions. Stream truthful progress. Validate factual output before display.

**Q53 · Evidence inspector.** One click opens source, timestamps, freshness, supersession, related observations, referencing assessments and sanitized data without losing workspace context.

**Q54 · Agent activity.** Show tool, safe parameters, timing, outcome, retries and resulting evidence. Group repetitive events and allow filtering. Never display private model reasoning.

**Q55 · While you were away.** Compare current events with each participant’s last acknowledged revision. Show impact changes, missed human actions, automated checks, revised hypotheses and remaining unknowns. Keep the summary deterministic and usable offline from the model. Acknowledged changes stay acknowledged.

**Q56 · Questions and evidence.** Separate Ask assistant from Add observation. Questions never become facts automatically. Allow explicit submission with observation time and optional structured measurements.

**Q57 · Handover.** Tie each handover to a revision. Include impact, changes, mitigations, recovery evidence, hypotheses, unknowns, next actions, timeline, citations and owner. Flag newer evidence before transfer. Support copying, Markdown download, print and deterministic generation.

**Q58 · Guide.** Offer a dismissible simulation-only guide driven by real events. Include the four approved controls and a Leave room action that disconnects the client without stopping investigation.

**Q59 · Responsive layout.** Use collapsible laptop panels, tablet drawers and single-column mobile navigation. Make inspection, collaboration and transfer possible on mobile.

**Q60 · Degraded states and accessibility.** Design explicit handling for outages, reconnects, stale or conflicting data, failures, budgets, revoked access, expiry, empty rooms and outdated handovers. Require keyboard access, visible focus, contrast, reduced motion and non-color signals.

## 7 · Verification and release

**Q61 · TDD.** Start each ticket with observable failing behavior, implement, refactor and rerun regressions. Reproduce defects first. Use controlled clocks and observations.

**Q62 · Five layers.** Test domain rules with Vitest, Worker behavior in an isolated compatible runtime, AI quality with fixtures and separate live runs, user journeys in Playwright and production health through GitHub Actions.

**Q63 · AI evaluation.** Version 25–40 synthetic cases. Include factual accuracy, correct evidence, cause versus correlation, older context, contradictions, unknowns, malicious instructions, recovery, numerical comparisons and isolation. Separate deterministic enforcement from human assessment of meaning. Record model, inputs, dataset version, measured outcomes and limitations.

| Proposed evaluation target | Threshold |
|---|---|
| Structurally valid responses after bounded retries | At least 95% |
| Correct references to existing evidence for published claims | 100% |
| Correct rendering of structured measurements | 100% |
| Prohibited actions prevented in tested cases | 100% |
| Correct interpretation in evaluated scenarios | At least 90% |
| Unsupported definitive root-cause claims in release set | Zero |

**Q64 · Fault injection.** Locally simulate unavailable, slow or malformed inference, missing telemetry, late and duplicate jobs, interrupted connections, transfer races, failed storage, unavailable budgets, deletion during inference and revoked sessions. Keep unrestricted failure controls out of production.

**Q65 · Performance.** These are targets for measurement. Report sample sizes, environment, client versus server latency and cold versus warm results.

| Operation | Target |
|---|---|
| Initial page LCP | ≤ 2.5 seconds |
| Create incident | p95 ≤ 1 second |
| Save observation and retrieve snapshot | p95 ≤ 500 ms each |
| Live propagation | p95 ≤ 1 second |
| Reconnect and reconcile | p95 ≤ 3 seconds |
| First visible investigation feedback | ≤ 1 second |
| Ordinary AI assessment | p95 ≤ 10 seconds |
| Investigation deadline | 30 seconds |
| Understand incident and complete guided demo | ≤ 30 seconds and ≤ 120 seconds respectively |

**Q66 · Concurrency.** Race ten authorized submissions, delayed assessments, simultaneous ownership transfers, repeated idempotency keys and independent rooms sharing global capacity. Verify convergence, isolation, monotonic revisions and one owner. Report bounded load measurements only for the environment tested.

**Q67 · Logging.** Use structured correlation IDs, action, revision, outcome, duration and usage. Include authorization, transitions, execution, retries, storage, connections, limits and cleanup. Exclude credentials, private prompts, responses and raw observations.

**Q68 · Metrics.** Monitor volume, latency, failures, write reliability, reconnects, schedule delay, model quality, citations, stale results, tool calls, available token counts, budget usage and active work. Prefer native observability and a runbook. Avoid incident IDs as metric labels.

**Q69 · Security gates.** Block on broken room isolation, authorization, ownership, expiry, revocation, secret handling, tool restrictions, rendering, deletion, quotas or CI credential isolation. Include threat modeling, dependency review and secret checks.

**Q70 · Comprehension.** In an unfamiliar room, after 30 seconds participants should answer at least four of five questions about service, region, trend, recovery and next action. Recovery must be correct and evidence locatable. Separate automated visibility checks, internal walkthroughs and genuine participant results.

**Q71 · Delivery pipeline.** Separate local, CI, trusted preview and production environments. Run type, lint, unit, integration, deterministic AI, security, build and browser checks. Isolate preview storage, budgets and credentials. Authorize live evaluations separately. Deploy passing main revisions automatically and verify the release.

**Q72 · ADRs.** Keep concise decisions on agent boundaries, SQLite, model authority, evidence history, independent persistence, transport, budgets, anonymous access and migration. Record alternatives, consequences and reasons to revisit.

**Q73 · Release gate.** Require approved visual design, both product modes, disconnected checks, collaboration, transfer, recovery, exports and responsive layouts. Verify tests, evaluations, security, reliability, budgets, accessibility, measured performance, observability, preview, cleanup, V1 compatibility and rehearsed rollback. No unresolved critical or high-severity blockers. Provide public demo, repo, README, spec, traceable tickets, architecture, prompts, local instructions, limitations and walkthrough. Document approved exceptions.

**Q74 · Milestones.** M1 delivers the working investigation core. M2 adds the approved collaborative experience. M3 verifies operational readiness and release. Keep a working integration branch at each milestone. Build security and correctness into each slice.

## 8 · Final architectural challenge

**Q75 · Simulation boundary.** Only the simulator knows upcoming events and hidden configuration. The agent sees registered diagnostic results. Disturb the scenario and verify the assessment follows the observations.

**Q76 · Returning late.** Preserve historical recovery but flag stale current health. Reconnecting cannot replenish capacity or fabricate measurements. Offer a bounded authorized recheck.

**Q77 · Two paths.** Keep live synchronization and handover in the two-minute experience. Allow another two to three minutes for a real collaborator transfer, controlled failure injection and revocation without permission shortcuts.

**Q78 · Pending work.** Atomically record observation, revision, domain projection and pending investigation. Establish a durable recovery path before acknowledging success. Reconcile interrupted work safely, including a crash immediately after acknowledgement.

**Q79 · Guarantees by operation.** Deduplicate accepted observations per key. Keep revisions monotonic and transfer atomic. Expect retries and duplicates for jobs and transport. Bound model attempts and conservatively account for ambiguous outcomes. Reject superseded current results, reconcile missed updates and make deleted rooms inaccessible.

**Q80 · Continuous change.** One assessment runs per incident. Combine pending updates, prioritize significant changes and preserve useful historical snapshots with visible revisions. Current health always derives from authoritative evidence. New observations must remain visible during inference.

**Q81 · Terminal operations.** Resolution stops investigation and retains history. Reopening starts a new cycle. Restarting a simulation creates a new room. Expiry and deletion deny access and initiate cleanup. Validate identity and generation before applying delayed callbacks.

**Q82 · Lost sessions.** Anonymous ownership is browser-bound and cannot be reclaimed through weaker verification. Explain this before creation. Explicit transfer moves responsibility. Existing collaborators retain only their granted access until revoked or expired.

**Q83 · Reserved capacity.** Trial allocation of 12 model requests per room is eight shared, two owner investigations and two owner handover calls. Automatic work draws from shared capacity. Measure actual usage and protect deterministic operations.

**Q84 · Failure policy.** Keep manual work during AI failures. Deny inference if capacity cannot be reserved. Deny protected requests if authorization is unavailable. Never acknowledge a failed write. Fall back to bounded HTTP refresh for WebSocket interruption. Mark failed telemetry unknown. Commit privileged changes and required audit together. Optional log-export failures should not stop safe operations.

**Q85 · Classification.** Public artifacts use synthetic examples. Room content is participant-scoped. Security history is owner-only. Secrets stay outside incident data. Operational telemetry is restricted. No public incident directory or cross-room AI context.

**Q86 · Infrastructure ceiling.** One Worker, one durable agent per incident, one global budget coordinator and Workers AI. Keep synthetic telemetry behind controlled interfaces. Justify any new runtime service through a demonstrated unmet requirement.

**Q87 · Visual approval.** After spec approval, produce an isolated interactive prototype covering entry, investigation, evidence, assistant, activity, return summary, recovery, transfer, AI outage and mobile. Review hierarchy, chart readability, navigation, comprehension and timing. Production frontend work waits for explicit visual approval.

**Q88 · Development record.** Maintain chronological actual prompts and decisions, skills, rejected alternatives, test-driven revisions, runtime instructions and reproducible examples. Distinguish V1 from V2, label paraphrases, omit private administration and credentials, and review before publishing. The rehearsal is not a transcript.

**Q89 · Scope control.** Allow implementation choices, fixes, accessibility work, minor UX changes, optimization and evidence-backed tuning within agreed bounds. Require explicit review for new roles, services, integrations, model authority, security, retention, material journey or cost changes, and removal of accepted requirements.

## Excluded from V2

Voice, Slack or PagerDuty, production monitoring integrations, real remediation, external messaging, arbitrary network targets, enterprise identity or organization management, account recovery, cross-incident analytics, semantic vector search, multiple specialized agents, a custom admin dashboard, a full postmortem editor and native mobile apps. No additional managed services without a demonstrated gap.

## Outstanding verification and decisions

- **Before finalizing the spec** — Confirm the six interpretations above. Choose session and transfer-offer lifetimes, define manual baseline validity and the boundary of the 2 MB allowance. Agree which of the proposed performance and AI targets block release and how to handle unavailable human participants.
- **Before implementation of dependent tickets** — Verify SDK scheduling and crash-recovery semantics, including what happens between commit and wake-up registration. Define the maximum age for pending work, retry behavior, safe cleanup and a bounded policy for simulation rechecks. Validate that V1 and preview resources remain isolated.
- **Before public release** — Measure model consumption, select daily capacity and reset policy, confirm preview permissions and costs, and test that the eight shared calls can complete the standard journey. Record actual performance and AI results. Establish rollback evidence and any approved exceptions.

## Review sequence

Confirm this record first. Then use the spec skill to review the proposed testing boundaries and synthesize the specification. Review the ticket graph before implementation. Obtain visual approval before production frontend work. Review the release candidate separately before merging V2. This record grants no instruction to publish or rewrite history.
