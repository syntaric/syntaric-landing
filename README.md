# Syntaric Landing Page

The static site for Syntaric - Healthcare Interoperability Consulting, served by
GitHub Pages from `main`. One local Node build writes every generated file;
the output is committed, and nothing builds on deploy.

## Structure

```
index.html          Home page. Hand-edited, except its marker regions (see below)
health/             The site served as health.syntaric.com, not part of
                    syntaric.com (see "Publishing health.syntaric.com")
  index.html        The three products in one figure. Hand-edited, except
                    its marker regions (see below)
  CNAME, robots.txt, sitemap.xml   Hand-written
  everything else   Written by the build: the share card, and copies of the
                    fonts, logos and icons the page loads
_config.yml         GitHub Pages (Jekyll) exclude list: what is NOT published
robots.txt          Crawler instructions (points to sitemap)
sitemap.xml         Generated — do not edit by hand
assets/
  site.css          The one stylesheet source, inlined into every page
partials/
  nav.html          Shared header and mobile menu
  footer.html       Shared footer
tools/
  markers.js        Marker-region replacement used by the build
  architecture.js   The figure on health.syntaric.com
  publish-health.sh Pushes health/ to the repository behind health.syntaric.com
  check-links.js    Link, anchor and sitemap-baseline check
  image-size.js     PNG/JPEG dimensions for <img width/height>
  check-deploy.sh   Post-deploy URL check (200s and 404s)
  sitemap-baseline.txt  The 19 URLs that must keep working
  test/             Unit tests (node --test)
docs/               Design documents (not published)
etc/                Logos and company documents
images/             Diagrams and product images
blog/
  build.js          Site build script
  posts/            Markdown source files (edit these; not published)
  index.html        Generated — do not edit by hand
  <slug>/
    index.html      Generated — do not edit by hand
```

---

## Before every commit

```bash
npm install        # first time only
npm run build      # regenerate everything
npm run check      # unit tests, build --check, link check
```

`npm run check` fails if:

- a generated file or a marker region differs from what the build would write
  (someone edited generated output by hand, or forgot to build);
- any generated file, `index.html`, `health/index.html` or anything under `preview/` contains
  `TODO-OWNER` (a fact only the owner can supply is still missing);
- an internal link or `#anchor` is broken, a URL from
  `tools/sitemap-baseline.txt` is missing from `sitemap.xml`, or one of the 10
  home anchors (`services`, `engagements`, `expertise`, `products`,
  `openfhir`, `unio`, `idem`, `collaborators`, `contact`, `writing`) is gone.

### Marker regions in `index.html` and `health/index.html`

The build rewrites only the content between these markers. Edit outside them;
anything inside is overwritten on the next build. The architecture page has
`@css` and its two figures (below).

| Region | Filled from |
|---|---|
| `<!-- @css -->…<!-- /@css -->` | `assets/site.css` (`@shared` + `@page home`) |
| `<!-- @nav -->…<!-- /@nav -->` | `partials/nav.html` |
| `<!-- @footer -->…<!-- /@footer -->` | `partials/footer.html` |

To change styles, edit `assets/site.css`. Its four marker comments,
`/* @shared */`, `/* @page home */`, `/* @page blog */` and
`/* @page architecture */`, split it: the home page gets shared + home, blog
pages get shared + blog, the architecture page gets shared + architecture.

### The architecture figure

`health/index.html` is one figure that fills the screen. The build
draws it with `tools/architecture.js` into two marker regions: `arch-wide`
for landscape screens and `arch-narrow` for phones and portrait screens. To
change the picture, a note or a product's link, edit `tools/architecture.js`
and run `npm run build`. Its looks are in `assets/site.css`
(`/* @page architecture */`) and `docs/design-tokens.md`.

Each product shows its address under its note. In the wide figure, pointing
at a product (or reaching it with the Tab key) shows a card: what the
product is, a sentence or two, the standard it implements and its licence.
The card texts are in `PRODUCTS` in `tools/architecture.js`; they say what
the home page and the product sites say, so change them together. The narrow figure
has no cards, because a phone has no pointer to hover with.

### Publishing health.syntaric.com

GitHub Pages serves one domain for each repository, and this repository is
syntaric.com. The architecture page therefore has a repository of its own,
`health-landing` in the same account, as Unio and Idem have theirs. That
repository holds nothing but the content of `health/`, and nobody edits it:
the source stays here, and `tools/publish-health.sh` pushes it.

Because the folder is served from another repository, it must hold
everything its page loads. Its addresses are relative to the folder, and the
build copies the fonts, logos and icons into it (`HEALTH_COPIES` in
`blog/build.js`). `_config.yml` keeps the folder out of syntaric.com.

To see it as it will be served: `python3 -m http.server -d health`.

One-time setup:

1. On GitHub, create the public repository `health-landing`, empty.
2. Run `npm run publish:health`. It pushes `health/` to that repository's
   `main` branch. If GitHub created the repository with a README, the
   script stops and names that commit; run
   `npm run publish:health -- --replace` once to overwrite it.
3. In the repository's settings, under Pages, publish from the `main`
   branch. The custom domain is read from the `CNAME` file. Enforce HTTPS
   once GitHub offers it.
4. At the DNS provider, add a CNAME record `health` that points where the
   `unio` and `idem` records point (`<account>.github.io`).

After every commit that changes `health/`: `npm run publish:health`. The
script refuses to run while `health/` has uncommitted changes or while the
build is out of date. Publish before you push a home page that links to a
new address on health.syntaric.com, so that the link never leads nowhere.

---

## Writing a Blog Post

### 1. Create a markdown file in `blog/posts/`

Name it `YYYY-MM-DD-your-post-slug.md`. The date prefix controls sort order on the listing page (newest first).

```
blog/posts/2026-04-01-my-post-title.md
```

### 2. Add frontmatter at the top

```yaml
---
title: Your Full Post Title
slug: your-post-slug
image: ../../blog/your-post-slug/cover.png
description: One-line SEO description — also used for Open Graph. Keep it under 155 characters.
excerpt: A slightly longer teaser shown on the blog listing card (1-2 sentences).
tag: Architecture
author: Gasper Andrejc
authorRole: Healthcare Interoperability Architect
authorBio: Healthcare Interoperability Architect & Consultant at Syntaric. 10+ years building FHIR, openEHR, and IHE solutions across Europe and the US.
authorLinkedIn: https://www.linkedin.com/in/andrejcgasper/
date: 2026-04-01
updated: 2026-04-15
publish: true
breadcrumb: Short label shown in breadcrumb nav
topics: [FHIR, openEHR, Architecture]
---
```

- `image`: the cover, relative to the post page. It is also the LinkedIn
  preview image; the build fails if the file does not exist.
- `updated` (optional): last substantial edit; used for the sitemap date.
- `publish: false`: the page is still written but marked `noindex` and left
  out of the listing and the sitemap.
- Link to other posts as `/blog/<slug>/`.

### 3. Write the body in Markdown

Standard Markdown — headings, bold, lists, links, code blocks, tables all work.

**Special elements:**

| Markdown | Renders as |
|---|---|
| `## Heading` | Section heading with anchor (auto-added to sidebar TOC) |
| `> blockquote` | Highlighted callout box |
| `**bold**` | Bold text |
| `` `inline code` `` | Styled inline code |
| ` ```code block``` ` | Dark code block |

### 4. Build, check, commit

```bash
npm run build
npm run check
git add blog/posts/ blog/index.html blog/<your-slug>/ sitemap.xml
git commit -m "Add post: your post title"
git push
```

---

## Figure data

The strand figures (Stage 1) show real FHIR and openEHR paths. Their text
comes from `data/snapshot.json`, which is built from the allow-list in
`data/sources.json`:

```bash
npm run snapshot    # re-read the allow-listed sources into data/snapshot.json
```

Run it only when a source changes, then commit `data/snapshot.json`. The
tool never reads `~/Documents/syntaric/_clients/`. The build filters the
snapshot on every run (`tools/data-rules.js`). Strand rules and figure
layouts: `docs/strand-rules.md`.

---

## After each deploy

1. Run `tools/check-deploy.sh`. It checks that every baseline URL returns 200,
   that private files, `health/` and Jekyll's duplicate post pages return
   404 on syntaric.com, and that health.syntaric.com answers.
   `_config.yml` is a deny-list: a new private file is public until it is
   added there.
2. Check the link preview in [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/)
   for `/`, `/blog/` and every changed post.
3. Links posted on LinkedIn carry
   `?utm_source=linkedin&utm_medium=social&utm_campaign=<post-slug>`, because
   the LinkedIn in-app browser often drops the referrer.
