# JS/TS tooling gotchas

Descriptive only: how a tool behaved at a given version, found by hands-on testing. Each line carries the version and date; re-verify or delete it when the tool upgrades. TypeScript preferences live in the `x-ts-constitution` skill.

## TypeScript 7

- `prettier-plugin-organize-imports` 4.3.0 is a silent no-op on `typescript` 7.0.2: TS 7.0 ships no compiler API (`require("typescript").createLanguageService` is `undefined`), Prettier exits 0 and leaves imports unsorted and unused ones in place. Affects every TS 7 repo listing the plugin (every repo here, plus their mocks). Check: pipe a file with an unused import through `prettier --stdin-filepath src/x.ts` (2026-10-19). Fix options: `"typescript": "npm:@typescript/typescript6@6.0.2"` (plugin works, `tsc` runs TS 6; untested: `oxlint-tsgolint` should keep TS 7 type-aware lint), or `prettier-plugin-sort-imports`, or drop the plugin. `@typescript/native` is a 404 on npm (2026-10-22).
- TS 7 has no in-process compiler API, but ships an IPC checker API: `typescript/unstable/sync|async` in 7.0.2, `typescript/sync|async` in 7.1 (unversioned protocol; sync client crashes in Bun, async works). `@typescript/native` is an alias name in Microsoft's example, not a published package (2026-12-11).
- TS 7.1 async checker API: an imported name resolves to an alias symbol with no declaration (follow `getAliasedSymbol`); a shorthand property `{ add }` resolves to the property (use `getShorthandAssignmentValueSymbol`); `getConstantValue` returns `undefined` on an enum access and works only on the member's declaration (2026-12-11).
- `tsrs` 7.1.0-rc.3 (oxc's Rust port of tsc) serves the TS 7.1 checker API under the same subpaths, with byte-identical results on the files tried. Its npm gnu binary does not run on NixOS; the `@tsrs/linux-x64-musl` tarball does (pin it in the flake, point `TSRS_BINARY` at it). A string `target` option panics the 7.1 RC Go server instead of erroring (2026-12-11).

## Bun runtime

- `Bun.serve()`'s `{dir: ...}` static-route shorthand throws ("Failed to resolve react-server-dom-bun/server") when an ancestor `package.json` has react/next as a dependency: it triggers Bun's fullstack-framework auto-detection. Serve manually via `Bun.file()` in a wildcard route handler, and re-add path-traversal guarding yourself (version not recorded). Without a react/next ancestor, `{ dir }` works and beats a `Bun.file()` wildcard: Content-Type, weak ETag, `Range`, 404 on `..` and `%2e%2e`, and no JS runs, so the files stay out of access logs. A `Bun.file()` route to a missing file instead reaches `error()` with ENOENT, a 500 (Bun 1.4.4, 2026-11-30).
- `Bun.serve({ error })` runs outside the failing request's async context: an `AsyncLocalStorage` store set in the route handler reads `undefined` there, and `error()` gets no `Request`. Handle errors inside the handler chain (a wrapper that catches and renders) when the page or log needs request data (Bun 1.4.4, 2026-11-30).
- A `BunRequest` carries no route pattern at runtime: only `params`, `cookies`, `clone()`. To log `http.route`, capture the pattern where the route is registered: a `route(path, handler)` helper returning `[path, wrapped]` for `Object.fromEntries` keeps `req.params` typed per path without a cast (Bun 1.4.4, 2026-11-30).
- `Bun.WebView`: `click()`/`type()` resolve once the action is dispatched, not once a triggered navigation completes. Poll `view.url` (or similar) before the next DOM interaction, or intermittent failures/hangs follow. Undocumented as of Bun 1.3.
- `Bun.WebView` headless smoke check / screenshot (Bun 1.4.2, 2026-10-01): serve the page (`bun --port=3917 page.html` in the background), then `const view = new Bun.WebView({ width, height })`, `await view.navigate(url)`, poll `view.loading` until false, `await view.evaluate("<js string>")` for DOM text, `await view.screenshot()` returns PNG bytes for `Bun.write`, `view.close()`. Other methods: `click`, `type`, `press`, `scroll`, `resize`, `reload`, `cdp`. For rare UI checks, not CI.
- omp's browser `tab.screenshot()` returns the saved file's path, not PNG bytes, unlike `Bun.WebView.screenshot()`: copy that file. `Bun.write(f, await tab.screenshot())` writes a 36-byte text file that still serves as HTTP 200 once pushed (omp 19.4.0, 2026-12-04).
- `Bun.WebView.type(text)` is single-arg: it types into the focused element. Click/focus the target first (Bun 1.4.2).
- `Bun.WebView.evaluate` takes an expression: wrap statements in `(() => { … })()` (Bun 1.4.2, 2026-10-03).
- `Bun.WebView({ width, height })` sizes the window, not the viewport: on Linux headless 87 px go to chrome, so `height: 390` gives `innerHeight` 303 and screenshots 303 tall. Ask for `height + 87` to prove a real 844×390 (Bun 1.4.4, 2026-11-28); check `innerHeight` first.
- A harness page served from outside the repo can import an in-repo module by absolute path; that module's own `#alias`/asset imports resolve through its nearest `package.json`, so a UI can be mounted with a crafted state without copying or touching the repo (Bun 1.4.4, 2026-11-18).
- `Bun.markdown.render()`'s per-node callbacks are all-or-nothing: passing any callback drops the default HTML wrapper for every node type not also handled. Use `.html()` for default rendering and pre/post-process the Markdown or HTML string instead (version not recorded).
- Bun 1.4.2 has no `import.meta.glob`: the bundler leaves the call in and it throws at runtime. Use a hand-written registry plus a test that lists the folders. `bun test` imports modules that import `.css` without trouble (2026-10-03, game repo).
- `bun add` cannot install a git subdirectory (monorepo package): `'pkg@git+https://…/repo.git#main&path:packages/pkg'` parses `main&path:…` as the ref and 404s on codeload (Bun 1.4.2, 2026-10-22). Extract the package to its own repo or publish it.
- A `file:` tarball dependency is cached by path and version: after repacking under the same file name, `bun install` (even `--force` after deleting `node_modules/.bun/<pkg>*`) installs the old contents. Copy the tarball to a new file name and point `package.json` at it; check with a `grep` in the installed `dist/` (Bun 1.4.2, 2026-10-29).
- `bun fmt --check` scans gitignored Markdown under `.agents/` in the repo, so local research notes can fail the repo's format gate. Format those paths or keep them outside the repo before running lint (Bun 1.4.4, 2026-11-26).
- Bun 1.4.4 transpiles TSX without React with `"jsx": "react-jsx"` and `jsxImportSource`; `jsx-dom` 8.1.6 returns real DOM nodes while KitaJS and hono's server JSX serialize handlers into strings and cannot drive pointer-attached screens. `hono/jsx/dom` returns DOM nodes but adds a dependency (checked 2026-11-26). Source: https://bun.sh/docs/runtime/jsx (consulted 2026-11-26).
- `jsx-dom` 8.1.6 types `JSX.Element` as `HTMLElement | SVGElement`, so helpers accepting only `HTMLElement` reject JSX nodes. Widen shared DOM boundaries instead of casting at call sites, spread `readonly Node[]` children into mutable arrays, and convert a CSS-style map once at the JSX boundary (TypeScript 7, 2026-11-26).

### Dev server: imports in a cycle are `null` at load

`bun <file>.html` (dev server, HMR) wraps each module; inside an import cycle the imported binding is still `null` while the module body runs. The production bundle (`bun build`) hoists and works, so a build-only smoke test misses it. Never read an imported function at module load (`el.onclick = show_menu`); wrap it (`el.onclick = () => show_menu()`). Hit in game screens, 2026-10-02 (`TypeError: … import_menu3 is null`).

- The same dev bundle can give an importer a null namespace for a module whose own body has a top-level `await`, even without an import cycle, when the importer reads one of its bindings at module load (Bun 1.4.4, 2026-11-24). Symptom: `TypeError: Cannot read properties of null (reading '<CONSTANT>')` from a module-level constant computed from the async module's export. Call-time reads are fine. Put synchronous constants in a leaf module with no top-level await; leave the awaited value in its own module.

A second dev-server-only failure: `bun <file>.html --port` showed a resolve-error overlay ("Could not resolve: #alias/…", five errors in four files) while `bun build <file>.html` bundled in 15 ms and the built page ran (Bun 1.4.4, 2026-11-19). The overlay is a lead, not the truth: run `bun build` before believing a page is broken, and screenshot the built output served from `dist/`.

- `Bun.markdown.html()` escapes code blocks (`&quot; &lt; &gt; &amp;`), and shiki's `codeToHtml` escapes again. Unescape the `<pre><code>` body once before highlighting. Sync setup without wasm: `createHighlighterCoreSync` + `createJavaScriptRegexEngine` + `shiki/dist/langs/<lang>.mjs` imports (shiki 4.6.1, Bun 1.4.4, 2026-12-09).

- `String.raw` turns a non-ASCII character into `\u{…}` text: ``String.raw`(fix|🐛)` `` yields `(fix|\u{1f41b})`. Passed into a shell command such as `git log --grep`, the pattern no longer matches the emoji and git rejects the `\u{…}`. Use a plain string literal with `"\u{1F41B}"` (Bun 1.4.4, 2026-12-11).

## Hono + Vite dev server

- `@hono/vite-dev-server` hands `.css`, `.js`, `.mjs`, `.ts`, `.tsx` and `.md` requests to Vite by default, so an app route serving such a file answers 404. Narrow `exclude` to `/^\/@.+$/`, `/^\/node_modules\/.*/`, `/^\/\.vite\/.*/` (0.26.1, Vite 8.4.2, 2026-12-09).
- It injects an inline `<script>import("/@vite/client")`, which a `script-src 'self'` CSP blocks: no reload on save (2026-12-09).
- Each edit re-evaluates the entry, so anything created at module top level leaks: a `Bun.SQL` pool added 10 Postgres connections per edit, and edit 9 hit `too many clients` (2026-12-09).

## Sentry local testing

- Self-hosted compatibility is enforced by SDK major: SDK 11 needs self-hosted >= 26.4.2, SDK 10 needs >= 24.4.2 (`https://docs.sentry.io/platforms/javascript/migration/v10-to-v11/`). On an older server the newer SDK may still ship errors and static transactions, but streamed spans, span attributes set via `setAttribute`, logs and continuous profiles do not land (2026-10-30).
- The DSN validator rejects a bare `localhost` hostname (no dot); `127.0.0.1` works.
- The DSN public-key segment rejects hyphens (real keys are hex, so this only bites test fixtures).
- `Sentry.init()` does not throw on an invalid DSN: it logs a warning and silently no-ops, so `captureException()`/`flush()` look like they did nothing, not like the DSN was bad.

(SDK version not recorded.)

## Node

- A `package.json#imports` target outside the package (`"#q/*": "../other/*.ts"`) throws `ERR_INVALID_PACKAGE_TARGET` at import time, so an alias cannot cross a package boundary. Keep the one relative import in a single module and re-export from it (Node 26.14.0, 2026-12-12).

## supertest / superagent

- **`request.agent()` never sends a `Secure` cookie to an `http:` URL** (superagent 10.3.0, supertest 7.2.2; 2026-11-30). The jar matches on the request's protocol, not its host, and `trustLocalhost()` only relaxes TLS. If the app's session cookie is `Secure`, every request looks like a new session under supertest. Either set `secure: false` in the test config or set the `Cookie` header by hand.

## jest / ts-jest

- A default import of an ESM module that has only named exports (`export { default as X } from …`) works under `node --test -r ts-node/register` but is `undefined` under ts-jest's CJS transform, so the first `Object.values(x)` throws "Cannot convert undefined or null to object". `import * as x` works under both (jest 29.7, ts-jest 29.4, Node 24.22, 2026-11-30).
- `runCLI` called again in one process with the same config string ran the previous code of a source file rewritten between calls (jest 29.7.0, ts-jest 29.4.9; 2026-12-12). A config string per call (`displayName`) ran the new code but was cold each time and ran out of heap after 6 spec files. Use one process per spec file when sources change between runs.

## mongodb-memory-server

- A replica set whose start fails (`WaitForPrimaryTimeoutError` under load, or `Port … already in use`: the port is probed free, then bound later) then throws `Cannot cleanup because "instance.mongodProcess" is still defined` outside any promise you hold (11.2.0, 2026-12-12). A long-lived process that starts instances dies unless it handles `uncaughtException` and retries the start.

## Editor tooling

- typescript-mcp `ts_diagnostics` can keep a stale buffer after on-disk edits: it reported 30 phantom "Duplicate identifier" errors on a 441-line file. Trust `tsc --noEmit` (2026-10-14; recurred 2026-11-12: errors reported on lines past the end of a file after an edit; recurred 2026-11-30: duplicate identifiers for every symbol after an edit, `tsc` showed one real error).
- `xd://lsp` hover/references without a `line` argument match on line 1 and return "Symbol not found"; pass the definition's line or use `symbols` first. Diagnostics and `symbols` need no line. (2026-11-18.)

## omp worktrees

- omp's TS LSP is rooted at the main checkout. In a `wt` worktree its
  references and diagnostics read main's files, so they can miss edits in
  the worktree (seen 2026-11-13 and 2026-11-20, omp 19.x). Run
  `tsc --noEmit` from the worktree; typescript-mcp `ts_diagnostics` with an
  absolute `tsconfig.json` path reads it too, but can hold stale buffers
  (Editor tooling, above).
- omp 19.4.4 (2026-12-11/12): given absolute paths into the worktree, `lsp references` and `rename` read and edit the worktree's files. `code_actions` still warns that it indexes the main checkout: do not apply them there. Diagnostics there report spurious TS7016/TS7006/TS2591 (missing @types): trust `tsc`.

## omp ast_edit

- omp 19.4.4 `ast_edit` (2026-12-11): rewriting `{ ...X, $$$REST }` to `{ $$$REST }` joined the first property's leading `//` comment onto the `{` line, commenting out code. An import-source rewrite dropped the trailing `;` and kept a broken multi-line layout. Read every preview before `resolve`, and run the formatter after.

## omp browser

- omp's headless Chromium rejects `navigator.clipboard.writeText` (`NotAllowedError … Write permission denied`) even after Puppeteer `overridePermissions`. To check a copy button, replace `writeText` in the page and assert the captured text (2026-12-09).
