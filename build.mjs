// Builds the site from content/*.md into dist/.
// Every page is published twice: as HTML (/about/) and as plain Markdown (/about.md),
// plus llms.txt, llms-full.txt, feed.xml, sitemap.xml and JSON-LD for search engines and agents.
// Usage: node build.mjs [--drafts]

import { writeFileSync, mkdirSync, rmSync, cpSync } from "node:fs";
import { join, dirname } from "node:path";
import { marked } from "marked";
import {
  SITE,
  NAME,
  LINKEDIN,
  NOWNOWNOW,
  OUT,
  NAV,
  AVATAR,
  AVATAR_PAGES,
  REDIRECTS,
  PAGE_FIGURES,
  PERSON,
  loadPages,
  isIdea,
  isTalkNote,
  isArticle,
  byDateDesc,
} from "./site.mjs";

const INCLUDE_DRAFTS = process.argv.includes("--drafts");

// ---------- content loading ----------

const pages = loadPages({ includeDrafts: INCLUDE_DRAFTS });

// A production build refuses to publish unfinished text
if (!INCLUDE_DRAFTS) {
  const unfinished = pages.filter((p) => p.body.includes("[TODO"));
  if (unfinished.length) {
    console.error(`Unfinished [TODO] in: ${unfinished.map((p) => p.file).join(", ")}`);
    console.error("Fill them in, or mark the page `draft: true`. Preview with: npm run preview");
    process.exit(1);
  }
}

const ideas = pages.filter(isIdea).sort(byDateDesc);
const talkNotes = pages.filter(isTalkNote).sort(byDateDesc);
const articles = [...ideas, ...talkNotes].sort(byDateDesc);

// {{ideas}} in any page expands to the list of published ideas
const ideasList = ideas
  .map((p) => `- [${p.meta.title}](${p.url}): ${p.meta.description}${p.meta.draft ? " **(draft)**" : ""}`)
  .join("\n") || "The first pieces are coming soon.";
for (const p of pages) p.body = p.body.replaceAll("{{ideas}}", ideasList);

// ---------- rendering ----------

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const escXml = (s) => String(s ?? "").replace(/[&<>'"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&apos;", '"': "&quot;" })[c]);

function jsonLd(p) {
  const graph = [PERSON];
  if (p.url === "/") {
    graph.push({ "@type": "WebSite", "@id": `${SITE}/#website`, url: `${SITE}/`, name: NAME, inLanguage: "en", publisher: { "@id": PERSON["@id"] } });
    graph.push({ "@type": "ProfilePage", url: `${SITE}/`, mainEntity: { "@id": PERSON["@id"] } });
  } else if (p.url === "/about/") {
    graph.push({ "@type": "ProfilePage", url: `${SITE}/about/`, mainEntity: { "@id": PERSON["@id"] }, dateModified: p.meta.updated });
  } else if (isArticle(p)) {
    const figureImage = PAGE_FIGURES[p.url]?.fallback;
    graph.push({
      "@type": "Article",
      headline: p.meta.title,
      description: p.meta.description,
      datePublished: p.meta.date,
      dateModified: p.meta.updated || p.meta.date,
      inLanguage: "en",
      url: `${SITE}${p.url}`,
      ...(figureImage ? { image: `${SITE}${figureImage}` } : {}),
      author: { "@id": PERSON["@id"] },
    });
  } else {
    graph.push({ "@type": "WebPage", url: `${SITE}${p.url}`, name: p.meta.title, description: p.meta.description, author: { "@id": PERSON["@id"] } });
  }
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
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
  const ogType = p.url === "/" || p.url === "/about/"
    ? "profile"
    : isArticle(p)
      ? "article"
      : "website";
  const articleMeta = isArticle(p)
    ? [
        p.meta.date && `<meta property="article:published_time" content="${esc(p.meta.date)}">`,
        p.meta.updated && `<meta property="article:modified_time" content="${esc(p.meta.updated)}">`,
      ].filter(Boolean).join("\n")
    : "";
  const footerLinks = [
    !p.meta.noindex && `<a href="${p.md}" rel="nofollow">This page as Markdown</a>`,
    `<a href="/feed.xml">Feed</a>`,
    `<a href="/llms.txt" rel="nofollow">llms.txt</a>`,
    `<a href="${LINKEDIN}">LinkedIn</a>`,
    `<a href="/legal/">Legal</a>`,
  ].filter(Boolean).join(" · ");
  const bodyHtml = marked.parse(p.body);
  let mainHtml = `${dateLine}\n${bodyHtml}`;
  if (AVATAR_PAGES.has(p.url)) {
    const avatarHtml = `<picture>${AVATAR.avif ? `<source type="image/avif" srcset="${AVATAR.avif}">` : ""}<source type="image/webp" srcset="${AVATAR.webp}"><img class="avatar" src="${AVATAR.jpg}" alt="Portrait of ${esc(NAME)}" width="80" height="80" fetchpriority="high"></picture>`;
    const h1Match = bodyHtml.match(/^\s*(<h1(?:\s[^>]*)?>[\s\S]*?<\/h1>)\s*/i);
    mainHtml = h1Match
      ? `<div class="profile-head">\n${avatarHtml}\n<div>${dateLine}${h1Match[1]}</div>\n</div>\n${bodyHtml.slice(h1Match[0].length)}`
      : `${dateLine}\n${avatarHtml}\n${bodyHtml}`;
  }
  const figure = PAGE_FIGURES[p.url];
  if (figure) {
    const formatSrcset = (entries) => entries.map(([src, w]) => `${src} ${w}w`).join(", ");
    const sizesAttr = figure.sizes ? ` sizes="${esc(figure.sizes)}"` : "";
    const avifSource = figure.avif?.length
      ? `<source type="image/avif" srcset="${formatSrcset(figure.avif)}"${sizesAttr}>`
      : "";
    const webpSource = figure.webp?.length
      ? `<source type="image/webp" srcset="${formatSrcset(figure.webp)}"${sizesAttr}>`
      : "";
    const imgSrcset = figure.jpg?.length ? ` srcset="${formatSrcset(figure.jpg)}"${sizesAttr}` : "";
    const figureHtml = `<figure class="lead-figure">\n<picture>${avifSource}${webpSource}<img src="${figure.fallback}"${imgSrcset} alt="${esc(figure.alt)}" width="${figure.width}" height="${figure.height}" fetchpriority="high"></picture>\n<figcaption>${esc(figure.caption)}</figcaption>\n</figure>`;
    mainHtml = mainHtml.replace(/(<h1(?:\s[^>]*)?>[\s\S]*?<\/h1>)/i, `$1\n${figureHtml}`);
  }
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(p.meta.description)}">
<meta name="author" content="${esc(NAME)}">
${p.url === "/" ? '<meta name="google-site-verification" content="FQgikGDYLh5ZVMRzxKmxPx9nL3bY78EqqUmsQyQhtFU">\n' : ""}${p.meta.draft || p.meta.noindex ? '<meta name="robots" content="noindex">\n' : ""}<link rel="canonical" href="${SITE}${p.url}">
${p.meta.noindex ? "" : `<link rel="alternate" type="text/markdown" href="${p.md}" title="Markdown version">\n<link rel="alternate" type="application/atom+xml" href="/feed.xml" title="${esc(NAME)}">\n`}<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="${ogType}">
${articleMeta ? `${articleMeta}\n` : ""}<meta property="og:title" content="${esc(p.meta.title)}">
<meta property="og:description" content="${esc(p.meta.description)}">
<meta property="og:url" content="${SITE}${p.url}">
<meta property="og:site_name" content="${esc(NAME)}">
<meta property="og:image" content="${SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(NAME)} (${SITE.replace("https://", "")})">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}/og.png">
<script type="application/ld+json">${jsonLd(p)}</script>
<link rel="stylesheet" href="/style.css">
</head>
<body>
<header><nav>${nav}</nav></header>
<main>
${mainHtml}
</main>
<footer>
<p>${footerLinks}</p>
</footer>
</body>
</html>
`;
}

function redirectHtml(to) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Moved · ${esc(NAME)}</title>
<link rel="canonical" href="${SITE}${to}">
<meta http-equiv="refresh" content="0; url=${esc(to)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css">
<script>location.replace(${JSON.stringify(to)} + location.search + location.hash);</script>
</head>
<body>
<main><p>This page has moved to <a href="${esc(to)}">${esc(to)}</a>.</p></main>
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

const pageUrls = new Set(pages.map((p) => p.url));
for (const [from, to] of Object.entries(REDIRECTS)) {
  if (pageUrls.has(from)) {
    console.error(`Redirect source ${from} collides with an existing page`);
    process.exit(1);
  }
  write(join(from, "index.html"), redirectHtml(to));
}

const notFound = { url: "/404/", md: "/index.md", meta: { title: "Not found", description: "This page doesn't exist.", noindex: true }, body: "# Not found\n\nThis page doesn't exist. Try the [home page](/)." };
write("404.html", html(notFound));

const home = pages.find((p) => p.url === "/");
const navOrder = new Map(NAV.map(([href], i) => [href, i]));
const core = pages
  .filter((p) => !isArticle(p) && p.url !== "/" && !p.meta.noindex)
  .sort((a, b) => (navOrder.get(a.url) ?? 999) - (navOrder.get(b.url) ?? 999) || a.url.localeCompare(b.url));
const publishedIdeas = ideas.filter((p) => !p.meta.draft && !p.meta.noindex);
const publishedTalkNotes = talkNotes.filter((p) => !p.meta.draft && !p.meta.noindex);
const orderedPublic = [home, ...core, ...publishedIdeas, ...publishedTalkNotes]
  .filter((p) => p && !p.meta.draft && !p.meta.noindex);

// llms.txt (https://llmstxt.org)
const llms = `# ${NAME}

> ${home.meta.description}

Every page on this site is also available as plain Markdown: add \`.md\` to the path (for example ${SITE}/about.md). Full text of the whole site: ${SITE}/llms-full.txt · Atom feed: ${SITE}/feed.xml

## Pages

- [Home](${SITE}/index.md): ${home.meta.description}
${core.map((p) => `- [${p.meta.title}](${SITE}${p.md}): ${p.meta.description}`).join("\n")}

## Ideas

${publishedIdeas.map((p) => `- [${p.meta.title}](${SITE}${p.md}): ${p.meta.description}`).join("\n") || "- (none yet)"}

## Talks, podcasts and hackathons

${publishedTalkNotes.map((p) => `- [${p.meta.title}](${SITE}${p.md}): ${p.meta.description}`).join("\n") || "- (none yet)"}

## Elsewhere

- [LinkedIn](${LINKEDIN})
- [NowNowNow](${NOWNOWNOW})
`;
write("llms.txt", llms);

const full = orderedPublic.map((p) => markdown(p)).join("\n\n");
write("llms-full.txt", `# ${NAME}: full site text\n\n${full}`);

const feedArticles = articles.filter((p) => !p.meta.draft && !p.meta.noindex && p.meta.date);
const latestFeedDate = feedArticles
  .map((p) => String(p.meta.updated || p.meta.date || ""))
  .filter(Boolean)
  .sort()
  .at(-1) || String(home?.meta?.updated || "2026-01-01");

const feed = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en">
  <id>${SITE}/</id>
  <title>${escXml(NAME)}</title>
  <subtitle>${escXml(home.meta.description)}</subtitle>
  <link href="${SITE}/feed.xml" rel="self" type="application/atom+xml"/>
  <link href="${SITE}/" rel="alternate" type="text/html"/>
  <updated>${escXml(latestFeedDate)}T00:00:00Z</updated>
  <author>
    <name>${escXml(NAME)}</name>
    <uri>${SITE}/</uri>
  </author>
${feedArticles
  .map(
    (p) => `  <entry>
    <id>${SITE}${p.url}</id>
    <title>${escXml(p.meta.title)}</title>
    <link href="${SITE}${p.url}" rel="alternate" type="text/html"/>
    <published>${escXml(p.meta.date)}T00:00:00Z</published>
    <updated>${escXml(p.meta.updated || p.meta.date)}T00:00:00Z</updated>
    <category term="${isTalkNote(p) ? "talks" : "ideas"}"/>
    <summary>${escXml(p.meta.description)}</summary>
    <content type="html">${escXml(marked.parse(p.body))}</content>
  </entry>`
  )
  .join("\n")}
</feed>
`;
write("feed.xml", feed);

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${orderedPublic
  .map((p) => `  <url><loc>${SITE}${p.url}</loc>${p.meta.updated || p.meta.date ? `<lastmod>${p.meta.updated || p.meta.date}</lastmod>` : ""}</url>`)
  .join("\n")}
</urlset>
`;
write("sitemap.xml", sitemap);

console.log(`Built ${pages.length} pages${INCLUDE_DRAFTS ? " (drafts included)" : ""} into ${OUT}/`);
