# Real Value

Shows what a Solana wallet is really worth: CoinGecko's listed value next to a live Jupiter exit quote for every
token, sorted into sellable / heavy loss / dead. Entry for the CoinGecko "Long Tail" hackathon (Consumer Apps,
deadline 2026-12-15). The plan and the rules are in `../` (ask the user) and in Claude's project memory.

- **Read `../../tutoriales-para-ia/svelte.md`** before touching anything (SvelteKit 3, Svelte 5 runes, Tailwind 4,
  Paraglide, JS + JSDoc). One exception: this repo is public, so **everything is in English** — code, names,
  comments, README. The UI is English first, Spanish second (`messages/en.json`, `messages/es.json`), detected from
  a cookie, then the browser.
- **Never commit an API key.** A leaked key disqualifies the entry. Keys live in `.env` (gitignored);
  `.env.example` lists the names only.
- CoinGecko data must drive the product and be credited wherever it is shown (`Attribution.svelte`).
- Dev server: `npm run dev` on port 5620. Checks: `npm run check` (0 errors, 0 warnings), `npm test`,
  `npm run build`. Look at it: `node tests/look.mjs /wallet/<address> <name>` → `tests/screenshots/`. The owner's
  cleanup: `node tests/owner.mjs [address]` (pretend wallet with no keys; nothing can move).
- Cleanup safety, keep it: only `cant_sell`/`dust` rows can be burned, nothing is picked for burning by default,
  the server re-quotes before burning and keeps anything worth more than its deposit, burning needs "I understand",
  the server never signs and refuses unsigned transactions.
- Wallets to look at it with (public addresses, found through CoinGecko trade data):
  - `BfczkVWVkfw4LA7PAbgP2a8orTPovW5RGezUF4s5FXm` — **test wallet**: ~60 junk tokens, big gap, tokens with no
    market, offensive names (must stay hidden: `OPEN=1 CHECK='nigg|dick|fap|shit' node tests/look.mjs /wallet/…`).
  - `3ampiiA7W6f32iDZENhazXiy2bRX6xLXSxthiZcWn71Y` — **example wallet** behind "Or look at an example wallet"
    (`DEMO_WALLET` in `src/lib/url.js`): clean names, every group, ~$5k.
  - The product's main path is the user's own wallet (connect or paste); the example is secondary.
- Keep `README.md` up to date when something changes.
