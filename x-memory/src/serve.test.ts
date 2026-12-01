import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serveDatabases } from "./serve";
import { recordAttempt } from "./sim";

let dir: string;
let server: ReturnType<typeof serveDatabases>;

const get = async (path: string) => {
  const response = await fetch(new URL(path, server.url));
  return { status: response.status, text: await response.text() };
};

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "x-memory-serve-"));
  const path = join(dir, "sim.db");
  const attempt = (what: string, name: string) =>
    recordAttempt(path, {
      checkPlan: "c",
      date: "2026-11-30",
      files: [],
      model: "m",
      predicted: "p",
      problem: { kind: "new", name },
      what,
      why: "w",
    });
  attempt("gate on <b>tests</b>", "Premature completion");
  attempt("keep the why", "Lost rationale");
  server = serveDatabases({
    databases: [{ label: "Project SIM", path, slug: "sim-project" }],
    port: 0,
  });
});

afterEach(() => {
  server.stop(true);
  rmSync(dir, { recursive: true, force: true });
});

describe("x-memory serve", () => {
  test("the overview lists each database's tables with their row counts", async () => {
    const { text } = await get("/");

    expect(text).toContain("Project SIM");
    expect(text).toContain('<a href="/sim-project/problems">problems</a> (2)');
    expect(text).toContain('<a href="/sim-project/attempts">attempts</a> (2)');
  });

  test("a table filter keeps only matching rows and shows stored markup as text", async () => {
    const { text } = await get("/sim-project/attempts?q=tests");

    expect(text).toContain("gate on &#60;b&#62;tests&#60;/b&#62;");
    expect(text).not.toContain("keep the why");
  });

  test("the SQL page answers a select and refuses a write", async () => {
    expect(
      (
        await get(
          `/sim-project?sql=${encodeURIComponent("SELECT name FROM problems ORDER BY id")}`,
        )
      ).text,
    ).toMatch(/Premature completion[\s\S]*Lost rationale/);

    expect(
      (
        await get(
          `/sim-project?sql=${encodeURIComponent("DELETE FROM problems")}`,
        )
      ).text,
    ).toContain("readonly");
    expect((await get("/")).text).toContain("problems</a> (2)");
  });

  test("the SQL page cannot create a file through ATTACH or write through a stacked statement", async () => {
    const attached = join(dir, "attached.db");
    const sql = (q: string) => get(`/sim-project?sql=${encodeURIComponent(q)}`);

    expect((await sql(`ATTACH DATABASE '${attached}' AS t`)).text).toContain("unable to open database");
    await sql("SELECT 1; DELETE FROM problems");

    expect(existsSync(attached)).toBe(false);
    expect((await get("/")).text).toContain("problems</a> (2)");
  });

  test("a table name that is not in the database is a 404, never interpolated", async () => {
    expect(
      (
        await get(
          `/sim-project/${encodeURIComponent('problems"; DROP TABLE problems; --')}`,
        )
      ).status,
    ).toBe(404);
    expect((await get("/elsewhere/problems")).status).toBe(404);
  });

  test("a request naming another host is refused, as a DNS-rebound page would send", async () => {
    const response = await fetch(new URL("/", server.url), {
      headers: { host: "rebound.example" },
    });
    expect(response.status).toBe(403);
    expect((await get("/")).status).toBe(200);
  });
});
