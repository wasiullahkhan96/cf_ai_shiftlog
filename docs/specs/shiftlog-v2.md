# Shiftlog V2 — Incident investigation and handover

**Parent specification** · Approved scope Q1–Q89, interpretations A–F and testing boundaries T1–T5. This document defines acceptance criteria for V2. Measurements below are targets until verified.

## Problem Statement

An engineer taking over a checkout outage sees an error spike, a deployment and a later rollback. Did the rollback fix the problem? Did the deployment cause it? The answers depend on when the readings were taken, which region they describe and whether anyone checked again. A chat transcript alone leaves the incoming engineer to reconstruct that history.

V1 stores reports and produces a brief when an engineer submits a note. Its model sees the latest 12 reports. A failed inference can prevent a report from being saved, and a valid citation can still accompany an inaccurate claim. The engineer needs a reliable record that keeps collecting permitted evidence after everyone leaves, even when AI is unavailable.

## Solution

Give each incident a persistent room. Start with a synthetic checkout outage or enter observations manually. The room shows current impact, evidence age, recovery criteria and the next check. A question can trigger a read-only investigation. Only an explicit observation adds an engineer report. Owners control resolution and transfer.

**The two-minute proof.** Start a simulation, compare Frankfurt with London, ask whether the rollout caused the spike and inspect the cited records. Watch a second browser receive a change. Disconnect both browsers while a check is pending. Reopen the room and inspect checks that completed before reconnection. Confirm recovery only if current evidence allows it and export the handover. In the extended path, disturb the scenario, revoke access and transfer ownership to a collaborator.

**The core invariant.** Once Shiftlog acknowledges a report, the report and its pending work survive interruption. Engineers can inspect evidence, record changes and hand over responsibility throughout a model outage.

## User Stories

The groups below link user outcomes to the numbered decisions. Acceptance checks are grouped by testing boundary in the testing section.

### Orientation and simulation · Q1–Q16, Q48–Q51, Q58, Q75–Q77

1. As an incoming engineer, I want to identify the affected service, region, severity, trend and next action within 30 seconds, so that I can decide where to focus.
2. As a reviewer, I want to start a labeled synthetic incident in one click without credentials, so that I can evaluate the product without production access.
3. As an on-call engineer, I want to open a blank room and record my own observations, so that I can use the same investigation process without a simulator.
4. As a returning participant, I want to see only rooms authorized for my browser, so that I can resume work without exposing other incidents.
5. As a reviewer, I want to follow an optional guide driven by actual events, so that I can complete the core demonstration in two minutes.
6. As a reviewer, I want to inject a spike, fail a check or introduce conflicting evidence, so that I can verify that conclusions follow what happened.
7. As a reviewer, I want to restart the scenario in a fresh room, so that I can repeat the exercise without changing the prior history.
8. As an engineer, I want to compare regional trends against the baseline and threshold in a chart or table, so that I can distinguish local impact from a wider outage.
9. As an engineer, I want to see deployment markers, measurement gaps and timestamps, so that I can avoid mistaking missing data for healthy service.

### Evidence and investigation · Q17–Q26, Q52–Q56, Q78–Q80

10. As an engineer, I want to ask a question without recording it as a fact, so that I can explore a possibility safely.
11. As a collaborator, I want to record a structured measurement with its observation time, so that I can distinguish late reports from current health.
12. As a collaborator, I want to correct a mistaken observation without hiding the original, so that I can explain why the assessment changed.
13. As an engineer, I want to inspect the source, age, corrections and linked claims behind a citation in one click, so that I can judge whether it supports the conclusion.
14. As an engineer, I want to see observations, calculations, correlations, hypotheses and unknowns labeled separately, so that I can avoid assuming that timing proves cause.
15. As an engineer, I want to see a challenged conclusion and the evidence that changed it, so that I can revise my response when reports conflict.
16. As an engineer, I want to retrieve a baseline older than the recent chat window, so that I can evaluate a long-running incident accurately.
17. As an engineer, I want to see which checks ran, how long they took and which evidence they found, so that I can audit the agent’s work.
18. As an engineer, I want to leave every browser disconnected during a scheduled check, so that I can return to actual progress.
19. As a manual room participant, I want to see reminders and overdue measurements without fictional readings, so that I can know which evidence I must collect.
20. As a returning participant, I want to review significant changes since my last acknowledgement, so that I can catch up without rereading the entire timeline.
21. As an engineer, I want to save an observation while AI is failing or another request is in flight, so that I can keep the incident record complete.
22. As an engineer, I want to retry a submission after losing the response, so that I can avoid recording the same event twice.
23. As an engineer, I want to see the revision and freshness of the last available assessment, so that I can recognize when current measurements have overtaken the narrative.
24. As an owner, I want to see paused investigations and remaining capacity, so that I can choose whether to request a bounded recheck.

### Access and collaboration · Q27–Q36, Q40–Q41, Q81–Q85

25. As an owner, I want to understand anonymous access and its recovery limits before creating a room, so that I can arrange transfer before losing my session.
26. As an owner, I want to invite a read-only viewer or a contributing engineer, so that I can grant only the access each person needs.
27. As a viewer, I want to inspect evidence and copy a handover without write or inference authority, so that I can follow an incident safely.
28. As a collaborator, I want to submit observations and request permitted diagnostics, so that I can help investigate without taking owner actions.
29. As an owner, I want to revoke a link or active session and see access end, so that I can stop further disclosure.
30. As a participant, I want to see connected aliases and connection status, so that I can coordinate work without treating presence as authorization.
31. As a participant, I want to receive updates and recover missed revisions on reconnect, so that I can work from a consistent view of the incident.
32. As an owner, I want to inspect restricted access and transfer events, so that I can account for privileged changes.
33. As a participant, I want to receive a safe warning when input resembles a secret, so that I can avoid storing or forwarding sensitive data.
34. As an owner, I want to see the retention deadline and delete a room early, so that I can control how long the records remain accessible.

### Recovery and handover · Q9–Q15, Q30, Q55–Q60, Q76–Q83

35. As an owner, I want to set severity independently of lifecycle status, so that I can communicate impact even during recovery.
36. As an engineer, I want to see progress toward the required healthy observations, so that I can understand why improvement alone is insufficient.
37. As an owner, I want to confirm eligible recovery explicitly, so that I can retain authority over resolution.
38. As a manual incident owner, I want to document a recovery rationale alongside fresh evidence, so that I can resolve an incident without automated telemetry.
39. As an owner, I want to reopen a resolved incident into a new investigation cycle, so that I can retain history without reusing obsolete work.
40. As an outgoing engineer, I want to review a revision-bound handover and notice newer evidence, so that I can avoid transferring an outdated assessment.
41. As a participant, I want to copy, download or print a handover even without AI, so that I can share a dependable summary.
42. As an incoming collaborator, I want to review and accept or decline an ownership offer, so that I can take responsibility deliberately.
43. As an outgoing owner, I want to become a collaborator after the transfer succeeds, so that I can continue helping without competing ownership.
44. As a mobile participant, I want to inspect a citation, review changes and complete a transfer on a narrow screen, so that I can respond away from my desk.
45. As a keyboard user, I want to navigate the room, inspector and dialogs with visible focus and non-color status cues, so that I can use the complete workflow independently.

### Operation and delivery · Q37–Q47, Q61–Q74, Q84–Q89

46. As an operator, I want to correlate failed investigations with timings, revisions and outcomes without reading private notes, so that I can diagnose incidents safely.
47. As an operator, I want to bound inference globally and pause new model work, so that I can preserve core service during budget exhaustion.
48. As a maintainer, I want to reproduce races and dependency failures in isolation, so that I can verify reliability without touching public rooms.
49. As a maintainer, I want to compare versioned evaluation results and inspect unsupported claims, so that I can detect model regressions before release.
50. As a maintainer, I want to exercise V2 separately and rehearse restoring V1, so that I can publish without destroying prior incidents.
51. As a reviewer, I want to trace product decisions to test evidence, AI assistance and limitations, so that I can understand what was actually verified.

## Implementation Decisions

### Product contract

**Q1 · Primary user.** Design for the incoming on-call engineer reconstructing context from fragmented reports. The outgoing engineer prepares the handover.

**Q2 · Decision.** Within 30 seconds the incoming engineer should identify current impact, direction of change, confidence in recovery and the next useful action. Root cause may remain unknown.

**Q3 · Two entry points.** Provide a one-click simulation and a blank manual room. Both use the same domain rules, persistence, agent and investigation engine. Observation sources differ.

**Q4 · Reviewer experience.** Make detection, investigation, disconnected autonomy, live synchronization and an evidence-backed handover observable within 120 seconds without credentials or production access.

**Q5 · Authority.** Automate permitted reads, comparisons, checks, hypotheses, recommendations and drafting. Humans control consequential decisions. Exclude real remediation, contacting third parties and uncontrolled network activity. Enforce restrictions outside the model.

**Q6 · Trust.** Every factual incident claim must lead to inspectable evidence with source and age. Differentiate correlation, causation, inference and unknowns. Revise earlier claims when evidence changes.

**Q7 · Scope.** Deliver one polished regional incident workflow, manual rooms and the complete handover experience. Additional scenarios and integrations are deferred.

### Room identity, lifecycle and scenario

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

### Evidence, memory and AI behavior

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

### Access, data handling and collaboration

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

### Runtime and storage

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

### Interaction design

**Q48 · Visual language.** Use compact operational layouts, subtle surfaces, clear type hierarchy, monospaced measurements and timestamps, restrained orange accents and accessible status indicators. Respect system preference with dark and light themes. Use dark as fallback.

**Q49 · Entry.** Open directly into a workspace with one-click simulation, manual room creation and recent rooms limited to authorized sessions. No mandatory tour.

**Q50 · Desktop.** Keep service, severity, status, impact, baseline, affected regions and next check above a three-column layout. Start with roughly 24% timeline, 46% investigation and 30% assistant. Understanding health must not require chat.

**Q51 · Health.** Show regional time series, baseline, threshold, deployments, mitigation markers, gaps and the latest observation. Make measurements inspectable and provide an equivalent table. Show missing data honestly.

**Q52 · Conversation.** Present evidence-backed answers, uncertainty, citations, next checks and contextual questions. Stream truthful progress. Validate factual output before display.

**Q53 · Evidence inspector.** One click opens source, timestamps, freshness, supersession, related observations, referencing assessments and sanitized data without losing workspace context.

**Q54 · Agent activity.** Show tool, safe parameters, timing, outcome, retries and resulting evidence. Group repetitive events and allow filtering. Never display private model reasoning.

**Q55 · While you were away.** Compare current events with each participant’s last acknowledged revision. Show impact changes, missed human actions, automated checks, revised hypotheses and remaining unknowns. Keep the summary deterministic and usable during a model outage. Acknowledged changes stay acknowledged.

**Q56 · Questions and evidence.** Separate Ask assistant from Add observation. Questions never become facts automatically. Allow explicit submission with observation time and optional structured measurements.

**Q57 · Handover.** Tie each handover to a revision. Include impact, changes, mitigations, recovery evidence, hypotheses, unknowns, next actions, timeline, citations and owner. Flag newer evidence before transfer. Support copying, Markdown download, print and deterministic generation.

**Q58 · Guide.** Offer a dismissible simulation-only guide driven by real events. Include the four approved controls and a Leave room action that disconnects the client without stopping investigation.

**Q59 · Responsive layout.** Use collapsible laptop panels, tablet drawers and single-column mobile navigation. Make inspection, collaboration and transfer possible on mobile.

**Q60 · Degraded states and accessibility.** Design explicit handling for outages, reconnects, stale or conflicting data, failures, budgets, revoked access, expiry, empty rooms and outdated handovers. Require keyboard access, visible focus, contrast, reduced motion and non-color signals.

### Cross-cutting guarantees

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

### Confirmed interpretations A–F

| ID | Decisions | Acceptance rule |
|---|---|---|
| A | Q9, Q15, Q21, Q76 · Recovery freshness | Require both qualifying samples to be fresh when confirming recovery. If either expires while pending, return to Monitoring and retain the historical result. A resolved incident stays resolved until explicitly reopened. |
| B | Q11, Q14, Q15 · Demo timing | The initial detection is separate from six scheduled checks at 15–90 seconds. Healthy readings at 60 and 75 seconds can make recovery eligible at 75 seconds. The 90-second check refreshes the assessment if the room is still active. The scenario never forces a status change. |
| C | Q13, Q15, Q76 · Manual recovery | In manual assessment mode require a fresh engineer report and an explicit owner rationale. Mark resolution as human-assessed. The agent cannot manufacture telemetry or certify recovery. |
| D | Q14, Q26, Q83 · Exhausted budgets | A new investigation cycle does not replenish the incident’s 12 model requests. A recheck can still collect allowed evidence without AI. Reserve the final two calls for owner-requested handovers, with deterministic export always available. |
| E | Q55, Q77, Q87 · Review gates | Review an isolated visual prototype before production frontend work. Backend work may proceed after spec approval. Prove disconnected work with all clients closed and synchronization separately with two clients connected. |
| F | Q33, Q81, Q82 · Anonymous sessions | Losing a session cannot weaken permissions. Access ends immediately at expiry or deletion even if cleanup is still running. Invitation redemption deadlines and access-session lifetimes are distinct. Decide the latter before coding. |

### Command and delivery contract

- **Submit evidence.** Scope each idempotency key to the authorized room operation. A retry of the same accepted submission returns its original identity and revision. Reject reuse with a different payload. Accept distinct observations concurrently. A failed storage transaction cannot produce a success response.
- **Change authority or lifecycle.** Require the current revision, authorization and applicable preconditions at commit time. Reject stale or ineligible changes without partial side effects. An ownership offer transfers no permissions until the active recipient accepts a current handover. Commit the new owner, prior owner’s demotion and required audit together.
- **Read and subscribe.** Authenticate access to each snapshot and connection. Project only allowed fields. Provide revision information sufficient to ignore duplicate updates and resynchronize after gaps. On revocation end access to live and subsequent reads. A connection alone never authorizes a command.
- **Run investigations.** Persist the pending intent with the accepted event. Ensure a durable wake-up or recovery mechanism covers interruption before follow-up execution. Check generation and current authorization before applying results. A repeated callback cannot count twice toward recovery. Never infer skipped observations from the elapsed clock.
- **Publish assessments.** Bind each conclusion to a snapshot and relevant evidence IDs. Represent unresolved conflicts and stale assessments explicitly. Validate measurements against the records before display. Store historical results without downgrading the current revision. Never let model output execute a privileged operation.
- **Delete or expire.** Stop new reads and writes immediately, terminate connections and arrange durable cleanup. Repeated cleanup and late work must leave the room inaccessible without recreating evidence.

## Testing Decisions

### Test the behavior a participant or operator can observe

**T1 is the primary integration boundary. Deterministic enforcement is a mandatory release gate.** Exercise public commands, responses, events and restored snapshots. Use real local coordination, permissions and durable storage. Control time, telemetry, inference and interruption outcomes where needed. Keep unrestricted fault injection out of public deployments. Avoid assertions about private methods, SQL formatting or exact model phrasing.

V1 already tests report persistence, conflicting writes, room isolation, stale deletion, model validation and opt-in live inference. Keep its regression coverage separate. V2 accepts concurrent independent observations and retains them on inference failure. V2 still rejects stale privileged changes.

| Boundary | Executable acceptance examples | Where to run |
|---|---|---|
| **T1 · Application API** | Submit ten independent observations concurrently and retry one. Expect ten unique revisions and eventual convergence. Race two ownership transfers and verify that one owner remains. Revoke a live viewer and verify denied reads and writes. | Isolated Workers runtime on every PR |
| **T2 · Domain rules** | Exercise the transition table, role matrix, freshness boundaries, supersession, owner reserves and retry caps. Generate operation sequences to check single ownership, terminal deletion and revision monotonicity. | Vitest on every PR |
| **T3 · AI and evidence** | Supply a real observation of 8% and a model claim of 18% citing it. No client may receive 18% as authoritative. Reject foreign sources and forbidden tools. Show uncertainty when rollout timing is the only causal evidence. | Deterministic fixtures on every PR and separately authorized live evaluation before release |
| **T4 · Browser experience** | Use independent browser contexts for owner, collaborator and viewer. Check mobile, keyboard access, citation navigation, recovery, stale handovers and transfer. Confirm the application stays usable through AI failure. | Playwright in CI, timed human walkthrough and real scheduler in trusted preview |
| **T5 · Release** | Verify builds, isolated bindings, prior-version access, deployment identity, smoke checks and rollback. Routine production health checks read the UI and API without spending model quota. | CI, isolated preview before release and production after deployment |

### Required demonstrations of failure and recovery

1. **Simulation isolation.** Run the same question before and after injecting conflicting evidence. Inspect tool inputs and visible claims. No future rollback may be reported before observation. The altered scenario must affect the assessment.
2. **Crash after acknowledgement.** Interrupt the agent after a successful write and before investigation. Recreate it without a new client command. Expect the same evidence ID, recoverable pending work and one applied diagnostic result even on repeated delivery. Also interrupt between persistence and wake-up registration.
3. **Disconnected execution.** Record the last revision and pending check. Close every client. In preview use real elapsed time and verify server-side completion before the first reconnect. On return, one new event appears for the check. Acknowledge it, reconnect and verify it stays acknowledged for that participant only.
4. **Delayed or missing AI.** Suppress inference, save evidence and read it from a second session. Release an older response after newer facts arrive. Current health must still reflect the newer evidence. If a timeout leaves billing uncertain, count the attempt.
5. **Recovery and reversal.** Check 8% to 1% remains degraded. Two qualifying samples 15 seconds apart enable owner confirmation. A failed check interrupts the streak, a spike resets it, and stale or conflicting evidence blocks confirmation. Resolution requires explicit owner action.
6. **Access and cleanup.** Retry a consumed invitation, expire a transfer offer, revoke a connected participant and inspect projected data. Delete during inference, then send a delayed callback. No new access, writes, room resurrection or secret disclosure are permitted.
7. **Budget isolation.** Race rooms for the final global reservation. Never exceed the configured allowance. Exhaust shared calls and verify the owner reserve remains available within the global cap. Disable inference and still produce a deterministic handover.

### Evaluation, operational evidence and release checks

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

## Out of Scope

Voice, Slack or PagerDuty, production monitoring integrations, real remediation, external messaging, arbitrary network targets, enterprise identity or organization management, account recovery, cross-incident analytics, semantic vector search, multiple specialized agents, a custom admin dashboard, a full postmortem editor and native mobile apps. No additional managed services without a demonstrated gap.

## Further Notes

### Delivery and approval gates

**Q74 · Milestones.** M1 delivers the working investigation core. M2 adds the approved collaborative experience. M3 verifies operational readiness and release. Keep a working integration branch at each milestone. Build security and correctness into each slice.

**Q87 · Visual approval.** After spec approval, produce an isolated interactive prototype covering entry, investigation, evidence, assistant, activity, return summary, recovery, transfer, AI outage and mobile. Review hierarchy, chart readability, navigation, comprehension and timing. Production frontend work waits for explicit visual approval.

**Q88 · Development record.** Maintain chronological actual prompts and decisions, skills, rejected alternatives, test-driven revisions, runtime instructions and reproducible examples. Distinguish V1 from V2, label paraphrases, omit private administration and credentials, and review before publishing. The rehearsal is not a transcript.

**Q89 · Scope control.** Allow implementation choices, fixes, accessibility work, minor UX changes, optimization and evidence-backed tuning within agreed bounds. Require explicit review for new roles, services, integrations, model authority, security, retention, material journey or cost changes, and removal of accepted requirements.

### Parameters to settle with evidence

- **Before dependent work.** Record session and transfer-offer lifetimes, manual baseline validity, storage accounting for the 2 MB allowance, pending-work age, retry rules and recheck ceilings. Verify scheduler and recovery semantics under interruption. Keep preview storage independent. These are configuration decisions within the approved scope.
- **Before release.** Measure real model use, verify that the shared budget supports the demo, choose the daily capacity and reset policy, and confirm preview costs and permissions. Document actual measurements against the targets above. Flag misses for release review. No automatic waiver of a failed deterministic safeguard.
- **Human evaluation.** If independent participants are unavailable, report comprehension as unverified. Keep internal timed walkthroughs distinct from user results. Record any approved exception before release.

### Handoff to implementation

This is the parent for the V2 ticket graph. Review the dependency breakdown before publishing implementation tickets. Keep the parent open when the documentation merges. Obtain visual approval before production frontend work and explicit candidate approval before merging the V2 release.
