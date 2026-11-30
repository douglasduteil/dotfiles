---
name: x-design
description: Design or reshape a module's interface - find shallow modules to deepen, place a seam, make code testable through its entry point. Use when the user asks how to structure, split, merge or refactor modules, or where a dependency should be injected.
argument-hint: <module, folder or use case>
---

# x-design

Aim for **deep** modules: much behaviour behind an interface a caller learns quickly, tested through that same interface.

## Words

- **Module**: anything with an interface and an implementation, from a function to a package.
- **Interface**: everything a caller must know to use the module right: the types, plus ordering, error variants, required config, cost. Wider than the `interface` keyword.
- **Depth**: behaviour a caller gets per thing it must learn. **Shallow**: the interface is about as big as what it hides.
- **Seam**: the place where behaviour can change without editing there; where the interface lives. A seam with one adapter is indirection; it is real once two adapters run in production, or one in production and one for a dependency the tests cannot run.
- **Deletion test**: picture the module deleted. When its complexity vanishes, it was a pass-through; when it reappears in every caller, it earns its place.

## 1. Map

1. List the modules in scope, their callers, and what each caller must know to call them.
2. Sort every dependency into one class by what it finally reaches. The class fixes how it is tested (global wiki `testing.md`, § "Integration tests follow user intent"):
   - **Pure**: computation, in-memory state, config values. Lives in the core, takes values, returns values (`x-ts-constitution` `pure_core.md` for TypeScript).
   - **Owned**: anything the app's team deploys, wherever it runs: its database, filesystem, queues, and its own services across the network. Runs for real in tests, in-process where an engine exists (PGlite, SQLite, mongodb-memory-server). No port unless a second production adapter exists.
   - **Foreign**: what the app neither owns nor can run: a third-party API, DNS, the clock. A port, its production adapter, and a fake passed into the factory in tests. A library is classed by what it calls: an OIDC client talking to a partner's identity provider is foreign.

Done when every module has its callers listed and every dependency has a class.

## 2. Judge

Run the deletion test on each module. Mark it **pass-through** (merge into its caller or callee), **earns its place** (keep), or **shallow but needed** (deepen: pull the logic its callers repeat behind it).

A test double of a module the app owns (a mocked service, a hand-written fake of its own repository) is a seam placed too low: its tests move up to the entry point. A double earns its place only when the module it stands for reaches something foreign.

Done when every module carries one of the three marks, with the caller code that justifies it.

## 3. Shape

1. Draw the interface the use case needs: the fewest entry points, the fewest parameters, the most decided inside. The core receives values; the shell (handler, CLI `main`, page) gathers them from owned and foreign dependencies.
2. Put the seam where the use case enters the runtime (request handler, CLI `main`, rendered page, message handler); a lower seam needs a reason from `testing.md` rung 5.
3. When the user asks for alternatives, or the first shape leaves an open trade-off: brief three subagents with the same map from step 1 and one constraint each (fewest entry points; the most common caller trivial; the widest set of callers). Compare their interfaces on depth, where change would land, and seam placement, then recommend one or a hybrid.

Done when the interface is written out (types, error variants, ordering), with a caller using it.

## 4. Prove

1. Put each claim of the new interface on the first rung of `testing.md`'s proof order that holds it: a type, a derivation, a module-load assertion, an integration test at the seam, a unit test last.
2. Tests on the shallow modules that the new interface replaces go once the seam's tests cover their behaviour.
3. The change follows the repo's style. Moving the repo to a new style is a separate PR (`git_workflow.md` § "Style shifts").

Done when every claim has its rung, every replaced test is named for deletion, and the change stays in the repo's style.
