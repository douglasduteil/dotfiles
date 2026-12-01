import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";

const MODES = ["Analyse", "Do", "Probe"] as const;
const STATUSES = ["merged", "pending", "pruned", "trying"] as const;
const MAX_LINES = 150;
const NEAR = 0.6;
const STOP = new Set(
  "a an and are as at be by can each every for from how in into is it its more most no not of on one or over than that the this to two under what when who with".split(
    " ",
  ),
);

const stems = (text: string) =>
  new Set(
    (text.toLowerCase().match(/[a-z]+/g) ?? [])
      .filter((word) => word.length > 2 && !STOP.has(word))
      .map((word) => word.replace(/(ing|ed|es|s)$/, "")),
  );

/** The share of `claim`'s words that `other` also holds. */
const overlap = (claim: string, other: string) => {
  const own = stems(claim);
  const theirs = stems(other);
  if (own.size === 0) return 0;
  return [...own].filter((word) => theirs.has(word)).length / own.size;
};

const HEAD = /^\s*- \[(\w+) · (\w+)\] \*\*([\d.]+) (.+?)\*\*:?(.*)$/;
const ITEM = /^\s*- /;

type Node = {
  readonly body: string;
  readonly claim: string;
  readonly mode: string;
  readonly n: string;
  readonly status: string;
};

const nodes_of = (lines: readonly string[]) => {
  const found: Node[] = [];
  let open: { head: RegExpExecArray; rest: string[] } | null = null;
  const close = () => {
    if (!open) return;
    const [, status = "", mode = "", n = "", claim = "", first = ""] =
      open.head;
    found.push({
      body: [first, ...open.rest].join(" ").trim(),
      claim,
      mode,
      n,
      status,
    });
    open = null;
  };
  for (const line of lines) {
    if (ITEM.test(line) || line.startsWith("#")) close();
    const head = HEAD.exec(line);
    if (head) open = { head, rest: [] };
    else if (open && line.trim() !== "") open.rest.push(line.trim());
  }
  close();
  return found;
};

const frontier_of = (lines: readonly string[]) => {
  const start = lines.indexOf("## Frontier");
  if (start === -1) return null;
  const end = lines.findIndex((line, at) => at > start && line.startsWith("#"));
  return lines
    .slice(start + 1, end === -1 ? undefined : end)
    .map((line) => /^\d+\. ([\d.]+)\b/.exec(line)?.[1])
    .filter((n) => n !== undefined);
};

/** Every way an x-arbor tree breaks the format; empty when it holds. */
export const tree_faults = ({
  has_commit,
  has_file,
  text,
}: {
  has_commit: (hash: string) => boolean;
  has_file: (path: string) => boolean;
  text: string;
}): readonly string[] => {
  const lines = text.trimEnd().split("\n");
  const nodes = nodes_of(lines);
  const numbers = new Set(nodes.map((node) => node.n));
  const faults: string[] = [];
  if (lines.length > MAX_LINES)
    faults.push(`${lines.length} lines, over ${MAX_LINES}`);
  lines.forEach((line, at) => {
    if (/^\s*- \[/.test(line) && !HEAD.test(line))
      faults.push(
        `line ${at + 1}: a node whose **n claim** is not on one line`,
      );
  });
  const claims = new Map<string, string>();
  for (const node of nodes) {
    const at = `node ${node.n}`;
    if (!(STATUSES as readonly string[]).includes(node.status))
      faults.push(`${at}: status ${node.status}`);
    if (!(MODES as readonly string[]).includes(node.mode))
      faults.push(`${at}: mode ${node.mode}`);
    if (
      (node.status === "pending" || node.status === "trying") &&
      !/\bPredict:/.test(node.body)
    )
      faults.push(`${at}: open without a prediction`);
    const parent = node.n.split(".").slice(0, -1).join(".");
    if (parent && !numbers.has(parent))
      faults.push(`${at}: no parent ${parent}`);
    const claim = node.claim.toLowerCase();
    const twin = claims.get(claim);
    if (twin) faults.push(`${at}: same claim as node ${twin}`);
    claims.set(claim, node.n);
    if (node.status === "merged" || node.status === "pruned") {
      if (!/\bref\b/.test(node.body)) faults.push(`${at}: settled without ref`);
      if (
        node.body.replace(/\(said[^)]*\)|\(ref[^)]*\)/g, "").trim().length < 20
      )
        faults.push(`${at}: settled without insight`);
    }
    if (
      node.mode === "Analyse" &&
      (node.status === "merged" || node.status === "pruned")
    ) {
      const pages = [...node.body.matchAll(/\]\(([^)\s#]+\.md)(?:#[^)]*)?\)/g)]
        .map((match) => match[1])
        .filter((page) => page !== undefined && !/^[a-z][a-z\d+.-]*:/i.test(page));
      if (pages.length === 0)
        faults.push(`${at}: settled Analyse without a link to its evidence page`);
      for (const page of pages)
        if (!has_file(page)) faults.push(`${at}: evidence page ${page} missing`);
    }
    const refs = /\bref ([^)]+)\)/.exec(node.body)?.[1] ?? "";
    if (refs.startsWith("#")) continue;
    for (const part of refs.split(/,\s*/)) {
      const hash = /^([0-9a-f]{7,40})$/.exec(part.trim())?.[1];
      if (hash && !has_commit(hash))
        faults.push(`${at}: ref ${hash} not in git`);
    }
  }
  const merged = nodes.filter((node) => node.status === "merged");
  for (const node of nodes) {
    if (node.status !== "pending" && node.status !== "trying") continue;
    for (const twin of merged)
      if (
        !node.n.startsWith(`${twin.n}.`) &&
        overlap(node.claim, `${twin.claim} ${twin.body}`) >= NEAR &&
        !new RegExp(`differs from ${twin.n}\\b`).test(node.body)
      )
        faults.push(
          `node ${node.n}: claims like merged node ${twin.n}; answer from it, or say "differs from ${twin.n}: …"`,
        );
  }
  const frontier = frontier_of(lines);
  if (!frontier) return [...faults, "no ## Frontier"];
  const pending = nodes.filter((node) => node.status === "pending");
  for (const n of frontier)
    if (!pending.some((node) => node.n === n))
      faults.push(`frontier ${n}: not a pending node`);
  for (const node of pending)
    if (!frontier.includes(node.n))
      faults.push(`node ${node.n}: pending, missing from the frontier`);
  return faults;
};

if (import.meta.main) {
  const path = resolve(Bun.argv[2] ?? ".agents/x-arbor/tree.md");
  const has_commit = (hash: string) =>
    Bun.spawnSync(["git", "cat-file", "-e", `${hash}^{commit}`], {
      cwd: dirname(path),
    }).exitCode === 0;
  const has_file = (page: string) => existsSync(resolve(dirname(path), page));
  const faults = tree_faults({
    has_commit,
    has_file,
    text: await Bun.file(path).text(),
  });
  for (const fault of faults) console.log(fault);
  process.exit(faults.length === 0 ? 0 : 1);
}
