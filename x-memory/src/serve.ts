import { Database } from "bun:sqlite";

export interface ServedDatabase {
  label: string;
  path: string;
  slug: string;
}

const PAGE_SIZE = 50;

const escape = (value: unknown) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const ident = (name: string) => `"${name.replaceAll('"', '""')}"`;

function page(title: string, body: string): Response {
  return new Response(
    `<!doctype html><meta charset="utf-8"><title>${escape(title)}</title>
<style>body{font:14px system-ui;margin:1.5em}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:2px 6px;vertical-align:top;text-align:left;white-space:pre-wrap;max-width:60ch}textarea{width:100%;font:13px monospace}</style>
<p><a href="/">x-memory</a></p><h1>${escape(title)}</h1>${body}`,
    { headers: { "content-type": "text/html; charset=utf-8" } },
  );
}

function rowsTable(rows: Record<string, unknown>[]): string {
  const [first] = rows;
  if (!first) return "<p>No rows.</p>";
  const columns = Object.keys(first);
  return `<table><tr>${columns.map((c) => `<th>${escape(c)}</th>`).join("")}</tr>${rows
    .map(
      (r) =>
        `<tr>${columns.map((c) => `<td>${escape(r[c])}</td>`).join("")}</tr>`,
    )
    .join("")}</table>`;
}

function tableNames(db: Database): string[] {
  return db
    .query<{ name: string }, []>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    )
    .all()
    .map((t) => t.name);
}

function overview(d: ServedDatabase, db: Database): string {
  const tables = tableNames(db).map((name) => {
    const count =
      db
        .query<{ count: number }, []>(
          `SELECT count(*) AS count FROM ${ident(name)}`,
        )
        .get()?.count ?? 0;
    return `<li><a href="/${d.slug}/${encodeURIComponent(name)}">${escape(name)}</a> (${count})</li>`;
  });
  return `<h2>${escape(d.label)}</h2><p><code>${escape(d.path)}</code> · <a href="/${d.slug}">SQL</a></p><ul>${tables.join("")}</ul>`;
}

function tableView(
  d: ServedDatabase,
  db: Database,
  name: string,
  url: URL,
): Response {
  const columns = db
    .query<{ name: string }, []>(`PRAGMA table_info(${ident(name)})`)
    .all()
    .map((c) => c.name);
  const q = url.searchParams.get("q") ?? "";
  const offset = Math.max(0, Number(url.searchParams.get("offset")) || 0);
  const filter = columns
    .map((c) => `CAST(${ident(c)} AS TEXT) LIKE $q`)
    .join(" OR ");
  const rows = db
    .query<Record<string, unknown>, { $q: string | null }>(
      `SELECT * FROM ${ident(name)} WHERE $q IS NULL OR ${filter} LIMIT ${PAGE_SIZE + 1} OFFSET ${offset}`,
    )
    .all({ $q: q ? `%${q}%` : null });
  const link = (to: number) =>
    `?${new URLSearchParams({ offset: String(to), q })}`;
  const nav = [
    offset > 0
      ? `<a href="${link(Math.max(0, offset - PAGE_SIZE))}">previous</a>`
      : "",
    rows.length > PAGE_SIZE
      ? `<a href="${link(offset + PAGE_SIZE)}">next</a>`
      : "",
  ].join(" ");
  return page(
    `${d.label} · ${name}`,
    `<form><input name="q" value="${escape(q)}" placeholder="filter any column"> <button>Filter</button></form>
<p>${nav}</p>${rowsTable(rows.slice(0, PAGE_SIZE))}<p>${nav}</p>`,
  );
}

function sqlView(d: ServedDatabase, db: Database, url: URL): Response {
  const sql = url.searchParams.get("sql") ?? "";
  let result = "";
  if (sql) {
    try {
      result = rowsTable(db.query<Record<string, unknown>, []>(sql).all());
    } catch (error) {
      result = `<p><strong>${escape(error instanceof Error ? error.message : error)}</strong></p>`;
    }
  }
  return page(
    `${d.label} · SQL`,
    `<p>Read-only connection.</p><form><textarea name="sql" rows="6">${escape(sql)}</textarea><button>Run</button></form>${result}`,
  );
}

function withDatabase<T>(d: ServedDatabase, use: (db: Database) => T): T {
  const db = new Database(d.path, { readonly: true });
  try {
    return use(db);
  } finally {
    db.close();
  }
}

export function serveDatabases({
  databases,
  port,
}: {
  databases: ServedDatabase[];
  port: number;
}) {
  return Bun.serve({
    fetch(request, server) {
      const host = request.headers.get("host");
      if (host !== `127.0.0.1:${server.port}` && host !== `localhost:${server.port}`)
        return new Response("Forbidden host", { status: 403 });
      const url = new URL(request.url);
      if (url.pathname === "/")
        return page(
          "x-memory databases",
          databases
            .map((d) => withDatabase(d, (db) => overview(d, db)))
            .join(""),
        );
      const [slug, rawTable] = url.pathname.slice(1).split("/");
      const served = databases.find((d) => d.slug === slug);
      if (!served) return new Response("Not found", { status: 404 });
      return withDatabase(served, (db) => {
        if (!rawTable) return sqlView(served, db, url);
        const name = decodeURIComponent(rawTable);
        if (!tableNames(db).includes(name))
          return new Response("Not found", { status: 404 });
        return tableView(served, db, name, url);
      });
    },
    hostname: "127.0.0.1",
    port,
  });
}
