import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

function skillText(path) {
  return readFileSync(new URL(`../plugins/pstack/skills/${path}`, import.meta.url), "utf8");
}

const routingBeforeModels = skillText("poteto-mode/SKILL.md").split("\n## Models\n")[0];
const factory = skillText("meos-factory/SKILL.md");
const shipping = skillText("poteto-mode/playbooks/shipping.md");

test("MEOS keeps the Owner's thread and delegates planning separately from implementation", () => {
  expect(routingBeforeModels).toMatch(/lead.*Owner.*model/i);
  expect(routingBeforeModels).toMatch(/architecture or planning.*codex\/gpt-6\.3-astra reasoningEffort=xhigh/i);
  expect(routingBeforeModels).toMatch(/model sheet.*effort unchanged/i);
  expect(routingBeforeModels).toMatch(/never change an existing thread.*unless the Owner asks/i);
  expect(factory).toMatch(/keep the lead model.*Hub/i);
  for (const text of [routingBeforeModels, factory]) {
    expect(text).toContain("ui-craft");
    expect(text).toMatch(/matching code role/i);
  }
});

test("quota recovery starts a new worker without changing any existing thread", () => {
  expect(routingBeforeModels).toMatch(/fresh `delegate_task`.*fallback/i);
  expect(routingBeforeModels).toMatch(/task_cancel.*hasPendingChildRuns/);
  expect(routingBeforeModels + factory + shipping).not.toMatch(/t3_thread_configure|switch in place|raise any other role|for lead threads/i);
});

test("manual, Factory and Shipping checks require fresh non-author swarm workers", () => {
  for (const text of [routingBeforeModels, factory, shipping]) {
    expect(text).toMatch(/fresh non-author verifier.*`swarm workers`/i);
    expect(text).not.toMatch(/claude-(?:haiku|sonnet|opus)-\d|claude-(?:code-200k|ui-300k)\//);
  }
});

test("reviewers use their own panel and Arena keeps its vendor rule", () => {
  for (const text of [routingBeforeModels, factory]) expect(text).toMatch(/every.*`interrogate reviewers`/i);
  expect(routingBeforeModels).toMatch(/single adversarial review.*Fable 5\.2/i);
  expect(routingBeforeModels).toMatch(/`arena cross-judge pool`.*vendor/i);
  expect(routingBeforeModels).toContain("BLOCKED: independent review");
});

test("Astra guidance stays in a linked reference outside the skill catalog", () => {
  expect(routingBeforeModels).toMatch(/Astra tasks and briefs.*outcome.*paths.*constraints.*proof/i);
  expect(routingBeforeModels).toContain("(references/astra.md)");
  expect(skillText("poteto-mode/references/astra.md")).toContain("## Replay");
});
