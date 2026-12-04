# Real Value

**What your Solana wallet is really worth, and a one-page way to clean it up.**

Wallets price every token at its last traded price. For long-tail tokens that number is fiction: the pools are
thin, stale, or only pair the token with other memecoins. Real Value puts, token by token, what your wallet is
*listed* at next to what selling it *right now* would actually pay, adds up what you can really recover, and then
lets you recover it: sell what sells, burn and close what's dead, and take back the SOL locked in empty accounts.

Built for the CoinGecko × Solana **Long Tail** hackathon (Consumer Apps).

- **Live demo:** https://real-value-nine.vercel.app
- **Example wallet:** open the demo and pick "Or look at an example wallet"
- **Video (≤ 3 min):** https://youtu.be/PZbvDQ97OOY

![The report: listed value against what you can actually recover](docs/report.png)

## What it does

1. **Paste an address or connect your wallet** (Phantom, Solflare, Backpack or any Wallet Standard wallet).
2. **See the real value.** Every holding gets a live exit quote for its whole balance and lands in a group:
   - **Sellable**: sells for at least 80 % of its listed value (SOL, USDC and USDT count as cash).
   - **Sells at a loss**: there is a market, but it pays far less than the listed value.
   - **Can't sell**: no market will buy it, or it is a honeypot (buying works, selling is blocked).
   - **Dust**: worth less than the deposit its token account holds.
   - **Empty accounts**: token accounts with nothing left in them that still hold a deposit.

   The headline is what you can actually recover: what selling pays plus the SOL that closing accounts returns.
   Each row says why: pool liquidity, price impact, freeze authority, honeypot, imitation of a famous symbol.
3. **Clean it up (your own wallet only).** Pick tokens to sell for USDC and accounts to close. Confirm, approve
   once in your wallet, and follow every transaction to Solscan.

Safety is part of the product:

- Nothing is ever picked for burning by default, and burning asks for an explicit "I understand".
- Right before burning, every token is quoted again. Any that still sells for more than its deposit is kept.
- A token whose guaranteed swap price fell more than 10 % below the one shown is left out instead of sold.
- The server never holds a key. It refuses to send a transaction the wallet didn't sign.
- Names chosen by token creators are hidden when CoinGecko doesn't list the token and it has no real market, or
  when they are offensive. The address shows instead, and the name is one click away.

![Closing dead and empty accounts](docs/cleanup.png)

## How the CoinGecko API is used

CoinGecko's onchain (GeckoTerminal) API is the core of the app. It decides what is in the wallet, what it is
listed at, which holdings are worth quoting, and how risky each token is.

| Endpoint | What it drives |
|---|---|
| `GET /onchain/wallets/{address}/balances?networks=solana` | Every SPL token the wallet holds, with price, value and pool liquidity: the "Listed" column and the crossed-out total |
| `GET /onchain/networks/solana/tokens/{address}/info` | Per token: honeypot flag (moves it to "Can't sell" and out of the total), freeze-authority warning, logo |
| `GET /onchain/simple/networks/solana/token_price/{SOL mint}` | SOL price, to value the deposits that closing accounts gives back |

CoinGecko also decides what gets quoted. Holdings it lists below their account deposit are dust without spending
a quote, since even at full price they are worth less than closing the account. Very large wallets get their 60
biggest holdings quoted. Each row explains its result with CoinGecko's pool liquidity next to Jupiter's price impact.
Tokens CoinGecko lists link to their CoinGecko page; the others link to GeckoTerminal.

## How Solana is used

- **Exit quotes:** Jupiter, Solana's swap aggregator, quotes each whole balance → USDC.
- **Onchain accounts:** `getTokenAccountsByOwner` over RPC (Token and Token-2022) gives:
  - the real deposit in each account;
  - the empty accounts nobody remembers;
  - the ones that can't be closed: frozen, or with a close authority kept by the token's creator.
- **Sell:** Jupiter Swap API v2. `/order` takes the wallet as taker and returns each swap's guaranteed minimum; the
  wallet signs every swap in one prompt (`solana:signTransaction`); `/execute` lands them.
- **Burn and close:** the server builds versioned transactions with `@solana/kit`.
  - Each transaction holds `Burn` + `CloseAccount` for up to 12 accounts, with a small priority fee.
  - The wallet signs them all in one prompt.
  - The server sends them, and the page follows each one until it is confirmed.

## Run it locally

Requires Node 22+ and a CoinGecko API key on the **Analyst plan or higher** (the wallet endpoints need it).

```sh
git clone https://github.com/Draka/real-value.git && cd real-value
npm install
cp .env.example .env   # set COINGECKO_API_KEY; SOLANA_RPC_URL and JUPITER_API_KEY are optional
npm run dev            # http://localhost:5620
```

| Variable | Required | What for |
|---|---|---|
| `COINGECKO_API_KEY` | yes | CoinGecko Pro API (Analyst plan or higher) |
| `SOLANA_RPC_URL` | no | Mainnet RPC. Defaults to the public one; a free [Helius](https://dashboard.helius.dev) key is faster |
| `JUPITER_API_KEY` | no | Higher Jupiter rate limits. The app works without one |

Checks: `npm run check`, `npm test`, `npm run build`. Two extra checks need the dev server running:

- `node tests/look.mjs /wallet/<address> <name>` saves screenshots to `tests/screenshots/`.
- `node tests/owner.mjs` walks through the cleanup with a pretend wallet that holds no keys. Solana and Jupiter
  refuse its unsigned transactions, so nothing can move.

Stack: SvelteKit (Svelte 5), Tailwind CSS 4, Paraglide (English and Spanish, detected from the browser),
`@solana/kit`, Wallet Standard. Deploys to Vercel.

## Screenshots

| Home | Report | Cleanup |
|---|---|---|
| ![Home](docs/home.png) | ![Report](docs/report.png) | ![Cleanup](docs/cleanup.png) |

## Data attribution

Prices, liquidity and token data by [CoinGecko](https://www.coingecko.com) (GeckoTerminal onchain API). Exit
quotes and swaps by [Jupiter](https://jup.ag). The app credits both on every page.
