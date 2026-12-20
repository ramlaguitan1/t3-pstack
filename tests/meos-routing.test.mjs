import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

function skillText(path) {
  return readFileSync(new URL(`../plugins/pstack/skills/${path}`, import.meta.url), "utf8");
}

// The generated Models section contains defaults. Check the instructions that consume them.
const routing = skillText("poteto-mode/SKILL.md").split("\n## Models\n")[0];
const factory = skillText("meos-factory/SKILL.md");
const shipping = skillText("poteto-mode/playbooks/shipping.md");

test("MEOS keeps the Owner's thread and delegates planning separately from implementation", () => {
  expect(routing).toMatch(/lead.*Owner.*model/i);
  expect(routing).toMatch(/architecture or planning.*codex\/gpt-6\.3-astra reasoningEffort=xhigh/i);
  expect(routing).toMatch(/model sheet.*effort unchanged/i);
  expect(routing).toMatch(/never change an existing thread.*unless the Owner asks/i);
  expect(factory).toMatch(/keep the lead model.*Hub/i);
  for (const text of [routing, factory]) {
    expect(text).toContain("ui-craft");
    expect(text).toMatch(/matching code role/i);
  }
});

test("quota recovery starts a new worker without changing any existing thread", () => {
  expect(routing).toMatch(/fresh `delegate_task`.*fallback/i);
  expect(routing).toMatch(/task_cancel.*hasPendingChildRuns/);
  expect(routing + factory + shipping).not.toMatch(/t3_thread_configure|switch in place|raise any other role|for lead threads/i);
});

test("manual, Factory and Shipping checks require fresh non-author swarm workers", () => {
  for (const text of [routing, factory, shipping]) {
    expect(text).toMatch(/fresh non-author verifier.*`swarm workers`/i);
    expect(text).not.toMatch(/claude-(?:haiku|sonnet|opus)-\d|claude-(?:code-200k|ui-300k)\//);
  }
});

test("reviewers use their own panel and Arena keeps its vendor rule", () => {
  for (const text of [routing, factory]) expect(text).toMatch(/every.*`interrogate reviewers`/i);
  expect(routing).toMatch(/single adversarial review.*Fable 5\.2/i);
  expect(routing).toMatch(/`arena cross-judge pool`.*vendor/i);
  expect(routing).toContain("BLOCKED: independent review");
});

test("Astra guidance stays in a linked reference outside the skill catalog", () => {
  expect(routing).toMatch(/Astra tasks and briefs.*outcome.*paths.*constraints.*proof/i);
  expect(routing).toContain("(references/astra.md)");
  expect(skillText("poteto-mode/references/astra.md")).toContain("## Replay");
});
