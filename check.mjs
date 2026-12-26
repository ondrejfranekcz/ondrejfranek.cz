import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  SITE,
  OUT,
  AVATAR,
  AVATAR_PAGES,
  REDIRECTS,
  PAGE_FIGURES,
  PERSON,
  ALLOWED_META_KEYS,
  loadPages,
  isArticle,
} from "./site.mjs";

const errors = [];
const addError = (where, message) => errors.push(`${where}: ${message}`);

function isValidIsoDate(val) {
  if (typeof val !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const [y, m, d] = val.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function stripFencedCode(md) {
  return md.replace(/```[\s\S]*?```/g, "");
}

function walkHtml(dir) {
  return readdirSync(dir)
    .sort()
    .flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? walkHtml(p) : f.endsWith(".html") ? [p] : [];
    });
}

function targetExistsInDist(href) {
  const clean = href.split("#")[0].split("?")[0];
  if (!clean.startsWith("/") || clean.startsWith("//")) return true;
  if (clean === "/") return existsSync(join(OUT, "index.html"));
  const rel = clean.replace(/^\/+/, "");
  const direct = join(OUT, rel);
  if (existsSync(direct) && statSync(direct).isFile()) return true;
  const asIndex = join(OUT, rel, "index.html");
  if (existsSync(asIndex) && statSync(asIndex).isFile()) return true;
  return false;
}

const PRIVACY_PATTERNS = [
  /\/Users\/ondrej/i,
  /Personal\/career/i,
  /~\/Personal/i,
  /~\/Documents\/Obsidian/i,
  /Sille Hassert/i,
  /TechBBQ 2027/i,
  /\bBrella\b/i,
  /open to work/i,
  /looking for a new job/i,
];

const allPages = loadPages({ includeDrafts: true });
const seenUrls = new Map();

// 1. Frontmatter, routing, voice & privacy checks on content/
for (const p of allPages) {
  if (!p.hasFrontmatter) {
    addError(p.file, "missing YAML frontmatter block");
  }
  if (typeof p.meta.title !== "string" || !p.meta.title.trim()) {
    addError(p.file, "frontmatter missing non-empty string `title`");
  }
  if (typeof p.meta.description !== "string" || !p.meta.description.trim()) {
    addError(p.file, "frontmatter missing non-empty string `description`");
  }
  for (const key of Object.keys(p.meta)) {
    if (!ALLOWED_META_KEYS.has(key)) {
      addError(p.file, `unknown frontmatter key \`${key}\``);
    }
  }
  if (isArticle(p) && !isValidIsoDate(p.meta.date)) {
    addError(p.file, `article missing valid YYYY-MM-DD \`date\` (got ${JSON.stringify(p.meta.date)})`);
  } else if (p.meta.date !== undefined && !isValidIsoDate(p.meta.date)) {
    addError(p.file, `invalid YYYY-MM-DD \`date\` (got ${JSON.stringify(p.meta.date)})`);
  }
  if (p.meta.updated !== undefined && !isValidIsoDate(p.meta.updated)) {
    addError(p.file, `invalid YYYY-MM-DD \`updated\` (got ${JSON.stringify(p.meta.updated)})`);
  }
  if (seenUrls.has(p.url)) {
    addError(p.file, `duplicate route ${p.url} (already claimed by ${seenUrls.get(p.url)})`);
  } else {
    seenUrls.set(p.url, p.file);
  }
  if (/fránek/i.test(readFileSync(p.file, "utf8"))) {
    addError(p.file, "name spelling error: use Franek, not Fránek");
  }

  if (p.meta.draft) continue;

  if (p.body.includes("[TODO")) {
    addError(p.file, "unpublished page contains `[TODO`");
  }

  const prose = `${p.meta.title ?? ""}\n${p.meta.description ?? ""}\n${stripFencedCode(p.body)}`;

  if (prose.includes("—")) {
    addError(p.file, "contains em-dash (`—`)");
  }
  if (/(?<!\d)–|–(?!\d)/.test(prose)) {
    addError(p.file, "contains non-numeric en-dash (`–`)");
  }
  for (const [idx, line] of prose.split(/\r?\n/).entries()) {
    const withoutBullet = line.replace(/^\s*-\s+/, "");
    if (/ - /.test(withoutBullet)) {
      addError(p.file, `line ${idx + 1} contains spaced hyphen (\` - \`)`);
    }
  }
  for (const re of PRIVACY_PATTERNS) {
    const m = prose.match(re);
    if (m) {
      addError(p.file, `matches privacy blocklist pattern (${m[0]})`);
    }
  }
}

for (const codeFile of ["site.mjs", "build.mjs"]) {
  if (/fránek/i.test(readFileSync(codeFile, "utf8"))) {
    addError(codeFile, "name spelling error: use Franek, not Fránek");
  }
}

// 2. Built output checks in dist/
const avatarFiles = Object.values(AVATAR).map((p) => p.replace(/^\/+/, ""));
const figureEntries = Object.values(PAGE_FIGURES);
const figurePaths = (fig) => [
  ...(fig.avif ?? []).map(([p]) => p),
  ...(fig.webp ?? []).map(([p]) => p),
  ...(fig.jpg ?? []).map(([p]) => p),
  ...(fig.fallback ? [fig.fallback] : []),
];
const figureFiles = [...new Set(figureEntries.flatMap(figurePaths))].map((p) => p.replace(/^\/+/, ""));
const requiredDistFiles = [
  "sitemap.xml",
  "feed.xml",
  "llms.txt",
  "llms-full.txt",
  "robots.txt",
  "CNAME",
  "og.png",
  ...avatarFiles,
  ...figureFiles,
  "404.html",
];
for (const rel of requiredDistFiles) {
  if (!existsSync(join(OUT, rel))) {
    addError(join(OUT, rel), "required built file missing");
  }
}

const ogPath = join(OUT, "og.png");
if (existsSync(ogPath)) {
  const buf = readFileSync(ogPath);
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 8 || !buf.subarray(0, 8).equals(pngSig)) {
    addError(ogPath, "invalid PNG magic bytes");
  }
}

const uniqueRel = (paths) => [...new Set(paths.filter(Boolean).map((p) => p.replace(/^\/+/, "")))];

for (const rel of uniqueRel([
  AVATAR.jpg,
  ...figureEntries.flatMap((f) => [
    ...(f.jpg ?? []).map(([p]) => p),
    ...(f.fallback?.endsWith(".jpg") ? [f.fallback] : []),
  ]),
])) {
  const full = join(OUT, rel);
  if (!existsSync(full)) continue;
  const buf = readFileSync(full);
  if (buf.length < 3 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) {
    addError(full, "invalid JPEG magic bytes");
  }
}

for (const rel of uniqueRel([
  AVATAR.webp,
  ...figureEntries.flatMap((f) => (f.webp ?? []).map(([p]) => p)),
])) {
  const full = join(OUT, rel);
  if (!existsSync(full)) continue;
  const buf = readFileSync(full);
  if (
    buf.length < 12 ||
    buf.subarray(0, 4).toString("ascii") !== "RIFF" ||
    buf.subarray(8, 12).toString("ascii") !== "WEBP"
  ) {
    addError(full, "invalid WebP magic bytes");
  }
}

for (const rel of uniqueRel([
  AVATAR.avif,
  ...figureEntries.flatMap((f) => (f.avif ?? []).map(([p]) => p)),
])) {
  const full = join(OUT, rel);
  if (!existsSync(full)) continue;
  const buf = readFileSync(full);
  if (
    buf.length < 16 ||
    buf.subarray(4, 8).toString("ascii") !== "ftyp" ||
    !/avi[fs]/.test(buf.subarray(8, 32).toString("ascii"))
  ) {
    addError(full, "invalid AVIF header");
  }
}

const xmlChecks = [
  ["sitemap.xml", "</urlset>"],
  ["feed.xml", "</feed>"],
];
for (const [rel, closingTag] of xmlChecks) {
  const full = join(OUT, rel);
  if (!existsSync(full)) continue;
  const xml = readFileSync(full, "utf8");
  if (!xml.startsWith("<?xml")) {
    addError(full, "missing <?xml declaration");
  }
  if (!xml.includes(closingTag)) {
    addError(full, `missing closing root tag ${closingTag}`);
  }
  if (/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(xml)) {
    addError(full, "contains unescaped ampersand");
  }
}

const excludedPages = allPages.filter((p) => p.meta.draft || p.meta.noindex);
for (const indexFile of ["sitemap.xml", "feed.xml", "llms.txt"]) {
  const full = join(OUT, indexFile);
  if (!existsSync(full)) continue;
  const text = readFileSync(full, "utf8");
  for (const p of excludedPages) {
    if (text.includes(`${SITE}${p.url}`) || text.includes(`${SITE}${p.md}`)) {
      addError(full, `leaks excluded (${p.meta.draft ? "draft" : "noindex"}) URL ${p.url}`);
    }
  }
}

const publishedPages = allPages.filter((p) => !p.meta.draft);
const publicPages = publishedPages.filter((p) => !p.meta.noindex);

for (const p of publicPages) {
  const htmlFile = join(OUT, p.url, "index.html");
  const mdFile = join(OUT, p.md);
  if (!existsSync(mdFile)) {
    addError(mdFile, "missing Markdown twin for public page");
  }
  if (!existsSync(htmlFile)) {
    addError(htmlFile, "missing built HTML file for public page");
    continue;
  }
  const htmlSrc = readFileSync(htmlFile, "utf8");
  const h1Count = (htmlSrc.match(/<h1(?:\s|>)/gi) || []).length;
  if (h1Count !== 1) {
    addError(htmlFile, `expected 1 <h1>, found ${h1Count}`);
  }
  const expectedCanonical = `<link rel="canonical" href="${SITE}${p.url}">`;
  if (!htmlSrc.includes(expectedCanonical)) {
    addError(htmlFile, `missing canonical link ${expectedCanonical}`);
  }
  if (htmlSrc.includes("http://localhost")) {
    addError(htmlFile, "contains http://localhost");
  }
  if (!htmlSrc.includes(`<a href="${p.md}" rel="nofollow">`)) {
    addError(htmlFile, `missing rel="nofollow" on Markdown twin link ${p.md}`);
  }
  if (!htmlSrc.includes('<a href="/llms.txt" rel="nofollow">')) {
    addError(htmlFile, 'missing rel="nofollow" on /llms.txt link');
  }
  if (!htmlSrc.includes(`<meta property="og:image" content="${SITE}/og.png">`)) {
    addError(htmlFile, "missing og:image meta tag");
  }
  const ldMatches = [...htmlSrc.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
  if (!ldMatches.length) {
    addError(htmlFile, "missing JSON-LD script block");
  }
  for (const [, rawJson] of ldMatches) {
    try {
      const parsed = JSON.parse(rawJson);
      if (p.url === "/") {
        const person = parsed["@graph"]?.find((n) => n["@id"] === PERSON["@id"]);
        if (!person || person.image !== PERSON.image) {
          addError(htmlFile, `JSON-LD Person missing expected image ${PERSON.image}`);
        }
        for (const sameAsUrl of PERSON.sameAs) {
          if (!Array.isArray(person?.sameAs) || !person.sameAs.includes(sameAsUrl)) {
            addError(htmlFile, `JSON-LD Person missing expected sameAs ${sameAsUrl}`);
          }
        }
      }
    } catch (err) {
      addError(htmlFile, `invalid JSON-LD: ${err.message}`);
    }
  }
}

const publicUrlSet = new Set(publicPages.map((p) => p.url));
for (const [from, to] of Object.entries(REDIRECTS)) {
  if (!from.startsWith("/") || !from.endsWith("/")) {
    addError("site.mjs", `redirect source must start and end with '/': ${from}`);
    continue;
  }
  if (!to.startsWith("/") || !to.endsWith("/")) {
    addError("site.mjs", `redirect target must start and end with '/': ${to}`);
  }
  if (from === to) {
    addError("site.mjs", `redirect source equals target: ${from}`);
  }
  if (seenUrls.has(from)) {
    addError("site.mjs", `redirect source ${from} collides with ${seenUrls.get(from)}`);
  }
  if (!publicUrlSet.has(to)) {
    addError("site.mjs", `redirect target ${to} is not a public page`);
  }
  const stubFile = join(OUT, from, "index.html");
  if (!existsSync(stubFile)) {
    addError(stubFile, `missing redirect stub for ${from} -> ${to}`);
  } else {
    const stubHtml = readFileSync(stubFile, "utf8");
    const expectedRefresh = `<meta http-equiv="refresh" content="0; url=${to}">`;
    if (!stubHtml.includes(expectedRefresh)) {
      addError(stubFile, `missing meta refresh ${expectedRefresh}`);
    }
    const expectedCanonical = `<link rel="canonical" href="${SITE}${to}">`;
    if (!stubHtml.includes(expectedCanonical)) {
      addError(stubFile, `missing canonical link ${expectedCanonical}`);
    }
    if (/noindex/i.test(stubHtml)) {
      addError(stubFile, "redirect stub must not contain noindex");
    }
  }
  const twinFile = join(OUT, `${from.slice(0, -1)}.md`);
  if (existsSync(twinFile)) {
    addError(twinFile, `redirect source ${from} must not emit a Markdown twin`);
  }
  for (const indexFile of ["sitemap.xml", "feed.xml", "llms.txt"]) {
    const full = join(OUT, indexFile);
    if (!existsSync(full)) continue;
    if (readFileSync(full, "utf8").includes(`${SITE}${from}`)) {
      addError(full, `leaks redirect URL ${from}`);
    }
  }
}

const robotsPath = join(OUT, "robots.txt");
if (existsSync(robotsPath)) {
  const robotsText = readFileSync(robotsPath, "utf8");
  const stanzas = robotsText
    .split(/\r?\n\s*\r?\n/)
    .map((block) =>
      block
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith("#"))
    )
    .filter((lines) => lines.length);
  const stanzaFor = (ua) =>
    stanzas.find((lines) => lines.some((l) => l.toLowerCase() === `user-agent: ${ua.toLowerCase()}`));

  const googlebotStanza = stanzaFor("Googlebot");
  if (!googlebotStanza) {
    addError(robotsPath, "missing User-agent: Googlebot stanza");
  } else {
    for (const rule of ["Disallow: /*.md$", "Disallow: /llms.txt", "Disallow: /llms-full.txt"]) {
      if (!googlebotStanza.includes(rule)) {
        addError(robotsPath, `Googlebot stanza missing \`${rule}\``);
      }
    }
  }
  for (const ua of ["*", "Google-Extended"]) {
    const stanza = stanzaFor(ua);
    if (!stanza) {
      addError(robotsPath, `missing User-agent: ${ua} stanza`);
      continue;
    }
    if (!stanza.includes("Allow: /")) {
      addError(robotsPath, `User-agent: ${ua} stanza missing \`Allow: /\``);
    }
    if (stanza.includes("Disallow: /*.md$")) {
      addError(robotsPath, `User-agent: ${ua} stanza must not disallow /*.md$`);
    }
  }
  if (!stanzas.some((lines) => lines.includes(`Sitemap: ${SITE}/sitemap.xml`))) {
    addError(robotsPath, `missing Sitemap: ${SITE}/sitemap.xml`);
  }
}

for (const p of publishedPages) {
  const htmlFile = join(OUT, p.url, "index.html");
  if (!existsSync(htmlFile)) continue;
  const htmlSrc = readFileSync(htmlFile, "utf8");
  const hasAvatar = htmlSrc.includes('class="avatar"');
  if (AVATAR_PAGES.has(p.url)) {
    if (!hasAvatar) {
      addError(htmlFile, 'expected portrait image with class="avatar"');
    }
    if (!htmlSrc.includes(`src="${AVATAR.jpg}"`)) {
      addError(htmlFile, `missing avatar fallback src="${AVATAR.jpg}"`);
    }
    const h1Count = (htmlSrc.match(/<h1(?:\s|>)/gi) || []).length;
    if (h1Count !== 1) {
      addError(htmlFile, `expected 1 <h1>, found ${h1Count}`);
    }
  } else if (hasAvatar) {
    addError(htmlFile, "unexpected portrait image outside AVATAR_PAGES");
  }
  const fig = PAGE_FIGURES[p.url];
  const hasLeadFigure = htmlSrc.includes('class="lead-figure"');
  if (fig) {
    if (!hasLeadFigure) {
      addError(htmlFile, 'expected lead figure with class="lead-figure"');
    }
    if (!htmlSrc.includes(`src="${fig.fallback}"`)) {
      addError(htmlFile, `missing lead figure fallback src="${fig.fallback}"`);
    }
  } else if (hasLeadFigure) {
    addError(htmlFile, "unexpected lead figure outside PAGE_FIGURES");
  }
}

for (const textRel of ["index.md", "llms-full.txt"]) {
  const full = join(OUT, textRel);
  if (existsSync(full) && readFileSync(full, "utf8").includes("ondrej-franek.")) {
    addError(full, "Markdown/text output must not embed portrait asset");
  }
}

const llmsFullPath = join(OUT, "llms-full.txt");
const llmsFullText = existsSync(llmsFullPath) ? readFileSync(llmsFullPath, "utf8") : "";
for (const [url, fig] of Object.entries(PAGE_FIGURES)) {
  const page = publishedPages.find((p) => p.url === url);
  if (!page) continue;
  const assetNames = uniqueRel(figurePaths(fig));
  const twinPath = join(OUT, page.md);
  const twinText = !page.meta.noindex && existsSync(twinPath) ? readFileSync(twinPath, "utf8") : "";
  for (const name of assetNames) {
    if (twinText.includes(name)) {
      addError(twinPath, `Markdown twin must not embed figure asset ${name}`);
    }
    if (llmsFullText.includes(name)) {
      addError(llmsFullPath, `llms-full.txt must not embed figure asset ${name}`);
    }
  }
}

// 3. Internal link checks across published markdown and built HTML
for (const p of publishedPages) {
  const body = stripFencedCode(p.body);
  for (const m of body.matchAll(/\]\((\/[^)\s]+)/g)) {
    const href = m[1];
    if (!targetExistsInDist(href)) {
      addError(p.file, `broken internal markdown link ${href}`);
    }
  }
}

if (existsSync(OUT)) {
  for (const htmlFile of walkHtml(OUT)) {
    const htmlSrc = readFileSync(htmlFile, "utf8");
    for (const m of htmlSrc.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const ref = m[1];
      if (!ref.startsWith("/") || ref.startsWith("//")) continue;
      if (!targetExistsInDist(ref)) {
        addError(htmlFile, `broken internal asset or link ${ref}`);
      }
    }
    for (const m of htmlSrc.matchAll(/srcset="([^"]+)"/g)) {
      for (const candidate of m[1].split(",")) {
        const url = candidate.trim().split(/\s+/)[0];
        if (!url || !url.startsWith("/") || url.startsWith("//")) continue;
        if (!targetExistsInDist(url)) {
          addError(htmlFile, `broken internal srcset target ${url}`);
        }
      }
    }
  }
}

if (errors.length) {
  console.error(`Site check failed (${errors.length} error${errors.length === 1 ? "" : "s"}):`);
  for (const err of errors) {
    console.error(`- ${err}`);
  }
  process.exit(1);
}

console.log(
  `Checks passed: ${allPages.length} content files (${publishedPages.length} published, ${allPages.length - publishedPages.length} drafts), ${publicPages.length} public pages verified.`
);
