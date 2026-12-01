import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

let dataHome: string;
let project: string;

beforeEach(() => {
  dataHome = mkdtempSync(join(tmpdir(), "x-memory-data-"));
  project = mkdtempSync(join(tmpdir(), "x-memory-sim-"));
});

afterEach(() => {
  rmSync(dataHome, { recursive: true, force: true });
  rmSync(project, { recursive: true, force: true });
});

const CLI = join(import.meta.dir, "cli.ts");
const env = () => ({ ...process.env, XDG_DATA_HOME: dataHome });
const recordFlags = (what: string) => [
  "--what",
  what,
  "--why",
  "w",
  "--predict",
  "p",
  "--check",
  "c",
  "--model",
  "m",
];

function xMemory(...args: string[]) {
  const run = Bun.spawnSync(["bun", CLI, ...args, "--project", project], {
    env: env(),
  });
  return {
    exitCode: run.exitCode,
    stderr: run.stderr.toString(),
    stdout: run.stdout.toString().replaceAll(/\d{4}-\d{2}-\d{2}/g, "DATE"),
  };
}

async function xMemoryConcurrently(runs: string[][]) {
  const procs = runs.map((args) =>
    Bun.spawn(["bun", CLI, ...args, "--project", project], {
      env: env(),
      stderr: "pipe",
      stdout: "pipe",
    }),
  );
  return Promise.all(procs.map((p) => p.exited));
}

describe("x-memory SIM", () => {
  test("a problem opened, extended and observed reads back as one full history", () => {
    expect(
      xMemory(
        "record",
        "--new",
        "Premature completion",
        ...recordFlags("gate on tests"),
        "--file",
        "skill.md",
        "--harness",
        "omp",
      ).stdout,
    ).toContain("Recorded P1.1");
    expect(
      xMemory("record", "P1", ...recordFlags("gate on diff")).stdout,
    ).toContain("Recorded P1.2");
    expect(
      xMemory(
        "observe",
        "P1.2",
        "regressed",
        "blocked",
        "a",
        "doc-only",
        "edit",
      ).exitCode,
    ).toBe(0);

    expect(xMemory("query").stdout).toBe(
      `P1 Premature completion (opened DATE)
  P1.1 DATE m · omp
    what: gate on tests
    why: w
    files: skill.md
    predicted: p
    check: c
    observed: (none yet)
  P1.2 DATE m
    what: gate on diff
    why: w
    predicted: p
    check: c
    observed DATE regressed: blocked a doc-only edit
`,
    );
  });

  test("eight agents recording at once keep every problem and every attempt", async () => {
    const opened = await xMemoryConcurrently(
      Array.from({ length: 8 }, (_, i) => [
        "record",
        "--new",
        `Race ${i}`,
        ...recordFlags("w"),
      ]),
    );
    const extended = await xMemoryConcurrently(
      Array.from({ length: 8 }, (_, i) => [
        "record",
        "P1",
        ...recordFlags(`attempt ${i}`),
      ]),
    );

    expect([...opened, ...extended].every((code) => code === 0)).toBe(true);
    const output = xMemory("query").stdout;
    expect(output.match(/^P\d+ Race/gm)).toHaveLength(8);
    expect(output).toContain("P1.9 ");
  }, 30_000);

  test("an observation on a global id lands on the global attempt even when a project id matches", () => {
    xMemory(
      "record",
      "--new",
      "Project problem",
      ...recordFlags("project edit"),
    );
    xMemory(
      "record",
      "--new",
      "Global problem",
      "--scope",
      "global",
      ...recordFlags("global edit"),
    );

    expect(xMemory("observe", "G1.1", "fixed", "seen globally").exitCode).toBe(
      0,
    );

    const output = xMemory("query").stdout;
    expect(output).toContain("G1 Global problem");
    expect(output).toMatch(
      /global edit[\s\S]*observed DATE fixed: seen globally/,
    );
    expect(output).toMatch(
      /project edit[\s\S]*observed: \(none yet\)[\s\S]*G1/,
    );
  });

  test("a record made in a worktree lands in the main checkout's memory", () => {
    const git = (cwd: string, ...args: string[]) =>
      Bun.spawnSync(
        [
          "git",
          "-c",
          "commit.gpgsign=false",
          "-c",
          "user.email=t@t",
          "-c",
          "user.name=t",
          ...args,
        ],
        {
          cwd,
          env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null" },
        },
      );
    git(project, "init", "-q");
    git(project, "commit", "-q", "--allow-empty", "-m", "init");
    const worktree = `${project}.feature`;
    git(project, "worktree", "add", "-q", worktree, "-b", "feature");
    try {
      const run = Bun.spawnSync(
        [
          "bun",
          CLI,
          "record",
          "--new",
          "Worktree edit",
          ...recordFlags("w"),
          "--project",
          worktree,
        ],
        {
          env: env(),
        },
      );

      expect(run.exitCode).toBe(0);
      expect(existsSync(join(project, ".agents/x-memory/sim.db"))).toBe(true);
      expect(existsSync(join(worktree, ".agents"))).toBe(false);
    } finally {
      rmSync(worktree, { recursive: true, force: true });
    }
  });

  test("recording onto an unknown problem id fails and writes no attempt", () => {
    const result = xMemory("record", "P7", ...recordFlags("ghost edit"));

    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain("No problem P7");
    expect(xMemory("query").stdout).toBe("No SIM entry found.\n");
  });

  test("a mistyped --project fails instead of opening a fresh memory there", () => {
    const missing = `${project}-typo`;
    const run = Bun.spawnSync(
      [
        "bun",
        CLI,
        "record",
        "--new",
        "Split memory",
        ...recordFlags("w"),
        "--project",
        missing,
      ],
      { env: env() },
    );

    expect(run.exitCode).toBe(1);
    expect(run.stderr.toString()).toContain("does not exist");
    expect(existsSync(missing)).toBe(false);
  });

  test("--new with an existing name in another case points to that problem instead of opening a twin", () => {
    xMemory("record", "--new", "race test", ...recordFlags("first"));

    const twin = xMemory(
      "record",
      "--new",
      "  Race Test ",
      ...recordFlags("second"),
    );

    expect(twin.exitCode).toBe(1);
    expect(twin.stderr).toContain("Problem P1 already has that name");
    expect(xMemory("query").stdout.match(/^P\d+ /gm)).toEqual(["P1 "]);
  });

  test("a bare name is refused: opening a problem takes --new", () => {
    const result = xMemory(
      "record",
      "Premature completion",
      ...recordFlags("w"),
    );

    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain("is not a problem id");
  });

  test("recording without a check plan fails and writes nothing", () => {
    const result = xMemory(
      "record",
      "--new",
      "Unchecked",
      "--what",
      "w",
      "--why",
      "w",
      "--predict",
      "p",
      "--model",
      "m",
    );

    expect(result.exitCode).toBe(1);
    expect(existsSync(join(project, ".agents/x-memory/sim.db"))).toBe(false);
  });

  test("observing an unknown attempt or with an unknown verdict fails and adds no observation", () => {
    xMemory(
      "record",
      "--new",
      "Premature completion",
      ...recordFlags("gate on tests"),
    );

    expect(xMemory("observe", "P1.2", "fixed", "e").stderr).toContain(
      "No attempt P1.2",
    );
    expect(xMemory("observe", "P1.1", "maybe", "e").exitCode).toBe(1);
    expect(xMemory("query").stdout).toContain("observed: (none yet)");
  });

  test("a search returns only matching problems from both scopes unless one is named", () => {
    xMemory(
      "record",
      "--new",
      "Stale index trusted",
      ...recordFlags("reindex first"),
    );
    xMemory(
      "record",
      "--new",
      "Lost rationale",
      "--scope",
      "global",
      ...recordFlags("keep the why"),
    );

    expect(xMemory("query", "index").stdout).toStartWith(
      "P1 Stale index trusted",
    );
    expect(xMemory("query", "keep", "why").stdout).toStartWith(
      "G1 Lost rationale",
    );
    expect(xMemory("query", "checkPlan").stdout).toBe("No SIM entry found.\n");
    expect(xMemory("query", "--scope", "global").stdout).not.toContain("P1");
    expect(xMemory("query", "nothing-like-this").stdout).toBe(
      "No SIM entry found.\n",
    );
  });
});
