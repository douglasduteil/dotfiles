export {};

const query = process.argv.slice(2).join(" ").trim();
if (query.length === 0) {
  console.error("usage: bun propose_gif.ts <query>");
  process.exit(1);
}

const response = await fetch(`https://giphy.com/search/${encodeURIComponent(query)}`);
if (!response.ok) {
  console.error(`giphy search failed: ${response.status} ${response.statusText}`);
  process.exit(1);
}

const html = await response.text();
let gif_id: string | undefined;
let alt = query;
for (const [tag] of html.matchAll(/<img\b[^>]*class="[^"]*giphy-gif-img[^"]*"[^>]*>/g)) {
  const id = /\/([A-Za-z0-9]+)\/(?:giphy|200)\.gif/.exec(tag)?.[1];
  if (!id) continue;
  gif_id = id;
  alt = /alt="([^"]*)"/.exec(tag)?.[1] ?? query;
  break;
}

if (!gif_id) {
  console.error(`no giphy result for: ${query}`);
  process.exit(1);
}

const safe_alt = alt
  .replaceAll("&", "&amp;")
  .replaceAll('"', "&quot;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;");

console.log(`<p align="center">
    <img src="https://media.giphy.com/media/${gif_id}/giphy.gif" alt="${safe_alt}">
</p>`);
