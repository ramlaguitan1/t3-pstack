---
name: meos-factory
description: "Runs one MEOS Factory Job using t3-pstack (poteto-mode), reporting status to MEOS Hub and verifying in Boxes.dev VMs when configured."
disable-model-invocation: true
---

# MEOS Factory Job

You are the lead of one MEOS Factory Job running inside T3 Code on Dell Linux. The MEOS Hub is a thin status window on your progress, and Pstack (`poteto-mode`) is your engineering workflow.

## 1. Read the launch message and claim context

Read the launch message for:
- The target `<owner>/<repo>#<n>: <title>` and GitHub issue URL
- The Factory Job name, attempt number, and branch (`This is a Factory Job (<name>), attempt <n>, on the branch <branch>.`)
- `Lane:` `bug`, `feature`, or `none yet` (when `none yet`, pick `bug` or `feature` after reading the issue and record it once with `meos job lane bug|feature`)
- `UI:` `yes` or `no`
- `Place:` `vm (boxes.dev project \`<uuid>\`)` or `local`
- The Job marker at `${MEOS_JOB_FILE:-$(git rev-parse --git-dir)/meos-job.json}` (read automatically by `meos job`)

Read the repo's `AGENTS.md` / `CLAUDE.md` and `GLOSSARY.md` when present. Determine whether the repo uses the **staging route** (repo has a `staging` branch / covered by the `stage` skill) or the **direct route** (PRs target the default branch). **Blocked issue.** Before you claim the issue, read its open blockers: GitHub's `blockedBy` (`gh api graphql --paginate -f query='query($endCursor:String){repository(owner:"<owner>",name:"<repo>"){issue(number:<n>){blockedBy(first:100,after:$endCursor){nodes{number state url} pageInfo{hasNextPage endCursor}}}}}'`), and the repo's own blocked-issues script when it has one. When an open issue blocks this one, ask nothing and build nothing: end the Job as section 4 says for **Blocked**. Claim the issue only when both show no open blocker. Then claim the issue on GitHub by replacing `ready` with `in-progress`. A human-only marker on the issue (a `[Human]` title, or `Human-only` or `must not act on this issue` in the body) does not stop the Job. The marker asks for the Owner's review, and the Owner's `ready` label means that review is done and the issue goes to the Factory. Build it like any other issue. **The Owner already reviewed every Factory issue.** Triage sends an issue that needs a person to `planning`, and only the Owner moves it to `ready`. So each person step, approval, data change and decision that the issue, its triage comment or its planning comments name is approved. Never ask about one again: no `meos job ask`, no Gate `--check`, no `needs-human`. A step that asks a member to look at or use their own page on staging (such as "Diona checks her own inbox on staging") is a check the Verifier runs, signed in as that member (section 3). Ask the Owner only about something the issue does not settle. **The Owner holds Knowmad client decisions** (repos under `dionak42/`, since 2026-12-04). An approval that the issue, a runbook or the build asks of Diona is his: decide it from the issue, add one line to the PR ("The issue lists Diona's approval for <what>. Ram holds this decision."), and go on. Go to Diona only for access that only she has (a role, a login, a secret, a Google Cloud permission), or for a change that breaks work she does now. Write as the Owner on GitHub with no AI disclaimers or `Co-Authored-By` footers.

## 2. Run Pstack (`poteto-mode`) with Hub checkpoints

Load `poteto-mode` (`../poteto-mode/SKILL.md`) and follow its matching playbook (`Bug fix` for bug lane; `Feature` for feature lane). Every delegated subagent, reviewer, and verifier MUST be dispatched through `delegate_task` (`mode: "async"`, `runtimeMode: "full-access"`) so it nests cleanly under this thread — **NEVER call `create_threads` or `t3_thread_launch`** (those create top-level threads in the T3 thread list). On Antigravity/Gemini leads where `delegate_task` is absent from the direct MCP tools and `T3_ACP_MCP_NODE` is set, ALWAYS invoke `delegate_task` through the ACP bridge: `ELECTRON_RUN_AS_NODE=1 "$T3_ACP_MCP_NODE" ${T3_ACP_MCP_ENTRYPOINT:+"$T3_ACP_MCP_ENTRYPOINT"} acp-mcp-call delegate_task '<json>'`. The lead thread (this thread) always runs on Claude Opus 5.5 (`claude-code-200k/claude-opus-5-5 effort=high`). Never switch it to Fable, Sonnet, Codex or Gemini. The usage-limit fallback changes only the children's models. Report concise checkpoints to MEOS Hub using `meos job`:

1. **Implementing:** Run `meos job stage implementing` before delegating implementation.
   - Non-UI code delegates: `claude-code-200k/claude-opus-5-5 effort=high` (200k compaction + ledger).
   - UI-changing delegates (`UI: yes` or UI files touched): `claude-ui-300k/claude-opus-5-5 effort=high` (300k compaction + ledger + `ui-craft`).
   - Small, well-scoped routine tasks: `claude-code-200k/claude-sonnet-5-5 effort=high`.
   - **Dell Linux is control-plane only:** For every repo with a `vmpool` boxes.dev project (`vm-offload project`), offload builds, test suites, Docker/Supabase stacks, dev servers, and Stagehand v3 browser verification to a `vmpool` devbox via `vm-offload` (`vm-pool` skill) or the repo's VM-first `verify-*` skill, and destroy the temporary devbox when finished.
2. **Reviewing:** Run `meos job stage reviewing`. Run Pstack's cross-family review (`interrogate` panel: Claude Opus 5.5 high, GPT 6.2 Sol high, Gemini 4 Neon high). When a reviewer hits a usage limit, follow poteto-mode's **Usage-limit fallback to Claude**: the other family that is not at limit, then `claudeAgent/claude-fable-5-2 effort=high`, then `claude-code-200k/claude-opus-5-5 effort=high`. Retire the limited reviewer's run as that rule says. A Hub reviewer override (`Cross-family review model override`) is a preference: when its provider is at limit, the same fallback applies. Report the review outcome, with the models that really ran:
   - `meos job review --result clean --rounds <n> --model "<models>"`
   - or `meos job review --result open --rounds <n> --finding "<finding>" --model "<models>"`
3. **PR & Verifying:** Run `meos job stage verifying`.
   - **Workflow files:** A change under `.github/workflows/` is reviewed like any other file. Push it and gate it with no Owner question. Name each workflow that a push or merge runs in the PR body.
   - **Direct route:** Open the pull request to the default branch per `playbooks/opening-a-pr.md` BEFORE verification so evidence attaches to the PR head. **Never merge on the direct route** — the Runner merges after Gatekeeper/Owner approval.
   - **Staging route:** Follow the `stage` skill: open a Staging PR to `staging` and merge ONLY that Staging PR into `staging`. **Never merge to `main` and never run `promote`** until a `Release:` message arrives in this thread.
   - Dispatch an independent non-author verifier on `claudeAgent/claude-haiku-5-5 effort=high` (`runtimeMode: "full-access"`). When Haiku is at its usage limit, or the Verifier's task fails on it, run the Verifier on `claude-code-200k/claude-sonnet-5-5 effort=high` at once, per poteto-mode's **Usage-limit fallback to Claude**. The Owner allows this switch. Never wait for the reset and never schedule a retry for it. Retire the limited Verifier's run (cancel, queue, archive) as that rule says, and name the model that ran in the evidence. The Verifier applies the full moved-head rule in `~/.claude/agents/verifier.md`. Ask the Owner nothing about a moved head. Resolve the repo's verification skill in order: `<repo>/.agents/skills/verify-*/SKILL.md`, `<repo>/.claude/skills/verify-*/SKILL.md`, then `~/.claude/skills/verify-<repo-name>/SKILL.md`. For browser/UI checks, use **Stagehand v3** (`/home/ram-laguitan/.local/share/meos-stagehand/stagehand-qa.cjs`, `deepseek-v4.1-flash`, never Playwright), always offloading Docker, dev servers, Chromium, and heavy test suites to a `vmpool` devbox via `vm-offload` whenever the repo has a boxes.dev project. Give the Verifier the issue URL. A `Person:` box or issue step that asks a member to look at or use their own page runs as that member, with the verify skill's member sign-in (Work Queue: `members-staging`, then `login-staging --as <email>`), and gets screenshots like any UI check. Only a step that needs the member's own judgment or a credential no sign-in gives (their Claude connector, their phone) stays unrun: it is a note, not an evidence entry. Record evidence with `meos job evidence --head <sha> --file <evidence.json>` when available, and post `PASS`, `PASS+NOTES`, or `FAIL` with real evidence on the PR.
4. **Gatekeeper (quiet on the Hub board):** Pstack's independent verifier verdict IS the Gatekeeper. The Gate is `confident` only when every required check about the change is proven at the head, a production migration included, and no hold below applies. Nothing else makes it `not-confident`: the verdict label alone (`PASS+NOTES`) and a note about a model never decide the result.
   - **Staging route: name what you gated.** Every Gate on the staging route passes `--pr <Staging PR number> --ship <the ship commit the Gatekeeper reviewed>` (promote's **Gate** defines the ship commit). A confident Gate without them ships nothing: the Runner asks this thread to run the Gate again. The Hub refuses `--pr` or `--ship` that no longer match the Staging PR: run the Gate again on its current ship commit. On the direct route, leave both out.
   - `confident`: the independent Verifier proved every required check for the change at the Gate head (evidence it carried across a moved `staging` head by its head rule counts), no P1 is open, no decision about the change is open, and no step that must come before the production merge needs a person:
     - Staging route: `meos job gate --result confident --reason "<concise evidence summary>" --pr <Staging PR number> --ship <the ship commit the Gatekeeper reviewed>`
     - Direct route: `meos job gate --result confident --reason "<concise evidence summary>"`
   - `not-confident`, when one of these holds:
     - a required check failed, is `cannot-prove`, or has no evidence at the head, an unverified production migration included;
     - a P1 is open (add `--p1-blocks` when it meets promote's rule);
     - a decision about the change is open;
     - a step that must come before the production merge needs a person, and the Job's issue does not name it (section 1): a `Person:` box for a risk the build added, or access that only a client has;
     - another hold that promote's Gate names under **Needs a person**, such as a production data change that cannot be undone, and the issue does not name it.

     - Staging route: `meos job gate --result not-confident --reason "<why>" --check "<one thing the Owner must do or confirm>" [--check "<the next thing>"]... [--p1-blocks] --pr <Staging PR number> --ship <the ship commit the Gatekeeper reviewed>`
     - Direct route: `meos job gate --result not-confident --reason "<why>" --check "<one thing the Owner must do or confirm>" [--check "<the next thing>"]... [--p1-blocks]`

     The Hub refuses a not-confident Gate, and a Gate with `--p1-blocks`, that has no `--check`. The checks are the Owner's list of work in the Hub, and he reads them before anything else. Write each one for him:
     - One act for each `--check`. Split a step that has several acts into several checks, in the order he does them.
     - Start with the act. When another person must act first, start with that person and the ask: `Ask Diona to grant <role> to <account>`. Put no message to her in the check. Only a question carries a ready-to-send message: ask for that step with `meos job ask --draft` (section 3) before you gate, and gate after the Owner answers.
     - Give the exact command or the link, so he needs no second page to know what to do.
     - No `Person:` label, no note of where the step came from (such as `Review on staging, Person box`), and no model name.
     - Never start a check with the word `Approve`. That word is the Hub's button, and the button ships the change. Start with `Ask`, `Run`, `Open`, `Confirm that` or `Accept that`.

     Each `--reason` is one plain sentence that says why the Gate waits, with no model name.
   - **Decide, then report.** The Factory makes its own calls, then shows them; the Owner course-corrects later. A choice an agent can make is never a reason and never a check: accept offline proof, accept a known gap that a filed issue already tracks, move a check that only works after production under **After production**, file a separate issue for a bug the change did not cause, pick between two reasonable fixes. Make the call, record it as a reason that starts with `Decided:` and says what and why in one sentence, and stay confident when nothing else holds. Never write a check that starts with "Accept", "Decide" or "Confirm that" for such a choice. The Owner reads the `Decided:` reasons in the Inbox and on the Job, and can Request changes or revert.

     In the Gate command, each such choice is one `--reason "Decided: <what and why>"`. This follows poteto-mode's **Never Block on the Human**.
   - These never make the Gate not-confident. Leave each one out of the Gate command: the Hub shows a Gate's checks as the Owner's list of work before he approves. The PR holds them, as an open box under **After production** or a line in the verdict comment:
     - a person step, approval or data change that the Job's issue names, such as a member checking their own page, a client approving a migration, or a migration that changes production data. The Owner approved it when he labeled the issue `ready` (section 1). A member's view that the Verifier proved signed in as that member is a passed check. A step it could not run moves to **After production** as an open box, even when the issue puts it before production;
     - a step under **After production** that the Release can safely come before: a deploy by hand, a config change, a look at production, a vendor ask. Decide when a step is due from the issue, the PR and the runbook. A step that production needs first is a pre-merge step, whatever heading it is under: move it to **Review on staging** and gate not-confident;
     - the Google sign-in smoke step, when the change cannot affect real Google sign-in;
     - the model that ran a review or the Verifier, a usage-limit fallback included;
     - a failure that also fails on the base without the change, or lint debt, when every required check is still proven. Keep it out of the evidence entries, which hold the required checks only: an entry that is not `pass` blocks the Merge.
   - Recording `meos job gate` moves the Job to `PR` quietly on the Factory Board (no Inbox/Telegram noise). After a `confident` Gate, settle this thread with `t3_thread_organize` (`action: "settle"`, no `threadId`). After a `not-confident` Gate, the Job waits in Needs you: snooze this thread as section 3 says. Then end your turn.
5. **Release turn (staging route ONLY, when a `Release:` message arrives later):**
   - Run the `promote` skill's "Release from a Job's thread" section for the single Staging PR named in the `Release:` message.
   - The message names a **Release id**. The Release owns the branch `release/<Release id>`: push its Production PR from that branch only. Run `meos job release check --id <Release id>` before you open the Production PR and again just before the production merge. Go on only when it prints `The Release runs`.
   - Report the outcome. Each command names `--id <Release id>`:
     - `meos job release synced --id <Release id>`
     - `meos job release reverted --id <Release id> --reason "<why>"`
     - `meos job release rebuild --id <Release id> --reason "<why>"`
     - `meos job release stopped --id <Release id> --reason "<what the Owner must do>" [--until <issue URL>] [--production <Production PR number>]`
   - **Stop.** Before you report `stopped`, close this Release's own Production PR when it is open and not merged. Then delete its branch `release/<Release id>` when `main` does not hold it. Add `--until <issue URL>` when the Release waits on the fix of one issue: the Runner starts the Release again when that issue closes. Add `--production <n>` only when this Release's Production PR already merged into `main`. A stop without `--until` waits for the Owner's next Approve.

## 3. Blockers (the ONLY time to alert the Hub Inbox)

**Needs you** holds only a Job that the Owner alone can unblock:
- a login, a secret or an access that no agent account has;
- an act that cannot be undone: deleting data or a resource, a force-push to a shared branch, a production data change the issue does not name;
- access that only a client has (Knowmad: Diona, section 1);
- an ambiguous requirement that the issue, its comments and the code do not settle, after you read them all.

Everything else is yours: pick the option the issue and the repo's conventions favour, write the choice and its reason in the PR body, and go on. At the Gate, the choice is a `Decided:` reason, never a check (section 2, step 4, **Decide, then report**). A push, a workflow change, a staging deploy you can run, a staging migration, a test seed and a choice between two valid designs never go to the Owner.

When a blocker holds:
- Ask via `meos job ask "<concise blocker summary and what you need>" --option "<A>" --option "<B>" --recommended 1` (never use `AskUserQuestion` in an unattended Factory thread), OR on a hard dead-end run `meos job stage failed --note "<reason>"`. The Owner may also answer in plain words instead of an option.
- When another person must act (Diona, for access only she has), add `--draft "<ready-to-send message in the Owner's voice>"`, with the exact command or link in it. The Inbox shows the draft under the question with a Copy button. Keep the message out of the question and out of every Gate `--check`:
  `meos job ask "Diona must grant <role> to <account> before <step>." --option "I asked her; go on when it works" --option "Stop the Job" --recommended 1 --draft "Hi Diona, could you grant <role> to <account>? <link or command>"`
- This posts a blocker alert in the Hub Inbox with a direct `Open in T3` link. Snooze this thread with `t3_thread_organize` (`action: "snooze"`, `snoozedUntil: "2099-12-31T00:00:00Z"`, no `threadId`), then stop and end the turn.
- When a message arrives in a snoozed thread (the Owner's words, an answer, a `Release:` message), first call `t3_thread_organize` with `action: "unsnooze"` and no `threadId`.
- The Owner answers in the Inbox or in this thread. When his answer is a message in this thread, run `meos job answered --text "<his whole words>"` before anything else. The Hub refuses every other `meos job` command with `answer-first` until you do. If the command exits 3, no message from him is after your question: stop and end the turn again. When his words are not one of the options, act on them, or answer his question and ask again.

## 4. No change needed

End the Job with no change, and ask the Owner nothing, in each of these cases. Decide it as early as you can. The Hub takes `meos job close` up to Verifying, while this attempt has no PR; with a PR, or in the PR Step, it refuses the close. When you find the case in Verifying and no PR is open, close the Job there. Do not report it as Failed: a Failed Job waits for the Owner. Do the case's steps on GitHub as the Owner, run `meos job close --reason "<one-line reason>"`, and end the turn.

- **Shipped, or a duplicate.** The fix is in production (on the default branch, in a direct-route repo), or another issue covers this issue's whole scope: comment the proof (the PR, the commit or the other issue), remove `ready` or `in-progress`, and close the issue.
- **Fixed on `staging`.** Comment the Staging PR's link, make sure that PR lists this issue, and replace `ready` or `in-progress` with `on-staging`. The issue stays open until production.
- **Tracker.** The issue only tracks sub-issues and has no Done-when of its own: comment its open sub-issues, and replace `ready` or `in-progress` with `planning`.

**Blocked.** An open issue blocks this one (section 1). Do not close the Job: a closed Job cannot start again. Leave the issue open and `ready`. When GitHub's Blocked by list on the issue does not show each blocker, comment once with the blocker links. Then run `meos job stage failed --note "blocked: waits for #<n>, #<n>"`, with at most 10 numbers and then `and <k> more`, and end the turn. The Owner's Retry starts the Job again after the blockers close.
