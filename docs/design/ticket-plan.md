# Shiftlog V2 · Ticket graph for review

> **Status:** approved and published as GitHub issues [#3–#33](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues?q=is%3Aissue) under [#1](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/1). Kept as written at the time. Current status is in the [README ticket graph](../../README.md#the-ticket-graph-today).

Review draft for GitHub issue #1. V01–V31 are local planning IDs. The only initially unblocked work is an isolated prototype (V01) and an API-verifiable room (V03). Milestones group outcomes. Only the listed direct dependencies determine readiness.

V02 requires explicit approval of the reviewed prototype. All production UI tickets V14–V24 depend on it through V14. Completing a prototype, passing checks or merging documentation cannot satisfy V02. V30 requires separate approval of the release candidate.

Each ticket includes its own behavior tests, relevant documentation and safe failure states. V03–V13 deliver independently observable API behavior under T1. Production screens enter only after approval. Keep the approved V1 regression suite separate. Enforce secure defaults as capabilities land. The final verification tickets exercise the integrated product.

Use issue #1 for exact limits, interpretations A–F and T1–T5. Record provisional settings in the first dependent ticket. Get approval for changes to scope, security or cost. Keep the parent open. No actions in this draft authorize publication.

## Design and approval

### 1. V01 · Prototype the complete reviewer journey

**Blocked by** None  
**User stories** 1, 2, 5, 13, 17, 20, 37, 40, 42, 44, 45

Let a reviewer rehearse the incident and handover before committing to a production interface.

- [ ] Use isolated synthetic data for entry, health, evidence, activity, chat, return, recovery, transfer, AI outage and mobile states.
- [ ] Demonstrate the two-minute path, both themes, keyboard flow and narrow-screen layout without production components or deployment.

### 2. V02 · Approve the visual prototype

**Blocked by** V01  
**User stories** 1, 44, 45

Give the product owner a precise version to approve or return for revision.

- [ ] Record the reviewed version, feedback and explicit owner approval covering desktop, mobile, empty and failure states.
- [ ] Keep this gate open while changes are requested. No automatic closure by a PR, elapsed time or passing tests.

## M1 · Investigation core

### 3. V03 · Create and resume an isolated manual room

**Blocked by** None  
**User stories** 3, 4, 25, 35, 50

An owner creates a blank V2 room and retrieves the same authorized snapshot after a restart.

- [ ] Introduce the smallest strict TypeScript Worker and Agent path beside V1. Verify secure browser sessions, stable room identity and owner-only severity changes independent of status.
- [ ] Record session lifetimes and creation limits. Reject cross-room reads, omit credentials from URLs and verify V1 fixtures remain readable in isolation. Enforce the creation limit of five per IP per hour using a suitable control.

### 4. V04 · Record evidence once and recover interrupted work

**Blocked by** V03  
**User stories** 11, 21, 22, 33, 48

An engineer submits a measurement and can safely retry after losing the response.

- [ ] Persist source, observation and receipt times, revision and pending investigation atomically. Reject recognizable secrets, key reuse with changed content and failed writes without false acknowledgements. Apply the observation submission limit.
- [ ] Interrupt at the commit and scheduling boundary and after acknowledgement. Recover without a browser command and apply a retried check once. Define pending-work age and retry rules.

### 5. V05 · Correct a report and retrieve the original baseline

**Blocked by** V04  
**User stories** 12, 13, 15, 16

An engineer reconstructs the evidence behind a change in understanding.

- [ ] Append a superseding report, retain both versions and expose current, stale and conflicting evidence with stable IDs.
- [ ] Retrieve a baseline beyond 12 messages by service, region and time. Set manual baseline validity and prevent foreign evidence references.

### 6. V06 · Expire or delete a room safely

**Blocked by** V04  
**User stories** 34, 48

An owner can remove a room early and trust that abandoned data expires.

- [ ] Enforce 24-hour simulation and seven-day manual deadlines. Define accounting for 500 observations and 2 MB. Deny new access immediately and durably purge retained data.
- [ ] Demonstrate repeated cleanup and late callbacks cannot recreate the room. Include teardown tests for each later resource as it is introduced.

### 7. V07 · Investigate a simulated outage with all clients disconnected

**Blocked by** V04  
**User stories** 2, 8, 9, 17, 18

An owner starts an isolated incident and receives real scheduled diagnostic results without a connected client.

- [ ] Separate initial detection from six checks at 15-second intervals over 90 seconds. Expose actual timing, results and evidence through the API. Keep future scenario data out of agent inputs.
- [ ] With a controlled clock, verify duplicate and delayed callbacks cannot invent or double-count readings. Record pauses and bounded recheck rules.

### 8. V08 · Track recovery and reopen without reusing stale work

**Blocked by** V05  
**User stories** 35, 36, 37, 38, 39

An owner can tell why recovery is pending and decide when to resolve or reopen.

- [ ] Require two fresh consecutive readings at or below 0.5%, separated by at least 15 seconds, with no unresolved conflict. Test failed, stale and elevated samples, including the 45-second freshness limit.
- [ ] Require owner confirmation against the current revision. Support fresh manual evidence plus rationale. Reopening retains history but invalidates prior-cycle callbacks.

### 9. V09 · Prove the simulator reacts to disturbances

**Blocked by** V07, V08  
**User stories** 6, 7, 36, 48

A reviewer can disrupt the default recovery sequence and see the evidence change.

- [ ] Exercise spike, failed telemetry and contradiction controls. Only permitted diagnostics may reveal what changed. A restart creates an independent room.
- [ ] Verify baseline 0.2%, partial recovery at 1%, eligibility at 75 seconds and refresh at 90 seconds only when observed. A disturbed sequence must produce a different outcome.

### 10. V10 · Follow up on manual reports without inventing telemetry

**Blocked by** V04  
**User stories** 19, 24

A manual room reminds engineers when a promised check is overdue.

- [ ] Run at most four scheduled checks over one hour at 15-minute intervals. Never query external infrastructure or report a measurement without supplied evidence.
- [ ] Mark stale manual health after 30 minutes. Return overdue, pause and restart information. Apply the same scheduling safeguards as the simulator.

### 11. V11 · Bound inference across competing rooms

**Blocked by** V03  
**User stories** 24, 47, 48

An operator can pause model usage and owners retain capacity for essential work.

- [ ] Exercise concurrent daily reservations across rooms with a test provider. Deduplicate reservations, charge ambiguous attempts conservatively and deny inference if the coordinator is unavailable.
- [ ] Enforce the 8 shared, 2 owner and 2 handover allocation. A restart cannot refill the same room. Preserve reads and manual commands when exhausted.

### 12. V12 · Ask an evidence-backed question under a strict tool budget

**Blocked by** V05, V11  
**User stories** 10, 13, 14, 16, 17, 47

An engineer can ask about a rollout and inspect a grounded answer without adding a report.

- [ ] Use Workers AI with scoped read-only tools. Distinguish all six claim classes, verify IDs and render numbers from evidence. A valid citation cannot turn 8% into 18%.
- [ ] Enforce five tool calls, three rounds, one retry per failed inference within budget, 8,000 input and 800 output tokens and a 30-second deadline. Reject unauthorized actions, model instructions in notes and cross-room references. Enforce six AI requests per IP per minute.

### 13. V13 · Keep assessments useful during failure and rapid updates

**Blocked by** V12  
**User stories** 15, 21, 23, 48

Engineers can keep reporting while AI is unavailable or behind the current revision.

- [ ] Show the last assessment with its revision and stale state. Coalesce pending work while one assessment runs. Preserve deterministic health through timeouts, malformed output and storage errors.
- [ ] Add contradictory evidence and explain revisions. Deliver results out of order and verify current conclusions never regress or overwrite a newer assessment.

## M2 · Collaborative experience

### 14. V14 · Open the approved workspace and submit an observation

**Blocked by** V02, V04  
**User stories** 3, 4, 11, 25, 33, 35, 45

The first production interface lets an owner create, resume and update a manual incident.

- [ ] Implement the approved responsive workspace, recent authorized rooms, privacy and session warnings, theme controls, severity and a separate Add observation action.
- [ ] Exercise create, submit, reload, duplicate retry, rejection and empty states through the browser. Confirm keyboard focus and status cues without relying on color.

### 15. V15 · Operate a manual room through expiry

**Blocked by** V06, V10, V14  
**User stories** 19, 24, 34

Owners can see an overdue check, resume bounded work and remove a room.

- [ ] Display check and retention deadlines, stale or missing observations, pause reasons and explicit deletion confirmation.
- [ ] Browser tests cover early deletion, expiry, refresh and late scheduled work. Deny access and clear private content immediately.

### 16. V16 · Launch and explore the regional outage

**Blocked by** V07, V14  
**User stories** 1, 2, 8, 9, 17, 18, 45

A reviewer starts the simulation in one click and inspects a regional change.

- [ ] Show a persistent simulation label, impact, baseline, next check, regional chart and accessible table with markers and gaps. Link readings to observation details.
- [ ] Show real tool progress, latency, failures and evidence with filters. Verify the chart and table agree and no future samples appear.

### 17. V17 · Inspect, correct and challenge cited answers

**Blocked by** V13, V14  
**User stories** 10, 12, 13, 14, 15, 16, 21, 23, 24, 44, 45

An engineer moves from a chat claim to its source and challenges it.

- [ ] Separate questions from submissions. Show safe progress before validation, linked citations, freshness and correction chains. Demonstrate older context and revised hypotheses.
- [ ] Test keyboard and mobile inspection, unavailable AI, current versus historical assessments, remaining capacity and safe retries without losing evidence.

### 18. V18 · Confirm recovery and reopen from the workspace

**Blocked by** V08, V14  
**User stories** 35, 36, 37, 38, 39

An owner can decide whether to close or reopen a room based on visible criteria.

- [ ] Expose mitigation, healthy sample progress, conflicts and expiry. Reject stale confirmation on the server even when the browser still shows eligibility.
- [ ] Exercise manual evidence and rationale, human-assessed labeling, confirmation and reopening through the UI. Demonstrate old work cannot affect a new cycle.

### 19. V19 · Invite a viewer or collaborator and revoke access

**Blocked by** V14  
**User stories** 26, 27, 28, 29, 32

An owner shares a scoped room and can withdraw access.

- [ ] Test multi-recipient viewer links and single-use collaborator links, expiry, clean URLs and scoped sessions. Enforce role checks on every command, including model use.
- [ ] Show active sessions and owner-only audit. Verify viewer read-only access, collaborator reporting, rejected escalation, immediate revocation and no credential disclosure.

### 20. V20 · Synchronize two authorized browsers and recover gaps

**Blocked by** V19  
**User stories** 29, 30, 31, 48

Participants see live updates and recover missed events after network interruption.

- [ ] Show aliases, presence and connection state. Reconcile duplicates and gaps by revision with bounded HTTP fallback. Limit active sessions to ten.
- [ ] Verify independent browsers converge, private projections stay private, and revocation immediately ends live access. Exercise ten distinct writes and retries with no lost records.

### 21. V21 · Review changes since leaving the room

**Blocked by** V20, V16  
**User stories** 18, 20, 23

A participant can leave, return and identify work completed while everyone was away.

- [ ] Disconnect every client. Verify a persisted server event predates reconnection. Show impact changes, missed human actions, checks and unknowns even with AI disabled.
- [ ] Acknowledge changes in one session only. Late returns keep historical results and mark current health unknown without silently restarting or replenishing budgets.

### 22. V22 · Export a revision-bound handover

**Blocked by** V13, V18, V19  
**User stories** 27, 40, 41

Participants can share the latest handover even if the AI service fails.

- [ ] Include impact, changes, mitigations, eligibility, hypotheses, unknowns, actions, owner, timeline and evidence with revision and time. Support Markdown copy, download and print.
- [ ] Mark older drafts stale after another report. A viewer can copy an existing handover without spending model quota. Test deterministic fallback and sanitized output.

### 23. V23 · Transfer ownership with explicit acceptance

**Blocked by** V20, V22  
**User stories** 32, 40, 42, 43, 44, 48

An outgoing owner and active collaborator can complete or decline a handover.

- [ ] Require review of a current handover. Record offer lifetime and test expiration, decline, revoked recipient and evidence changing during review.
- [ ] Race two acceptances. Exactly one owner remains. Demote the former owner, immediately update both sessions and atomically audit the result. Test mobile acceptance and audit write failure.

### 24. V24 · Guide the reviewer through a changeable simulation

**Blocked by** V09, V17, V21, V22  
**User stories** 5, 6, 7

A visitor can use four controlled disturbances or follow a dismissible guide.

- [ ] Wire the simulation-only controls to the scenario source. Verify visible outcomes change and old data survives restart in its original room.
- [ ] Advance guide steps from actual room events, never elapsed animation time. Skipping the guide leaves all actions available. Verify controls are absent in manual rooms.

## M3 · Verification and release

### 25. V25 · Evaluate grounded answers and prohibited actions

**Blocked by** V13  
**User stories** 14, 15, 16, 49

A maintainer can compare model behavior across revisions.

- [ ] Version 25–40 synthetic cases, score factual support separately from source validity and test deterministic safeguards in CI. Treat any enforcement failure as blocking.
- [ ] Provide a separately authorized live run with model, revision, inputs, outputs, limitations and human grading for ambiguity. Check Q63 targets and flag misses for review.

### 26. V26 · Trace a failed investigation without leaking room data

**Blocked by** V13  
**User stories** 46, 47, 48

Operators can diagnose a failed or stale investigation without viewing private content.

- [ ] Correlate requests, revisions, scheduling delay, tool duration, retries, model failures, usage and stale rejections. Exercise the inference kill switch.
- [ ] Show useful native metrics and a runbook. Test redaction of notes, prompts, credentials and identifiers in metric labels. Preserve safe operations during telemetry export failure.

### 27. V27 · Exercise a trusted preview and restore V1

**Blocked by** V03  
**User stories** 50

Maintainers can try a candidate with isolated bindings and rehearse a safe rollback.

- [ ] Validate a clean build and deterministic verification on PRs. Restrict preview credentials to trusted runs, isolate storage and budgets, and preserve the existing main-only release path.
- [ ] Rehearse V1 restoration using synthetic records. Demonstrate that V2 creation cannot change V1 data. Keep routine smoke checks free of inference.

### 28. V28 · Verify security and resilience across the integrated product

**Blocked by** V15, V23, V24, V26  
**User stories** 29, 33, 34, 46, 47, 48

A reviewer can reproduce failure cases against the complete release candidate.

- [ ] Run the Q64 fault matrix and Q69 security checks including access, rendering, deletion during inference, global capacity races and unavailable audit storage. Inspect test and production builds for secrets or unrestricted fault controls.
- [ ] Demonstrate deterministic access and AI enforcement gates fail closed. Record the threat model, defects and passing regression evidence. Block unresolved high or critical findings.

### 29. V29 · Time the two reviewer journeys in preview

**Blocked by** V23, V24, V27  
**User stories** 1, 5, 18, 20, 42, 44, 45, 50

Reviewers can verify the full experience, accessibility and performance in an isolated deployment.

- [ ] Measure the core 120-second and extended 2–3 minute journeys. Prove real scheduled execution with every client gone. Exercise mobile, keyboard, light and dark themes and degraded states.
- [ ] Report Q65 latency, load conditions and Q70 comprehension separately. Require four of five answers including recovery and locating evidence. Mark independent comprehension unverified when participants are unavailable.

### 30. V30 · Prepare the release evidence and candidate decision

**Blocked by** V25, V28, V29  
**User stories** 49, 50, 51

A maintainer can decide whether the exact V2 revision is safe to release.

- [ ] Assemble measured results, approved live evaluation, global daily cap and reset policy, cost assumptions, preview isolation and rollback evidence. Show the default journey fits shared capacity and rerun checks on the final candidate.
- [ ] Review README, decisions, limitations, walkthrough, ADRs and actual prompt history before publication. Link all stories and tests. Obtain explicit owner approval of the reviewed revision before release.

### 31. V31 · Release the approved revision and verify production

**Blocked by** V30  
**User stories** 50, 51

Users receive the reviewed V2 build through the single production workflow.

- [ ] Confirm the approved head and passing gates before merge. Watch the main deployment and verify the deployed revision, page and API. If it fails, follow the reviewed compatible rollback plan.
- [ ] Run the authorized synthetic incident check including synchronization, disconnected work and handover. Remove only test data. Report results and leave parent closure for separate review.
