# Tune Astra in T3

Use this reference on demand. Keep the current playbook, review gates, and [dispatch rules](../SKILL.md#subagents).

## Trim instructions

Trace a real failure to the instructions the thread received. Check the shared rules, repo rules, skill, and task together. Save the original diff or a backup before changing anything in scope.

Keep commands, access limits, project terms, required output formats, and acceptance checks. Find repeated advice or a rule that made the agent choose the wrong action. Change one rule at its source. Move rare procedures behind a link. Replay the task before keeping the edit.

## Write a task brief

After the required worker and persona pointers, give the result the user can observe. Point to the relevant paths and state what must stay unchanged. Name a check and its expected result. Leave implementation choices open unless the task requires one.

> Keep the selected thread model when a worker reaches quota. Change only the fallback in the specified Poteto Mode file. Preserve the worker's edits. In a simulated quota failure, show a fresh child and no change to either existing thread.

For a real dispatch, supply absolute paths. Check the repo for missing facts before asking the Owner.

## Replay a task

1. Choose a past failure and a nearby case that already works. Remove private data and replace external writes with fixtures.
2. Define pass conditions before the run. For dispatch changes, include a task that should delegate and one that should stay in-thread.
3. Run each prompt in fresh T3 sessions at the same base with the same tools, model, effort, and inputs. Change only the candidate instruction. Confirm which version each session loaded.
4. Compare the tool calls, targets, diffs, and proof against the pass conditions. Record the revision, changed rule, and outcomes. Repeat close or inconsistent results. If you cannot replay, mark the effect unverified.
5. Restore the previous rule if a required check regresses. Keep a change only when the evidence supports it.

## Compare effort

First correct a missing constraint or proof step. For an authorized effort comparison, vary only effort across fresh trials. Compare passed checks, elapsed time, and cost when available. Do not infer cost from time. Report the tradeoff to the Owner. Keep the sheet and existing threads unchanged during the comparison.

## Investigate a repeated mistake

Find two runs with the same failure. Identify the first wrong decision they share. Prefer a regression test when a command can detect it. Otherwise correct one instruction at the narrowest shared scope. Replay both failures and a working case. Keep one-off details in the task report.
