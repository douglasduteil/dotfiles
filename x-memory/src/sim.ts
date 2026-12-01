import { Database } from "bun:sqlite";
import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import * as z from "zod";
import { globalSimDbPath, resolveMainCheckoutRoot, simDbPath } from "./project";
import type { Scope } from "./reducer";

export const Verdict = z.enum(["fixed", "missed", "regressed"]);
export type Verdict = z.infer<typeof Verdict>;

const PREFIX = { global: "G", project: "P" } as const satisfies Record<
  Scope,
  string
>;

export interface Observation {
  date: string;
  evidence: string;
  model: string | null;
  verdict: Verdict;
}

export interface Attempt {
  checkPlan: string;
  date: string;
  files: string[];
  harness: string | null;
  model: string;
  observations: Observation[];
  predicted: string;
  what: string;
  why: string;
}

export interface Problem {
  attempts: Attempt[];
  id: string;
  name: string;
  opened: string;
}

export type SimRef = { problem: number; scope: Scope; seq?: number };

export function parseSimRef(ref: string): SimRef | null {
  const match = /^([PG])(\d+)(?:\.(\d+))?$/.exec(ref);
  if (!match) return null;
  return {
    problem: Number(match[2]),
    scope: match[1] === "G" ? "global" : "project",
    ...(match[3] ? { seq: Number(match[3]) } : {}),
  };
}

export async function simDbPathFor(cwd: string, scope: Scope): Promise<string> {
  return scope === "global"
    ? globalSimDbPath()
    : simDbPath(await resolveMainCheckoutRoot(cwd));
}

export function openSim(path: string): Database {
  mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path, { create: true });
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS problems (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      opened TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS attempts (
      problem_id INTEGER NOT NULL REFERENCES problems(id),
      seq INTEGER NOT NULL,
      check_plan TEXT NOT NULL,
      date TEXT NOT NULL,
      files TEXT NOT NULL,
      harness TEXT,
      model TEXT NOT NULL,
      predicted TEXT NOT NULL,
      what TEXT NOT NULL,
      why TEXT NOT NULL,
      PRIMARY KEY (problem_id, seq)
    );
    CREATE TABLE IF NOT EXISTS observations (
      problem_id INTEGER NOT NULL,
      seq INTEGER NOT NULL,
      date TEXT NOT NULL,
      evidence TEXT NOT NULL,
      model TEXT,
      verdict TEXT NOT NULL,
      FOREIGN KEY (problem_id, seq) REFERENCES attempts(problem_id, seq)
    );
  `);
  return db;
}

interface ProblemRow {
  id: number;
  name: string;
  opened: string;
}

interface AttemptRow {
  check_plan: string;
  date: string;
  files: string;
  harness: string | null;
  model: string;
  predicted: string;
  problem_id: number;
  seq: number;
  what: string;
  why: string;
}

interface ObservationRow extends Observation {
  problem_id: number;
  seq: number;
}

export function loadProblems(path: string, scope: Scope): Problem[] {
  if (!existsSync(path)) return [];
  const db = openSim(path);
  try {
    const attempts = db
      .query<AttemptRow, []>("SELECT * FROM attempts ORDER BY problem_id, seq")
      .all();
    const observations = db
      .query<ObservationRow, []>("SELECT * FROM observations ORDER BY rowid")
      .all()
      .map((o) => ({ ...o, verdict: Verdict.parse(o.verdict) }));
    return db
      .query<ProblemRow, []>("SELECT * FROM problems ORDER BY id")
      .all()
      .map((p) => ({
        attempts: attempts
          .filter((a) => a.problem_id === p.id)
          .map((a) => ({
            checkPlan: a.check_plan,
            date: a.date,
            files: a.files ? a.files.split("\n") : [],
            harness: a.harness,
            model: a.model,
            observations: observations
              .filter((o) => o.problem_id === p.id && o.seq === a.seq)
              .map(({ date, evidence, model, verdict }) => ({
                date,
                evidence,
                model,
                verdict,
              })),
            predicted: a.predicted,
            what: a.what,
            why: a.why,
          })),
        id: `${PREFIX[scope]}${p.id}`,
        name: p.name,
        opened: p.opened,
      }));
  } finally {
    db.close();
  }
}

export interface AttemptInput {
  checkPlan: string;
  date: string;
  files: string[];
  harness?: string;
  model: string;
  predicted: string;
  problem: { kind: "existing"; id: number } | { kind: "new"; name: string };
  what: string;
  why: string;
}

export function recordAttempt(
  path: string,
  { problem, ...attempt }: AttemptInput,
):
  | { kind: "recorded"; problem: number; seq: number }
  | { kind: "problem_not_found" }
  | { kind: "problem_name_taken"; problem: number } {
  const db = openSim(path);
  try {
    return db
      .transaction(() => {
        if (problem.kind === "new") {
          const taken = db
            .query<{ id: number }, [string]>(
              "SELECT id FROM problems WHERE lower(name) = lower(?)",
            )
            .get(problem.name.trim());
          if (taken)
            return { kind: "problem_name_taken", problem: taken.id } as const;
        }
        const problemId =
          problem.kind === "new"
            ? Number(
                db
                  .query("INSERT INTO problems (name, opened) VALUES (?, ?)")
                  .run(problem.name.trim(), attempt.date).lastInsertRowid,
              )
            : db
                .query<{ id: number }, [number]>(
                  "SELECT id FROM problems WHERE id = ?",
                )
                .get(problem.id)?.id;
        if (problemId === undefined)
          return { kind: "problem_not_found" } as const;
        const { seq } = db
          .query<{ seq: number }, [number]>(
            "SELECT COALESCE(MAX(seq), 0) + 1 AS seq FROM attempts WHERE problem_id = ?",
          )
          .get(problemId) ?? { seq: 1 };
        db.query(
          `INSERT INTO attempts (problem_id, seq, check_plan, date, files, harness, model, predicted, what, why)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          problemId,
          seq,
          attempt.checkPlan,
          attempt.date,
          attempt.files.join("\n"),
          attempt.harness ?? null,
          attempt.model,
          attempt.predicted,
          attempt.what,
          attempt.why,
        );
        return { kind: "recorded", problem: problemId, seq } as const;
      })
      .immediate();
  } finally {
    db.close();
  }
}

export interface ObservationInput {
  date: string;
  evidence: string;
  model?: string;
  problem: number;
  seq: number;
  verdict: Verdict;
}

export function observeAttempt(
  path: string,
  input: ObservationInput,
): { kind: "observed" } | { kind: "attempt_not_found" } {
  if (!existsSync(path)) return { kind: "attempt_not_found" };
  const db = openSim(path);
  try {
    return db
      .transaction(() => {
        const found = db
          .query<{ seq: number }, [number, number]>(
            "SELECT seq FROM attempts WHERE problem_id = ? AND seq = ?",
          )
          .get(input.problem, input.seq);
        if (!found) return { kind: "attempt_not_found" } as const;
        db.query(
          "INSERT INTO observations (problem_id, seq, date, evidence, model, verdict) VALUES (?, ?, ?, ?, ?, ?)",
        ).run(
          input.problem,
          input.seq,
          input.date,
          input.evidence,
          input.model ?? null,
          input.verdict,
        );
        return { kind: "observed" } as const;
      })
      .immediate();
  } finally {
    db.close();
  }
}

const searchableValues = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : value !== null && typeof value === "object"
      ? Object.values(value).flatMap(searchableValues)
      : [];

export function searchSim(problems: Problem[], search: string): Problem[] {
  const terms = search.toLowerCase().split(/\s+/).filter(Boolean);
  return problems.filter((p) => {
    const text = searchableValues(p).join("\n").toLowerCase();
    return terms.every((t) => text.includes(t));
  });
}

export function formatProblem(problem: Problem): string {
  const lines = [`${problem.id} ${problem.name} (opened ${problem.opened})`];
  problem.attempts.forEach((a, i) => {
    lines.push(
      `  ${problem.id}.${i + 1} ${a.date} ${[a.model, a.harness].filter(Boolean).join(" · ")}`,
    );
    lines.push(`    what: ${a.what}`, `    why: ${a.why}`);
    if (a.files.length > 0) lines.push(`    files: ${a.files.join(", ")}`);
    lines.push(`    predicted: ${a.predicted}`, `    check: ${a.checkPlan}`);
    if (a.observations.length === 0) lines.push("    observed: (none yet)");
    for (const o of a.observations) {
      lines.push(
        `    observed ${o.date} ${o.verdict}${o.model ? ` (${o.model})` : ""}: ${o.evidence}`,
      );
    }
  });
  return lines.join("\n");
}

export async function simBreadcrumb(cwd: string): Promise<string> {
  const problems = [
    ...loadProblems(await simDbPathFor(cwd, "project"), "project"),
    ...loadProblems(globalSimDbPath(), "global"),
  ];
  const awaiting = problems.flatMap((p) =>
    p.attempts.flatMap((a, i) =>
      a.observations.length === 0
        ? [`${p.id}.${i + 1} (check: ${a.checkPlan})`]
        : [],
    ),
  );
  const shown = awaiting.slice(0, 3).join("; ");
  const more =
    awaiting.length > 3
      ? `; +${awaiting.length - 3} more in \`x-memory query\``
      : "";
  const awaitingLine =
    awaiting.length > 0 ? ` Awaiting an outcome: ${shown}${more}.` : "";
  return `x-memory SIM: ${problems.length} problem(s), ${awaiting.length} attempt(s) awaiting an observed outcome.${awaitingLine} Changing agent behaviour after an observed failure (a rule, skill step, hook or advisor check): run \`x-memory query <topic>\` before the edit and \`x-memory record <P#> | --new <problem>\` after it lands; seen an outcome: \`x-memory observe <P#.#>\`.`;
}
