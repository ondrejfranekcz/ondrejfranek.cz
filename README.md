# ondrejfranek.cz

Personal site. Markdown in `content/` is the source; `build.mjs` turns it into HTML plus a Markdown copy of every page, `llms.txt`, `llms-full.txt`, `sitemap.xml` and JSON-LD.

## Everyday tasks

- **Preview locally:** `npm run preview`, then open http://localhost:4321 (drafts included)
- **Add a talk:** add a line to `content/talks.md`
- **Update the now page:** edit `content/now.md` and change `updated:`
- **New idea:** copy a file in `content/ideas/`, keep `draft: true` until it's ready
- **Publish:** commit and push to `main`; GitHub Actions builds and deploys

The production build fails if a published page contains `[TODO`.

## Frontmatter

```yaml
title: Page title
description: One sentence, used for search results, llms.txt and social previews
updated: 2026-11-11   # pages
date: 2026-11-11      # ideas
draft: true           # left out of the production build
noindex: true         # built, but kept out of sitemap, llms.txt and search
```
