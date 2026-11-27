# Worked examples

Longer illustrations of rules stated in `SKILL.md`. The rules, not these
examples, are normative.

## Article II — the 3-phase sandwich

```ts
// src/core/membership/decide_join.ts: pure, synchronous, total
export type JoinInput = {
  readonly invite: Invite | null;
  readonly now: Instant; // time is an input, never read
  readonly org: Org;
  readonly user: User;
};

export type JoinDecision =
  | { readonly kind: "join"; readonly events: readonly DomainEvent[]; readonly membership: NewMembership }
  | { readonly kind: "reject"; readonly reason: "already-member" | "invite-expired" | "org-full" };

export const decide_join = (input: JoinInput): JoinDecision => { /* ... */ };

// src/shell/http/join_handler.ts: impure, thin, no domain branching
export const join_handler = (deps: Deps) => async (req: Request) => {
  const input = await gather_join_input({ deps, req }); // 1. read
  const decision = decide_join(input);                  // 2. decide
  return execute_join({ decision, deps });              // 3. write and respond
};
```

## Article III §1 — parse at the boundary

```ts
const Email = z.email().brand<"Email">();
type Email = z.infer<typeof Email>;

// boundary: unknown -> Email, exactly once
const parsed = Email.safeParse(body.email);
// core: functions take Email, never string
const send_welcome = (to: Email): Command => ({ kind: "send-email", to });
```

```ts
export const Siren = z
  .string()
  .transform((s) => s.replace(/\s/g, ""))
  .pipe(z.string().regex(/^\d{9}$/))
  .brand<"Siren">();
export type Siren = z.infer<typeof Siren>;
```

## Article III §4 — a decision keeps its reason

```ts
// Before: null hides two different outcomes
const find_owner = (records: readonly PartnerRecord[]): Siren | null => {
  const sirens = new Set(records.map((r) => r.siren));
  if (sirens.size !== 1) return null; // undeclared or shared? the caller cannot tell
  return [...sirens][0] ?? null;
};

// After: each outcome carries its evidence
type Ownership =
  | { readonly kind: "owned"; readonly siren: Siren }
  | { readonly kind: "shared"; readonly sirens: readonly [Siren, Siren, ...Siren[]] }
  | { readonly kind: "undeclared" };

const decide_ownership = (records: readonly PartnerRecord[]): Ownership => {
  const sirens = [...new Set(records.map((r) => r.siren))].sort();
  const [first, second, ...rest] = sirens;
  if (first === undefined) return { kind: "undeclared" };
  if (second === undefined) return { kind: "owned", siren: first };
  return { kind: "shared", sirens: [first, second, ...rest] };
};
```

The tuple is built without a cast, because `noUncheckedIndexedAccess` (set by
`@tsconfig/bun`) forces the `undefined` checks that prove the count. The sort
makes the result independent of input order. The `Set` deduplicates correctly
only because `Siren` is canonical (Article III §5).

## Article III §3 — typestate

```ts
// src/core/billing/decide_pay.ts
type Issued = { readonly status: "issued"; readonly id: InvoiceId; readonly issued_at: Instant };
type Paid = { readonly status: "paid"; readonly id: InvoiceId; readonly issued_at: Instant; readonly paid_at: Instant };
type Invoice = { readonly status: "draft"; readonly id: InvoiceId } | Issued | Paid;

const pay = (invoice: Issued, now: Instant): Paid => ({ ...invoice, paid_at: now, status: "paid" });

export type PayDecision =
  | { readonly kind: "pay"; readonly paid: Paid }
  | { readonly kind: "reject"; readonly reason: "already_paid" | "not_issued" };

export const decide_pay = (invoice: Invoice, now: Instant): PayDecision => {
  switch (invoice.status) {
    case "draft": return { kind: "reject", reason: "not_issued" };
    case "issued": return { kind: "pay", paid: pay(invoice, now) };
    case "paid": return { kind: "reject", reason: "already_paid" };
    default: return assert_never(invoice);
  }
};

// src/shell/billing/execute_pay.ts
export const execute_pay = (db: Database, paid: Paid): Result<Paid, { readonly kind: "invoice_stale" }> =>
  db.run("update invoice set status = 'paid', paid_at = ? where id = ? and status = 'issued'", [paid.paid_at, paid.id])
    .changes === 0
    ? err({ kind: "invoice_stale" })
    : ok(paid);
```

Two requests that load the same issued invoice both decide `pay`; the second update matches zero rows and returns `invoice_stale`. The row, not the `Issued` value, retires the state.

```ts
// src/shell/net/conn.ts
declare const conn_open: unique symbol;

export type OpenConn = {
  readonly [conn_open]: true;
  readonly [Symbol.asyncDispose]: () => Promise<void>;
  readonly host: string;
  readonly socket: Socket;
};

export const open = async (host: string): Promise<Result<OpenConn, ConnectError>> => {
  const socket = await connect(host);
  if (socket === undefined) return err({ host, kind: "connect_refused" });
  // oxlint-disable-next-line typescript/consistent-type-assertions -- provenance: socket just connected
  return ok({ host, socket, [Symbol.asyncDispose]: () => socket.end() } as OpenConn);
};

export const send = (conn: OpenConn, bytes: Uint8Array): Promise<void> => conn.socket.write(bytes);

export const send_hello = async (host: string): Promise<Result<void, ConnectError>> => {
  const opened = await open(host);
  if (!opened.ok) return opened;
  await using conn = opened.value;
  await send(conn, new TextEncoder().encode("hello"));
  return ok(undefined);
};

// src/shell/db/with_tx.ts
declare const tx_open: unique symbol;

export type Tx = { readonly [tx_open]: true; readonly db: Database };

type Sync<T> = T extends PromiseLike<unknown> ? never : T;

export const with_tx = <T>(db: Database, f: (tx: Tx) => Sync<T>): Sync<T> => {
  db.run("begin");
  try {
    // oxlint-disable-next-line typescript/consistent-type-assertions -- provenance: begin just ran
    const value = f({ db } as Tx);
    db.run("commit");
    return value;
  } catch (e) {
    db.run("rollback");
    throw e;
  }
};
```

The open state is a provenance brand (Article III §2): only the function that performed the effect builds it. `with_tx` commits on return and rolls back on throw, so a `Tx` outlives its commit only if the callback stores it; an explicit `commit(tx)` inside `await using` leaves `tx` usable, and SQLite runs the next write outside the transaction and saves it. `Sync<T>` refuses an `async` callback (`Type 'Promise<number>' is not assignable to type 'never'`), so commit never runs before the work settles.

| Trap | What happens |
| --- | --- |
| Phantom `Conn<S>` with `S` in no field | Structural typing erases `S`: `Conn<"closed">` assigns to `Conn<"open">` |
| Reading a type-only `unique symbol` key | Compiles, then `ReferenceError` at runtime: the key exists only in types |
| Generic accumulator `Req<K>` for a builder | TS2322 on each transition; an object literal with required fields is the builder |
| `AsyncDisposable & { … }` built with `as` | TS2352; declare `[Symbol.asyncDispose]: () => Promise<void>` directly |
| `await` inside a transaction on one shared connection (`bun:sqlite`) | Other callers' statements run inside it and commit or roll back with it; `Sync<T>` on the callback makes it a compile error. A Postgres pool gives the transaction its own client and may take an `async` callback |

## Article V — authorization is part of the port's type

```ts
// src/shell/http/auth.ts
declare const principal_brand: unique symbol;

export type Principal = {
  readonly [principal_brand]: true;
  readonly org_id: OrgId;
  readonly user_id: UserId;
};

export const principal_from_session = (session: VerifiedSession): Principal =>
  // oxlint-disable-next-line typescript/consistent-type-assertions -- provenance: built only from a verified session
  ({ org_id: session.org_id, user_id: session.user_id }) as Principal;

interface InvoiceStore {
  find_by_id(args: { readonly id: InvoiceId; readonly principal: Principal }): Promise<Invoice | undefined>;
  list_for_org(args: { readonly principal: Principal }): Promise<readonly Invoice[]>;
}
```

A plain object literal typed `Principal` fails with TS2741; forging one
elsewhere needs an `as`.
