import { describe, expect, test } from "bun:test";
import { homedir, tmpdir } from "node:os";
import { basename, join } from "node:path";
import { ompSessionsDir } from "./omp_source";

describe("ompSessionsDir", () => {
  test("nested home paths use the full home-relative slug", () => {
    expect(basename(ompSessionsDir(join(homedir(), "a", "b")))).toBe("-a-b");
  });

  test("tmp paths keep the -tmp prefix", () => {
    expect(basename(ompSessionsDir(join(tmpdir(), "probe")))).toBe("-tmp-probe");
  });
});
