import { expect, test } from "bun:test";
import { tree_faults } from "./tree.ts";

test("a tree's broken nodes and frontier are each named", () => {
  const text = [
    "# Tree",
    "",
    "## Frontier",
    "",
    "1. 2",
    "2. 9",
    "",
    "## Nodes",
    "",
    "- [merged · Probe] **1 A claim**: (ref abc1234)",
    "- [pending · Fix] **2 Another claim**: none yet.",
    "  - [pending · Do] **3.1 A child**: Predict: the tests pass.",
    "- [pruned · Do] **4 a claim**: long enough to read as an insight here. (ref deadbee)",
  ].join("\n");
  expect(tree_faults({ has_commit: () => false, has_file: () => true, text })).toEqual([
    "node 1: settled without insight",
    "node 1: ref abc1234 not in git",
    "node 2: mode Fix",
    "node 2: open without a prediction",
    "node 3.1: no parent 3",
    "node 4: same claim as node 1",
    "node 4: ref deadbee not in git",
    "frontier 9: not a pending node",
    "node 3.1: pending, missing from the frontier",
  ]);
});

test("an open node claiming what a merged node holds is named unless it says how it differs", () => {
  const merged =
    "- [merged · Probe] **1 A firing item reads at a glance**: it pops big at the top left. (ref #1 abc1234)";
  const tree = (claim: string, body: string) =>
    [
      "## Frontier",
      "",
      "1. 2",
      "",
      merged,
      `- [pending · Probe] **2 ${claim}**: ${body} Predict: the owner keeps it.`,
    ].join("\n");
  const faults = (claim: string, body = "") =>
    tree_faults({ has_commit: () => true, has_file: () => true, text: tree(claim, body) });
  expect(faults("Item pops are more prominent")).toEqual([
    'node 2: claims like merged node 1; answer from it, or say "differs from 1: …"',
  ]);
  expect(
    faults("Item pops are more prominent", "differs from 1: it wiggles."),
  ).toEqual([]);
  expect(faults("A recruit below zero fame comes flawed")).toEqual([]);
});

test("a node whose bold claim wraps onto a second line is named, not skipped", () => {
  const text = [
    "## Frontier",
    "",
    "- [pending · Do] **2 A claim that wraps",
    "  onto the next line**: Predict: the tests pass.",
  ].join("\n");
  expect(tree_faults({ has_commit: () => true, has_file: () => true, text })).toEqual([
    "line 3: a node whose **n claim** is not on one line",
  ]);
});

test("a settled Analyse names a missing or absent evidence page", () => {
  const text = [
    "## Frontier",
    "",
    "- [merged · Analyse] **1 Runs end on floor three**: measured on fresh seeds. (ref abc1234)",
    "- [pruned · Analyse] **2 Attrition ends the runs**: refuted, see [walk](evidence/walk.md). (ref abc1234)",
    "- [merged · Analyse] **3 Clashes end the runs**: confirmed, see [clash](evidence/clash.md#seeds). (ref abc1234)",
    "- [merged · Analyse] **4 Doors end the runs**: confirmed, see [clash](evidence/clash.md) and [spec](https://example.com/README.md). (ref abc1234)",
  ].join("\n");
  expect(
    tree_faults({
      has_commit: () => true,
      has_file: (page) => page === "evidence/clash.md",
      text,
    }),
  ).toEqual([
    "node 1: settled Analyse without a link to its evidence page",
    "node 2: evidence page evidence/walk.md missing",
  ]);
});
