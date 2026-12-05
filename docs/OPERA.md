# Opera compatibility (experimental)

Opera blocks the standard chrome_url_overrides manifest key for non-allowlisted extensions. The Opera variant removes it and uses a background worker to redirect known internal start-page URLs on newly created tabs. It never redirects arbitrary URLs or blank tabs. A toolbar action provides an explicit fallback.

Run `node scripts/prepare-browser.mjs opera`, load `dist/opera` in Opera developer mode, and test Ctrl+T, Ctrl+N, opening external links in new tabs, and the toolbar action. Confirm external links are not redirected. If automatic redirection fails, record the Opera version and observed internal URL (if exposed). No browser-level verification has been performed yet.

The Chrome manifest is unchanged. No CI/CD is configured.
