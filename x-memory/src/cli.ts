#!/usr/bin/env bun
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import * as z from "zod";
import { indexClaudeCode, indexOmp, indexOpencode } from "./index_action";
import { pinEntry, rejectEntry } from "./mutate_action";
import {
  globalIndexDbPath,
  globalSimDbPath,
  indexDbPath,
  resolveProjectRoot,
} from "./project";
import { queryProject } from "./query_action";
import { serveDatabases } from "./serve";
import {
  formatProblem,
  loadProblems,
  observeAttempt,
  parseSimRef,
  recordAttempt,
  searchSim,
  simDbPathFor,
  Verdict,
} from "./sim";

const USAGE = `Usage:
  x-memory query [<search>] [--scope project|global]
  x-memory record <P#|G#> --what <edit> --why <rationale> --predict <expected fix> --check <how it will be seen> --model <model> [--file <path>]... [--harness <tool>]
  x-memory record --new <problem> [--scope project|global] --what ... (same flags)
  x-memory observe <P#.#|G#.#> <fixed|missed|regressed> <evidence> [--model <model>]
  x-memory sessions query [<search>] [--scope project|global]
  x-memory serve [--port <port>]   browse this project's and the global databases, read-only, on 127.0.0.1
  x-memory index [--tool claude-code|opencode|omp] [--rebuild] [--scope project|global]
  x-memory <pin|reject> <entry_id> [--scope project|global]
All commands accept --project <dir>.`;

const Scope = z.enum(["project", "global"]).optional();

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function parseCli() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        check: { type: "string" },
        file: { multiple: true, type: "string" },
        harness: { type: "string" },
        model: { type: "string" },
        new: { type: "string" },
        port: { type: "string" },
        predict: { type: "string" },
        project: { type: "string" },
        rebuild: { type: "boolean" },
        scope: { type: "string" },
        tool: { type: "string" },
        what: { type: "string" },
        why: { type: "string" },
      },
    });
  } catch (error) {
    fail(
      `${error instanceof Error ? error.message : String(error)}\n\n${USAGE}`,
    );
  }
}

async function main() {
  const { positionals, values } = parseCli();
  const [command, ...args] = positionals;
  if (values.project && !existsSync(values.project))
    fail(`--project ${values.project} does not exist`);
  const cwd = values.project ?? process.cwd();
  const project = await resolveProjectRoot(cwd);
  const scopeArg = Scope.safeParse(values.scope);
  if (!scopeArg.success)
    fail(
      `Unsupported --scope "${values.scope}" (expected "project" or "global")`,
    );
  const scope = scopeArg.data;
  const today = new Date().toISOString().slice(0, 10);

  switch (command) {
    case "query": {
      const problems = [
        ...(scope === "global"
          ? []
          : loadProblems(await simDbPathFor(cwd, "project"), "project")),
        ...(scope === "project"
          ? []
          : loadProblems(globalSimDbPath(), "global")),
      ];
      const search = args.join(" ");
      const blocks = (search ? searchSim(problems, search) : problems).map(
        formatProblem,
      );
      console.log(
        blocks.length > 0 ? blocks.join("\n\n") : "No SIM entry found.",
      );
      break;
    }
    case "record": {
      const [refArg] = args;
      const {
        check,
        file,
        harness,
        model,
        new: newName,
        predict,
        what,
        why,
      } = values;
      if (!what || !why || !predict || !check || !model) fail(USAGE);
      if (Boolean(refArg) === Boolean(newName))
        fail(
          `Pass either an existing problem id (P# or G#) or --new <problem>\n\n${USAGE}`,
        );
      const ref = refArg ? parseSimRef(refArg) : null;
      if (refArg && (!ref || ref.seq !== undefined))
        fail(`"${refArg}" is not a problem id (P# or G#)`);
      if (ref && scope)
        fail("--scope only applies with --new; the id names the scope");
      const recordScope = ref?.scope ?? scope ?? "project";
      const path = await simDbPathFor(cwd, recordScope);
      const result = recordAttempt(path, {
        checkPlan: check,
        date: today,
        files: file ?? [],
        harness,
        model,
        predicted: predict,
        problem: ref
          ? { id: ref.problem, kind: "existing" }
          : { kind: "new", name: newName ?? "" },
        what,
        why,
      });
      if (result.kind === "problem_not_found")
        fail(`No problem ${refArg} in ${path}`);
      const prefix = recordScope === "global" ? "G" : "P";
      if (result.kind === "problem_name_taken")
        fail(
          `Problem ${prefix}${result.problem} already has that name; record onto it with \`x-memory record ${prefix}${result.problem} ...\``,
        );
      const id = `${prefix}${result.problem}.${result.seq}`;
      console.log(`Recorded ${id} in ${path}`);
      break;
    }
    case "observe": {
      const [refArg, verdictArg, ...evidence] = args;
      const ref = refArg ? parseSimRef(refArg) : null;
      const verdict = Verdict.safeParse(verdictArg);
      if (
        !ref ||
        ref.seq === undefined ||
        !verdict.success ||
        evidence.length === 0
      )
        fail(USAGE);
      if (scope) fail("observe takes its scope from the id (P#.# or G#.#)");
      const path = await simDbPathFor(cwd, ref.scope);
      const result = observeAttempt(path, {
        date: today,
        evidence: evidence.join(" "),
        model: values.model,
        problem: ref.problem,
        seq: ref.seq,
        verdict: verdict.data,
      });
      if (result.kind === "attempt_not_found")
        fail(`No attempt ${refArg} in ${path}`);
      console.log(`Observed ${refArg} ${verdict.data} in ${path}`);
      break;
    }
    case "serve": {
      const candidates = [
        {
          label: "Project SIM",
          path: await simDbPathFor(cwd, "project"),
          slug: "sim-project",
        },
        { label: "Global SIM", path: globalSimDbPath(), slug: "sim-global" },
        {
          label: "Project sessions",
          path: indexDbPath(project),
          slug: "sessions-project",
        },
        {
          label: "Global sessions",
          path: globalIndexDbPath(),
          slug: "sessions-global",
        },
      ];
      const databases = candidates.filter((d) => existsSync(d.path));
      if (databases.length === 0)
        fail("No x-memory database exists yet for this project");
      const server = serveDatabases({
        databases,
        port: Number(values.port ?? 8001),
      });
      console.log(
        `x-memory: serving ${databases.map((d) => d.label).join(", ")} on ${server.url}`,
      );
      return;
    }
    case "sessions": {
      const [subcommand, ...search] = args;
      if (subcommand !== "query") fail(USAGE);
      const results = queryProject(project, {
        scope,
        searchTerm: search.join(" ") || undefined,
      });
      if (results.length === 0) {
        console.log("No recap found.");
        break;
      }
      for (const { entry, stale, snippet } of results) {
        const staleTag = stale ? " [stale]" : "";
        console.log(
          `- ${entry.id} (${entry.sourceTool}, ${new Date(entry.sessionModifiedAt).toISOString()})${staleTag}`,
        );
        console.log(snippet ?? entry.extractedText.slice(0, 500));
      }
      break;
    }
    case "index": {
      const tool = values.tool ?? "claude-code";
      const indexFn =
        tool === "claude-code"
          ? indexClaudeCode
          : tool === "opencode"
            ? indexOpencode
            : tool === "omp"
              ? indexOmp
              : undefined;
      if (!indexFn)
        fail(
          `Unsupported --tool "${tool}" (expected "claude-code", "opencode" or "omp")`,
        );
      const result = await indexFn(project, {
        rebuild: values.rebuild ?? false,
        scope,
      });
      console.log(`Indexed ${result.indexed} session(s) for ${project}`);
      break;
    }
    case "hook": {
      const [tool, event] = args;
      if (tool === "claude-code" && event === "SessionStart") {
        await import("./hooks/claude_code_session_start");
        return;
      }
      if (tool === "omp" && event === "SessionStart") {
        // Standalone smoke/manual path: omp loads the hook module itself;
        // via the CLI we just print the breadcrumb it would inject.
        const { buildSessionBreadcrumb } =
          await import("./hooks/omp_session_start");
        const content = await buildSessionBreadcrumb(project);
        if (content) console.log(content);
        return;
      }
      fail(`Unsupported hook "${tool} ${event}"`);
    }
    case "reject":
    case "pin": {
      const [entryId] = args;
      if (!entryId) fail(USAGE);
      const mutateScope = scope ?? "project";
      const found = (command === "reject" ? rejectEntry : pinEntry)(
        project,
        entryId,
        mutateScope,
      );
      console.log(
        found
          ? `${command === "reject" ? "Rejected" : "Pinned"} ${entryId} (${mutateScope} scope)`
          : `No entry found for ${entryId} in ${mutateScope} scope`,
      );
      if (!found) process.exit(1);
      break;
    }
    default:
      fail(USAGE);
  }
}

main();
