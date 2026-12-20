# Upgrade the MEOS fork of t3-pstack

Use the `ramlaguitan1/t3-pstack` release in T3 Code. Keep the launch settings [inside T3](SETUP.md#provider-settings). Standalone Codex and Claude sessions must stay free of the plugin. A disabled Codex marketplace row is normal.

## Files to preserve

| File | What to check after a merge |
| --- | --- |
| `$XDG_CONFIG_HOME/t3-pstack/models.md` or `~/.config/t3-pstack/models.md` | Each machine has one model sheet. It maps roles to provider instances, models, and exact options. |
| [Model defaults](../plugins/pstack/models.json) | Only missing roles use the generated defaults at dispatch. Preserve the sheet across updates. |
| [Poteto Mode](../plugins/pstack/skills/poteto-mode/SKILL.md#subagents) | Keep the Owner's lead, separate Astra planning, role selection, and fresh children after quota failures. |
| [Astra reference](../plugins/pstack/skills/poteto-mode/references/astra.md) | Keep instruction tuning, task briefs, replay, effort comparison, and repeated mistakes here. Load it only on demand. |
| [Factory](../plugins/pstack/skills/meos-factory/SKILL.md) and [Shipping](../plugins/pstack/skills/poteto-mode/playbooks/shipping.md) | Keep the Hub lead, review rules, fresh non-author verification, and existing release gates. |
| [Fork registry](../tools/forks.json) | Keep the Poteto Mode and Shipping entries. Factory and the Astra reference have no upstream counterpart. Leave them out of this registry. |
| [Routing checks](../tests/meos-routing.test.mjs) | Check the instructions outside the generated Models section for lost rules and conflicting targets. |

The [Astra project](https://github.com/51bodila/101-percent-of-astra-6.3) inspired the brief and replay procedures. This fork adds no Astra installer, profile, session hook, or separate skill catalog.

## Merge and check upstream changes

1. Record the working fork tag and save the current model sheet outside the checkout. Keep any local instruction changes with that backup.
2. Merge the chosen `chhoumann/t3-pstack` tag into a fork update branch. Inspect every file above, even after a clean merge. For changes to the Cursor pin, follow the [sync procedure](../CONTRIBUTING.md#running-a-sync).
3. Update `VERSION` and [CHANGES.md](../CHANGES.md). Run the checks below at the repository root with Bun 1.4.4. On Dell in local mode, prefix each test command with `heavy-slot`.
4. Review the generated manifests and the diff. If a routing check fails, compare the instructions with the sheet before changing the test.

```sh
bun tools/generate.mjs
bun tools/generate.mjs --check
bun test tests/meos-routing.test.mjs tests/models.test.mjs tests/skill-references.test.mjs
bun test tests/ --timeout 30000
git diff --check
```

## Publish the fork tag

Follow the [release procedure](../CONTRIBUTING.md#releasing) in `ramlaguitan1/t3-pstack`. After checks pass and the approved change merges, verify the merge commit against the reviewed tree. Create a lightweight tag on that commit. An annotated tag can make Codex reinstall the same plugin at startup.

Before installation, run `git ls-remote origin "refs/tags/v$(cat VERSION)"` from the merged checkout. The returned SHA must equal the merge commit. If the tag exists at another commit, stop and investigate. Never move a published tag.

## Check a released build

After the fork tag exists, run these commands from your home directory on each T3 machine. Replace the tag for later releases. Keep the same source for both commands.

```sh
release=github:ramlaguitan1/t3-pstack#v3.0.0-meos.2
npx -y "$release" update --source ramlaguitan1/t3-pstack
npx -y "$release" doctor --source ramlaguitan1/t3-pstack
```

Resolve any setup warning using the [setup guide](SETUP.md). Compare the sheet with the backup. A setup rerun can recalculate effort from the budget. Review the proposed changes before accepting them.

Restart the provider servers. In a fresh T3 thread, check the loaded version and sheet. Compare the dispatch ledger and actual child targets with these cases. Check a separate standalone session for unexpected Pstack instructions.

- Planning runs separately on Astra at `xhigh`. Implementation keeps the matching code role's effort. UI work also loads `ui-craft`.
- Routine work and independent verification use `swarm workers`. The verifier starts fresh and did not write the change.
- A single adversarial review uses Fable 5.2. A cross-family review runs every `interrogate reviewers` entry. Arena keeps its own runners and cross-vendor judge.
- Simulate a quota failure. Check that the old worker stops before its replacement resumes the work. Both existing threads keep their models.

## Check local Codex settings

On Dell and M1, the harness sync links `~/.codex/AGENTS.md` to `~/.claude/CLAUDE.md`. Keep shared policy there. Keep Astra procedures in the plugin reference. The Astra installer writes through this link, so skip it.

Check the Codex skill list for duplicate names after each sync. Compare the paths and contents first. Move stale `.pre-sync` directories or redundant local copies outside skill discovery. Preserve the originals and the active links. On Dell, check `ardia`, `cua-driver`, `impeccable`, and `treg`. On M1, check `ardia` and `cua-driver`.

The optional local `~/.codex/astra.config.toml` selects `gpt-6.3-astra` at `medium` for `codex -p astra`. It does not select T3 workers. Preserve each machine's model sheet and base Codex settings.

## Roll back

Set `release` to the previous working fork tag, for example `github:ramlaguitan1/t3-pstack#v3.0.0-meos.1`. Repeat the two pinned commands. Restore the saved sheet and any local overrides that the earlier version needs. Restart provider servers and check the restored routing against the saved settings. If you used a local checkout as the source, use that saved revision with the same local `--source` path instead.
