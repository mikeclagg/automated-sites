# autosynaptik.work

The AutoSynaptik store, built from the "AutoSynaptik website design" canvas (Home, Shop, Creator Shorts pack). Layout: `store`.

```bash
SITE=autosynaptik npm run dev      # http://localhost:3000
SITE=autosynaptik npm run build    # -> dist/autosynaptik/
```

## Where things live

- `site.json`: colors, fonts, nav, footer, shop filters and FAQ, newsletter form.
- `content/pages/home.md`: home page copy (hero, proof strip, demo Short, "What's in every zip").
- `content/products/*.md`: one file per product. `order` sets the order, `home: true` shows it on the home page, `featured: true` gives it the glow. A product with `href` links there and gets no page of its own. `checkoutUrl` is its Polar checkout link; until it's set, the buy button says "Get notified at launch".
- `content/tips/*.md`: tips. They have `draft: true` until written, so the live site hides them.
- `content/legal/`: license and refunds, terms, privacy. Drafts to review.
- `public/fonts/`: Might (headings), Quicksand (labels and buttons), Skyline (body). `public/hero.jpg`: the hero without the Q.

## Before launch

1. Create the beehiiv publication and put its subscribe form URL in `modules.newsletter.action`. Until then the form says "Sign-ups open at launch".
2. Create the products in Polar and fill in each `checkoutUrl`.
3. Fill the placeholders: `[MODEL]`, `[TESTED-ON DATE]`, `[MINUTES]`, and the "Which Claude plan" FAQ answer.
4. Add the demo Short (`demo.video` in home.md, file in `public/`) and sample output images (`samples[].image`).
5. Write the three tips and remove `draft: true`; review the legal pages.
6. Add social links to `modules.social.accounts`.
7. Deploy: add the `DEPLOY_PATH_AUTOSYNAPTIK` secret (autosynaptik.work's document root in cPanel). If it's on the same cPanel account as milleresq.com, nothing else is needed; see `docs/deploy.md`. Then run AutoSSL for the domain.

## Moving to autosynaptik.com later

Change `domain` and `url` in `site.json`, point `DEPLOY_PATH_AUTOSYNAPTIK` at the new domain's document root, and add a 301 redirect from autosynaptik.work in cPanel (Domains → Redirects).
