# Shiftlog V01 · Visual review

Which layout lets an incoming engineer identify current impact, evidence and the next check within 30 seconds? The decision is pending in #4. This throwaway prototype belongs to #3. Keep it out of the production build.

Run `node prototype/preview.mjs` and open [the review](http://127.0.0.1:4193/). Alternatively open index.html directly in a browser. No credentials or dependencies are needed.

## Two-minute walkthrough

1. Choose **Scenes → Start two-minute simulation**. Find the affected region and compare it with London. Open a citation and inspect the source and time.
2. Ask the assistant about the rollout. Check whether the available evidence establishes a cause.
3. Choose **Leave room**, keep this tab open through a check, then open the recent incident. Read what changed while away.
4. Inspect the recovery readings and the human confirmation step. Open **Handover** and try the recipient's side of ownership transfer.

Use **Scenes** to jump to recovery, return, transfer or AI outage. Try creating a manual incident from the workspace and adding an observation to its empty timeline.

## Compare

Use the left and right arrows outside text fields and dialogs to compare A (Console), B (Brief) and C (Stream). Use the phone control for a narrow preview and the theme control for light and dark. Tab moves focus, Enter activates a button and Escape closes a dialog.

The assistant, people, observations and clock are simulated locally. Refreshing discards the session. Scene shortcuts replace the current example. The embedded Lucide icons include their license in index.html.
