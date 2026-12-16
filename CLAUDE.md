# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**JSON Formatter**: a JSON formatter/minifier/validator by arquitechthor, served by GitHub Pages at
`https://arquitechthor.github.io/json-formatter/` (repo `arquitechthor/json-formatter`, public, published from `main`,
root folder — every push redeploys; commit straight to `main`). Plain HTML/CSS/JS, no build step, no dependencies,
no CDN. `.nojekyll` disables Jekyll.

History: until 2026-12-16 this repo was `dev-tools` ("Dev Tools", a home page with several tools). It was renamed and
the emoji picker moved to its own repo `arquitechthor/emojis` (`../emojis`). Old URLs under `/dev-tools/` are
redirected by the user site's `404.html` (`../arquitechthor.github.io/404.html`). Both tools are listed as
"Herramientas públicas" (no Kopi account needed) on `kopitools.link` (`../kopi-web/index.html#herramientas-publicas`).

**The promise of the site is trust** ("ya existen cosas parecidas, pero no confío en ellas"): everything runs in the
browser. Never add network calls, analytics, cookies, third-party scripts/fonts or a backend, and never store the
user's input (only preferences, in `localStorage` key `devtools.json-formatter` — kept from the dev-tools era —
wrapped in try/catch).

```
index.html            # the JSON formatter
aviso-legal.html      # legal + privacy
sitemap.xml           # by hand (listed in the user site's /robots.txt)
styles.css            # palette/tokens shared with Emojis (copied from Tech Trainer), then the page's blocks
assets/
  logo.svg            # own logo ({ } in the brand gradient); also the favicon
  nav.js              # same nav script as Tech Trainer (mobile toggle, .nav-menu dropdowns, active link)
  json.js             # JSON parser + printer, no JSON.parse: Spanish errors with line/column, lossless numbers/strings, duplicate-key warnings. UMD-ish: window.DevJson / module.exports
  json-formatter.js   # UI of index.html
scripts/probar-json.mjs    # tests of assets/json.js: `node scripts/probar-json.mjs` (run after touching json.js)
```

New tools go in their own repo (like `emojis`), added to the "Herramientas" dropdown of both repos and as a card in
`kopi-web`'s `#herramientas-publicas`.

## Look and feel

Same palette, nav and footer as the owner's other sites (policy "Mismo menú y pie" in `kopi-docs/politicas.md`):
menu `Inicio · Herramientas ▾ (JSON Formatter, Emojis) · Arquitechthor` (Arquitechthor always last) and the shared
`.footer-sitios` line, which here includes "JSON Formatter" with `aria-current`. Dark theme only. All UI text is in
**Spanish**.
