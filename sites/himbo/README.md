# himbo.news (Himbo News Network)

Satire site for HNN, built 2026-12-19 on the shared **dispatch** layout. Brand and rules: black, teal #68CAC6, white; only the hero carries the "not real news" line (Mike, 2026-12-19: stay in character, no repeated disclaimers). Source brand files: HNN brand bible and content spec (Mike's uploads).

- Stories: `content/updates/*.md` (categories HNN Breaking, Data Desk, The Hollister Report). Use `draft: true` until approved.
- Hero, ticker, Videos block: `content/pages/home.md`.
- Colors, nav, footer: `site.json`. Images: `public/img/`.
- Not done yet: League Gothic font (add to `public/fonts/` and `theme.fontFaces`), channel handle/social links (`modules.social`), `launched: true`.
- Deploy: secret `DEPLOY_PATH_HIMBO=/home/znstvgan/himbo.news`, then run the *Deploy sites* workflow for `himbo`.
