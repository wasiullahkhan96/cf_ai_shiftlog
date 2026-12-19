# Shiftlog V2 · Published dependency graph

> **Status:** snapshot taken when the tickets were published. Current status is in the [README ticket graph](../../README.md#the-ticket-graph-today).

[Parent issue #1](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/1) · 31 open sub-issues · 51 verified direct blocking relationships

**V02 requires explicit visual approval before V14–V24. V30 requires explicit approval of the release candidate before V31.** These are process gates. GitHub issue dependencies record blockers without preventing code edits or merges.

| Ticket | GitHub issue | Direct blockers |
|---|---|---|
| V01 | [#3 Prototype the complete reviewer journey](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/3) | None |
| V02 | [#4 Approve the visual prototype](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/4) | [V01](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/3) |
| V03 | [#5 Create and resume an isolated manual room](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/5) | None |
| V04 | [#6 Record evidence once and recover interrupted work](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/6) | [V03](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/5) |
| V05 | [#7 Correct a report and retrieve the original baseline](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/7) | [V04](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/6) |
| V06 | [#8 Expire or delete a room safely](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/8) | [V04](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/6) |
| V07 | [#9 Investigate a simulated outage with all clients disconnected](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/9) | [V04](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/6) |
| V08 | [#10 Track recovery and reopen without reusing stale work](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/10) | [V05](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/7) |
| V09 | [#11 Prove the simulator reacts to disturbances](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/11) | [V07](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/9), [V08](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/10) |
| V10 | [#12 Follow up on manual reports without inventing telemetry](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/12) | [V04](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/6) |
| V11 | [#13 Bound inference across competing rooms](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/13) | [V03](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/5) |
| V12 | [#14 Ask an evidence-backed question under a strict tool budget](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/14) | [V05](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/7), [V11](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/13) |
| V13 | [#15 Keep assessments useful during failure and rapid updates](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/15) | [V12](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/14) |
| V14 | [#16 Open the approved workspace and submit an observation](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/16) | [V02](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/4), [V04](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/6) |
| V15 | [#17 Operate a manual room through expiry](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/17) | [V06](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/8), [V10](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/12), [V14](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/16) |
| V16 | [#18 Launch and explore the regional outage](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/18) | [V07](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/9), [V14](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/16) |
| V17 | [#19 Inspect, correct and challenge cited answers](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/19) | [V13](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/15), [V14](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/16) |
| V18 | [#20 Confirm recovery and reopen from the workspace](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/20) | [V08](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/10), [V14](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/16) |
| V19 | [#21 Invite a viewer or collaborator and revoke access](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/21) | [V14](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/16) |
| V20 | [#22 Synchronize two authorized browsers and recover gaps](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/22) | [V19](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/21) |
| V21 | [#23 Review changes since leaving the room](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/23) | [V20](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/22), [V16](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/18) |
| V22 | [#24 Export a revision-bound handover](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/24) | [V13](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/15), [V18](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/20), [V19](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/21) |
| V23 | [#25 Transfer ownership with explicit acceptance](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/25) | [V20](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/22), [V22](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/24) |
| V24 | [#26 Guide the reviewer through a changeable simulation](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/26) | [V09](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/11), [V17](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/19), [V21](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/23), [V22](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/24) |
| V25 | [#27 Evaluate grounded answers and prohibited actions](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/27) | [V13](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/15) |
| V26 | [#28 Trace a failed investigation without leaking room data](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/28) | [V13](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/15) |
| V27 | [#29 Exercise a trusted preview and restore V1](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/29) | [V03](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/5) |
| V28 | [#30 Verify security and resilience across the integrated product](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/30) | [V15](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/17), [V23](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/25), [V24](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/26), [V26](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/28) |
| V29 | [#31 Time the two reviewer journeys in preview](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/31) | [V23](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/25), [V24](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/26), [V27](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/29) |
| V30 | [#32 Prepare the release evidence and candidate decision](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/32) | [V25](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/27), [V28](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/30), [V29](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/31) |
| V31 | [#33 Release the approved revision and verify production](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/33) | [V30](https://github.com/wasiullahkhan96/cf_ai_shiftlog/issues/32) |
