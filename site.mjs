import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

export const SITE = "https://ondrejfranek.cz";
export const NAME = "Ondřej Franek";
export const LINKEDIN = "https://www.linkedin.com/in/ofranek/";
export const NOWNOWNOW = "https://nownownow.com/p/py5R";
export const OUT = "dist";

export const NAV = [
  ["/", "Home"],
  ["/about/", "About"],
  ["/now/", "Now"],
  ["/talks/", "Talks"],
  ["/ideas/", "Ideas"],
];

export const AVATAR = {
  avif: "/ondrej-franek.avif",
  webp: "/ondrej-franek.webp",
  jpg: "/ondrej-franek.jpg",
};
export const AVATAR_PAGES = new Set(["/", "/hi/"]);

export const REDIRECTS = {
  "/ideas/ai-for-software-clients-2026/": "/talks/ai-for-software-clients-2026/",
  "/ideas/race2code-2023/": "/talks/race2code-2023/",
  "/ideas/synergy-hackathon-dgtl-2026/": "/talks/synergy-hackathon-dgtl-2026/",
};

export const PAGE_FIGURES = {
  "/talks/techrekpodden-331/": {
    avif: [
      ["/techrekpodden-331-640.avif", 640],
      ["/techrekpodden-331-1280.avif", 1280],
    ],
    webp: [
      ["/techrekpodden-331-640.webp", 640],
      ["/techrekpodden-331-1280.webp", 1280],
    ],
    jpg: [
      ["/techrekpodden-331-640.jpg", 640],
      ["/techrekpodden-331-1280.jpg", 1280],
    ],
    fallback: "/techrekpodden-331-1280.jpg",
    sizes: "(max-width: 40rem) calc(100vw - 32px), 608px",
    width: 1280,
    height: 720,
    alt: "Ondřej Franek and Carl-Johan Hamilton standing side by side in the Ants office in Stockholm",
    caption: "With Carl-Johan Hamilton in Stockholm after recording. Photo: Ants Tech Recruiters.",
  },
};

export const ALLOWED_META_KEYS = new Set([
  "title",
  "description",
  "date",
  "updated",
  "draft",
  "noindex",
  "tags",
]);

export const PERSON = {
  "@type": "Person",
  "@id": `${SITE}/#person`,
  name: NAME,
  alternateName: ["Ondrej Franek", "Ondra Franek"],
  url: `${SITE}/`,
  image: `${SITE}${AVATAR.jpg}`,
  jobTitle: "AI Innovation Lead",
  worksFor: { "@type": "Organization", name: "Etnetera", url: "https://www.etnetera.cz/" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Prague University of Economics and Business (VŠE)" },
  homeLocation: { "@type": "Place", name: "Prague, Czech Republic" },
  knowsAbout: [
    "Enterprise AI adoption",
    "AI agents",
    "Software delivery",
    "Pre-sales",
    "Customer success",
    "B2B partnerships",
    "Agile contracts",
  ],
  sameAs: [LINKEDIN, NOWNOWNOW],
};

export function walk(dir) {
  return readdirSync(dir)
    .sort()
    .flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? walk(p) : p.endsWith(".md") ? [p] : [];
    });
}

function stripQuotes(v) {
  return v.replace(/^(["'])([\s\S]*)\1$/, "$2");
}

export function parseFrontmatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!m) return { hasFrontmatter: false, meta: {}, body: src };
  const meta = {};
  let listKey = null;
  for (const rawLine of m[1].split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const listItem = rawLine.match(/^\s+-\s+(.+)$/);
    if (listItem && listKey) {
      meta[listKey].push(stripQuotes(listItem[1].trim()));
      continue;
    }
    listKey = null;
    const i = rawLine.indexOf(":");
    if (i < 0) continue;
    const key = rawLine.slice(0, i).trim();
    const val = rawLine.slice(i + 1).trim();
    if (val === "") {
      meta[key] = [];
      listKey = key;
    } else if (val.startsWith("[") && val.endsWith("]")) {
      const inner = val.slice(1, -1).trim();
      meta[key] = inner
        ? inner.split(",").map((item) => stripQuotes(item.trim())).filter(Boolean)
        : [];
    } else if (val === "true") {
      meta[key] = true;
    } else if (val === "false") {
      meta[key] = false;
    } else {
      meta[key] = stripQuotes(val);
    }
  }
  return { hasFrontmatter: true, meta, body: src.slice(m[0].length) };
}

// content/index.md -> "/", content/about.md -> "/about/", content/ideas/index.md -> "/ideas/"
export function routeFor(file) {
  const rel = relative("content", file).replace(/\\/g, "/").replace(/\.md$/, "");
  if (rel === "index") return { url: "/", md: "/index.md" };
  const slug = rel.replace(/\/index$/, "");
  return { url: `/${slug}/`, md: `/${slug}.md` };
}

export function loadPages({ includeDrafts = false } = {}) {
  return walk("content")
    .map((file) => {
      const { hasFrontmatter, meta, body } = parseFrontmatter(readFileSync(file, "utf8"));
      return { file, hasFrontmatter, meta, body, ...routeFor(file) };
    })
    .filter((p) => includeDrafts || !p.meta.draft);
}

export const isIdea = (p) => p.url.startsWith("/ideas/") && p.url !== "/ideas/";
export const isTalkNote = (p) => p.url.startsWith("/talks/") && p.url !== "/talks/";
export const isArticle = (p) => isIdea(p) || isTalkNote(p);

export const byDateDesc = (a, b) =>
  String(b.meta.date ?? "").localeCompare(String(a.meta.date ?? "")) || a.url.localeCompare(b.url);
