import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HOOK_PATH = join(import.meta.dir, "claude_code_session_start.ts");

async function runHook(cwd: string, fakeHome: string): Promise<{ stdout: string; exitCode: number }> {
  const proc = Bun.spawn(["bun", HOOK_PATH], {
    stdin: new Response(JSON.stringify({ cwd })),
    stdout: "pipe",
    stderr: "pipe",
    // Isolate from the real user's ~/.config/agents/x-memory/index.md, which
    // this hook now injects when present — a hermetic fake HOME has none.
    env: { ...process.env, HOME: fakeHome, XDG_DATA_HOME: join(fakeHome, ".local/share") },
  });
  const stdout = await new Response(proc.stdout).text();
  const exitCode = await proc.exited;
  return { stdout, exitCode };
}

describe("claude_code_session_start hook", () => {
  test("with no history, injects only the SIM reminder, counting zero problems", async () => {
    const project = mkdtempSync(join(tmpdir(), "x-memory-hook-"));
    try {
      const { stdout, exitCode } = await runHook(project, project);
      expect(exitCode).toBe(0);
      const { additionalContext } = JSON.parse(stdout).hookSpecificOutput;
      expect(additionalContext).toStartWith("x-memory SIM: 0 problem(s), 0 attempt(s) awaiting");
      expect(additionalContext).not.toContain("memory index");
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  }, 10_000);

  test("counts SIM problems from both scopes and the attempts still awaiting an outcome", async () => {
    const fakeHome = mkdtempSync(join(tmpdir(), "x-memory-hook-home-"));
    const project = mkdtempSync(join(tmpdir(), "x-memory-hook-project-"));
    const cli = (...args: string[]) =>
      Bun.spawnSync(["bun", join(import.meta.dir, "../cli.ts"), ...args, "--project", project], {
        env: { ...process.env, XDG_DATA_HOME: join(fakeHome, ".local/share") },
      });
    const record = (...problem: string[]) =>
      cli("record", ...problem, "--what", "w", "--why", "w", "--predict", "p", "--check", "c", "--model", "m");
    try {
      record("--new", "Premature completion");
      record("P1");
      cli("observe", "P1.1", "fixed", "seen");
      record("--new", "Leaky public page", "--scope", "global");

      const { stdout } = await runHook(project, fakeHome);
      expect(JSON.parse(stdout).hookSpecificOutput.additionalContext).toStartWith(
        "x-memory SIM: 2 problem(s), 2 attempt(s) awaiting",
      );
    } finally {
      rmSync(fakeHome, { recursive: true, force: true });
      rmSync(project, { recursive: true, force: true });
    }
  }, 10_000);

  test("injects global and project memory index.md content when present", async () => {
    const fakeHome = mkdtempSync(join(tmpdir(), "x-memory-hook-home-"));
    const project = mkdtempSync(join(tmpdir(), "x-memory-hook-project-"));
    try {
      mkdirSync(join(fakeHome, ".config/agents/x-memory"), { recursive: true });
      writeFileSync(join(fakeHome, ".config/agents/x-memory/index.md"), "global router page");
      mkdirSync(join(project, ".agents/x-memory"), { recursive: true });
      writeFileSync(join(project, ".agents/x-memory/index.md"), "project router page");

      const { stdout, exitCode } = await runHook(project, fakeHome);
      expect(exitCode).toBe(0);
      const parsed = JSON.parse(stdout);
      expect(parsed.hookSpecificOutput.additionalContext).toContain("global router page");
      expect(parsed.hookSpecificOutput.additionalContext).toContain("project router page");
    } finally {
      rmSync(fakeHome, { recursive: true, force: true });
      rmSync(project, { recursive: true, force: true });
    }
  }, 10_000);

  test("never throws or exits non-zero on malformed stdin", async () => {
    const proc = Bun.spawn(["bun", HOOK_PATH], {
      stdin: new Response("not json"),
      stdout: "pipe",
      stderr: "pipe",
    });
    const exitCode = await proc.exited;
    expect(exitCode).toBe(0);
  }, 10_000);
});
