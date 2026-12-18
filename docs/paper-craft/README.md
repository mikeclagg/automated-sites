# Paper-craft style

Set `"theme": { "style": "paper", ... }` in a site's `site.json` to turn it on. Nothing else changes: the palette still comes from `theme.colors`.

- Website: `src/app/paper.css`, every rule scoped to `.style-paper` (added to `<body>` only for sites that set the style). Hooks are `paper-*` classes in the components.
- Generated slide cards: `scripts/render-slides.mjs` switches to layered, deckled sheets (`scripts/lib/paper.mjs`).
- Sites without `style: "paper"` render exactly as before.
