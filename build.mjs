// Builds the site from content/*.md into dist/.
// Every page is published twice: as HTML (/about/) and as plain Markdown (/about.md),
// plus llms.txt, llms-full.txt, sitemap.xml and JSON-LD for search engines and agents.
// Usage: node build.mjs [--drafts]

import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, cpSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { marked } from "marked";

const SITE = "https://ondrejfranek.cz";
const NAME = "Ondřej Franek";
const LINKEDIN = "https://www.linkedin.com/in/ofranek/";
const INCLUDE_DRAFTS = process.argv.includes("--drafts");
const OUT = "dist";

const PERSON = {
  "@type": "Person",
  "@id": `${SITE}/#person`,
  name: NAME,
  alternateName: ["Ondrej Franek", "Ondra Franek"],
  url: `${SITE}/`,
  jobTitle: "AI Innovation Lead",
  worksFor: { "@type": "Organization", name: "Etnetera", url: "https://www.etnetera.cz/" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Prague University of Economics and Business (VŠE)" },
  homeLocation: { "@type": "Place", name: "Prague, Czech Republic" },
  knowsAbout: [
    "AI agents",
    "AI automation",
    "Software delivery",
    "Project management",
    "Mobile app development",
    "App Store Optimization",
    "Agile contracts",
  ],
  sameAs: [LINKEDIN],
};

// ---------- content loading ----------

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".md") ? [p] : [];
  });
}

function parseFrontmatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { meta: {}, body: src };
  const meta = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i < 0) continue;
    let v = line.slice(i + 1).trim();
    if (v === "true") v = true;
    else if (v === "false") v = false;
    else v = v.replace(/^["']|["']$/g, "");
    meta[line.slice(0, i).trim()] = v;
  }
  return { meta, body: src.slice(m[0].length) };
}

// content/index.md -> "/", content/about.md -> "/about/", content/ideas/index.md -> "/ideas/"
function routeFor(file) {
  const rel = relative("content", file).replace(/\.md$/, "");
  if (rel === "index") return { url: "/", md: "/index.md" };
  const slug = rel.replace(/\/index$/, "");
  return { url: `/${slug}/`, md: `/${slug}.md` };
}

const pages = walk("content")
  .map((file) => {
    const { meta, body } = parseFrontmatter(readFileSync(file, "utf8"));
    return { file, meta, body, ...routeFor(file) };
  })
  .filter((p) => INCLUDE_DRAFTS || !p.meta.draft);

// A production build refuses to publish unfinished text
if (!INCLUDE_DRAFTS) {
  const unfinished = pages.filter((p) => p.body.includes("[TODO"));
  if (unfinished.length) {
    console.error(`Unfinished [TODO] in: ${unfinished.map((p) => p.file).join(", ")}`);
    console.error("Fill them in, or mark the page `draft: true`. Preview with: npm run preview");
    process.exit(1);
  }
}

const ideas = pages
  .filter((p) => p.url.startsWith("/ideas/") && p.url !== "/ideas/")
  .sort((a, b) => String(b.meta.date).localeCompare(String(a.meta.date)));

// {{ideas}} in any page expands to the list of published ideas
const ideasList = ideas
  .map((p) => `- [${p.meta.title}](${p.url}): ${p.meta.description}${p.meta.draft ? " **(draft)**" : ""}`)
  .join("\n") || "The first pieces are coming soon.";
for (const p of pages) p.body = p.body.replaceAll("{{ideas}}", ideasList);

// ---------- rendering ----------

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const NAV = [
  ["/", "Home"],
  ["/about/", "About"],
  ["/now/", "Now"],
  ["/talks/", "Talks"],
  ["/ideas/", "Ideas"],
];

function jsonLd(p) {
  const graph = [PERSON];
  if (p.url === "/") {
    graph.push({ "@type": "WebSite", "@id": `${SITE}/#website`, url: `${SITE}/`, name: NAME, inLanguage: "en", publisher: { "@id": PERSON["@id"] } });
    graph.push({ "@type": "ProfilePage", url: `${SITE}/`, mainEntity: { "@id": PERSON["@id"] } });
  } else if (p.url === "/about/") {
    graph.push({ "@type": "ProfilePage", url: `${SITE}/about/`, mainEntity: { "@id": PERSON["@id"] }, dateModified: p.meta.updated });
  } else if (ideas.includes(p)) {
    graph.push({
      "@type": "Article",
      headline: p.meta.title,
      description: p.meta.description,
      datePublished: p.meta.date,
      dateModified: p.meta.updated || p.meta.date,
      inLanguage: "en",
      url: `${SITE}${p.url}`,
      author: { "@id": PERSON["@id"] },
    });
  } else {
    graph.push({ "@type": "WebPage", url: `${SITE}${p.url}`, name: p.meta.title, description: p.meta.description, author: { "@id": PERSON["@id"] } });
  }
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
}

function html(p) {
  const title = p.url === "/" ? NAME : `${p.meta.title} · ${NAME}`;
  const nav = NAV.map(([href, label]) => {
    const current = p.url === href || (href !== "/" && p.url.startsWith(href));
    return `<a href="${href}"${current ? ' aria-current="page"' : ""}>${label}</a>`;
  }).join("");
  const dateLine = p.meta.date
    ? `<p class="meta">${p.meta.draft ? "<strong>Draft</strong> · " : ""}${esc(p.meta.date)}</p>`
    : p.meta.updated
      ? `<p class="meta">Updated ${esc(p.meta.updated)}</p>`
      : "";
  const footerLinks = [
    !p.meta.noindex && `<a href="${p.md}">This page as Markdown</a>`,
    `<a href="/llms.txt">llms.txt</a>`,
    `<a href="${LINKEDIN}">LinkedIn</a>`,
    `<a href="/legal/">Legal</a>`,
  ].filter(Boolean).join(" · ");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(p.meta.description)}">
<meta name="author" content="${NAME}">
${p.url === "/" ? '<meta name="google-site-verification" content="FQgikGDYLh5ZVMRzxKmxPx9nL3bY78EqqUmsQyQhtFU">\n' : ""}${p.meta.draft || p.meta.noindex ? '<meta name="robots" content="noindex">\n' : ""}<link rel="canonical" href="${SITE}${p.url}">
${p.meta.noindex ? "" : `<link rel="alternate" type="text/markdown" href="${p.md}" title="Markdown version">\n`}<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="${ideas.includes(p) ? "article" : "profile"}">
<meta property="og:title" content="${esc(p.meta.title)}">
<meta property="og:description" content="${esc(p.meta.description)}">
<meta property="og:url" content="${SITE}${p.url}">
<meta property="og:site_name" content="${NAME}">
<meta name="twitter:card" content="summary">
<script type="application/ld+json">${jsonLd(p)}</script>
<link rel="stylesheet" href="/style.css">
</head>
<body>
<header><nav>${nav}</nav></header>
<main>
${dateLine}
${marked.parse(p.body)}
</main>
<footer>
<p>${footerLinks}</p>
</footer>
</body>
</html>
`;
}

function markdown(p) {
  const head = [`Source: ${SITE}${p.url}`, p.meta.date && `Published: ${p.meta.date}`, p.meta.updated && `Updated: ${p.meta.updated}`]
    .filter(Boolean)
    .join(" · ");
  return `${p.body.trim()}\n\n---\n${head}\n`;
}

// ---------- write ----------

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync("static", OUT, { recursive: true });

const write = (path, data) => {
  const full = join(OUT, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, data);
};

for (const p of pages) {
  write(join(p.url, "index.html"), html(p));
  if (!p.meta.noindex) write(p.md, markdown(p));
}

const notFound = { url: "/404/", md: "/index.md", meta: { title: "Not found", description: "This page doesn't exist.", noindex: true }, body: "# Not found\n\nThis page doesn't exist. Try the [home page](/)." };
write("404.html", html(notFound));

// llms.txt (https://llmstxt.org)
const home = pages.find((p) => p.url === "/");
const core = pages.filter((p) => !ideas.includes(p) && p.url !== "/" && !p.meta.noindex);
const llms = `# ${NAME}

> ${home.meta.description}

Every page on this site is also available as plain Markdown: add \`.md\` to the path (for example ${SITE}/about.md). Full text of the whole site: ${SITE}/llms-full.txt

## Pages

- [Home](${SITE}/index.md): ${home.meta.description}
${core.map((p) => `- [${p.meta.title}](${SITE}${p.md}): ${p.meta.description}`).join("\n")}

## Ideas

${ideas.filter((p) => !p.meta.draft).map((p) => `- [${p.meta.title}](${SITE}${p.md}): ${p.meta.description}`).join("\n") || "- (none yet)"}

## Elsewhere

- [LinkedIn](${LINKEDIN})
`;
write("llms.txt", llms);

const full = pages
  .filter((p) => !p.meta.draft && !p.meta.noindex)
  .map((p) => markdown(p))
  .join("\n\n");
write("llms-full.txt", `# ${NAME}: full site text\n\n${full}`);

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
  .filter((p) => !p.meta.draft && !p.meta.noindex)
  .map((p) => `  <url><loc>${SITE}${p.url}</loc>${p.meta.updated || p.meta.date ? `<lastmod>${p.meta.updated || p.meta.date}</lastmod>` : ""}</url>`)
  .join("\n")}
</urlset>
`;
write("sitemap.xml", sitemap);

console.log(`Built ${pages.length} pages${INCLUDE_DRAFTS ? " (drafts included)" : ""} into ${OUT}/`);
