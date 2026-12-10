// After `next build`: gives each page in out/sitemap.xml its own <lastmod>,
// the day its text last changed.
//
// The text is the page's <main> (no header, footer or scripts), so a change to
// the menu or a new build doesn't move every date. data/lastmod.json keeps a
// hash and a date per path; a page whose hash changed gets today's date. Run
// the build locally and commit data/lastmod.json with the change, so the dates
// stay put on Cloudflare's build.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = "out";
const STORE = join("data", "lastmod.json");
const sitemapPath = join(OUT, "sitemap.xml");
if (!existsSync(sitemapPath)) {
  console.log("lastmod: no out/sitemap.xml, skipped");
  process.exit(0);
}

const today = new Date().toISOString().slice(0, 10);
const old = existsSync(STORE) ? JSON.parse(readFileSync(STORE, "utf8")) : {};
const next = {};
let changed = 0;

function fileFor(path) {
  if (path === "/") return join(OUT, "index.html");
  const p = decodeURIComponent(path).replace(/\/$/, "");
  return join(OUT, `${p}.html`);
}

function pageText(html) {
  const m = /<main\b[^>]*>([\s\S]*)<\/main>/i.exec(html);
  return (m ? m[1] : html)
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

let xml = readFileSync(sitemapPath, "utf8");
xml = xml.replace(/<url>\s*<loc>([^<]+)<\/loc>/g, (whole, loc) => {
  const path = new URL(loc).pathname;
  const file = fileFor(path);
  if (!existsSync(file)) return whole;
  const hash = createHash("sha1").update(pageText(readFileSync(file, "utf8"))).digest("hex").slice(0, 16);
  const prev = old[path];
  const date = prev && prev.h === hash ? prev.d : today;
  if (!prev || prev.h !== hash) changed++;
  next[path] = { h: hash, d: date };
  return `${whole}\n<lastmod>${date}</lastmod>`;
});

writeFileSync(sitemapPath, xml);
const sorted = Object.fromEntries(Object.keys(next).sort().map((k) => [k, next[k]]));
writeFileSync(STORE, `${JSON.stringify(sorted, null, 0).replace(/},"/g, '},\n"')}\n`);
console.log(`lastmod: ${Object.keys(next).length} pages, ${changed} new or changed`);
