# Real Value

**Your wallet says $48,200. You can actually get out $9,100.**

Wallets price every token at its last traded price. For long-tail tokens that number is fiction: the pools are
thin, stale, or only pair the token with other memecoins. Real Value shows, token by token, what your Solana wallet
is *listed* at next to what selling it *right now* would actually pay, and adds up what you can really recover:

- **Sellable** — sells for at least 80 % of its listed value (SOL, USDC and USDT count as cash),
- **Sells at a loss** — there is a market, but it pays far less than the listed value,
- **Can't sell** — no market will buy it, or it is a honeypot (buying works, selling is blocked),
- **Dust** — worth less than the ~0.002 SOL deposit its token account holds.

Closing the accounts of the last two groups gives that deposit back, so "you can recover" = what selling pays +
the SOL that closing dead accounts returns.

Tokens CoinGecko hasn't listed and that have no real market show their address instead of their self-chosen name
(those names are often offensive or imitate real tokens); the name is one click away. A token that uses a famous
symbol (USDT, JUP…) with the wrong mint is flagged as an imitation.

Connect your own wallet and you can clean it up from the same page: sell what sells for USDC, burn and close
dead token accounts, and close the empty ones, every step confirmed by you and signed in your wallet.

> Status: work in progress for the CoinGecko × Solana "Long Tail" hackathon.

## How the CoinGecko API is used

CoinGecko's onchain (GeckoTerminal) API is the core of the app — it decides what is in the wallet, what it is
listed at, which holdings are worth quoting, and how risky each token is.

| Endpoint | What it drives |
|---|---|
| `GET /onchain/wallets/{address}/balances?networks=solana` | Every SPL token the wallet holds, with price, value and total pool liquidity — the "listed" column and the big crossed-out number |
| `GET /onchain/networks/solana/tokens/{address}/info` | Per token: honeypot flag (moves it to "Can't sell" and out of the total), freeze-authority warning, logo |
| `GET /onchain/simple/networks/solana/token_price/{SOL mint}` | SOL price, to value the rent locked in each token account |

CoinGecko also decides what gets quoted: holdings it lists below their account deposit are dust without spending a
quote (even at full price they are worth less than closing the account), and very large wallets get their 60
biggest holdings quoted. Each row explains its result with CoinGecko's pool liquidity next to Jupiter's price impact.

## How Solana is used

- Reads any Solana wallet's onchain token holdings.
- Gets a live exit quote for each holding from Jupiter, Solana's swap aggregator (whole balance → USDC).
- Reads the wallet's token accounts over RPC (`getTokenAccountsByOwner`, both token programs) for the real rent
  deposit in each one, the empty accounts nobody remembers, and the ones that can't be closed (frozen, or a close
  authority kept by the token's creator).
- Connects Phantom, Solflare, Backpack or any Wallet Standard wallet.
- **Sell:** Jupiter Swap API v2 (`/order` with the wallet as taker → the wallet signs every swap in one prompt →
  `/execute` lands them). A token whose guaranteed minimum has fallen more than 10 % below the price shown is left
  out instead of sold.
- **Burn and close:** the server builds versioned transactions with `@solana/kit` (`Burn` + `CloseAccount`, Token and
  Token-2022, up to 12 accounts each, with a small priority fee); the wallet signs them in one prompt; the server
  sends them and the page follows them until confirmed, with a Solscan link for each. Right before burning, every
  token is quoted again and any that still sells for more than its deposit is kept. Burning asks for an explicit
  "I understand". The server never holds a key and refuses to send a transaction the wallet didn't sign.

## Run it locally

Requires Node 22+ and a CoinGecko API key on the **Analyst plan or higher** (the wallet endpoints need it).

```sh
git clone <this repo> && cd real-value
npm install
cp .env.example .env   # then set COINGECKO_API_KEY (SOLANA_RPC_URL is optional, a free Helius key is faster)
npm run dev            # http://localhost:5620
```

Open `http://localhost:5620/wallet/<any Solana address>`, or use "Try a demo wallet" on the home page.

Checks: `npm run check`, `npm test`, `npm run build`. `node tests/owner.mjs` walks through the cleanup with a
pretend wallet that holds no keys (Solana and Jupiter refuse its unsigned transactions, so nothing can move).

## Screenshots

_Coming soon._

## Data attribution

Prices, liquidity and risk data by [CoinGecko](https://www.coingecko.com/en/api). Exit quotes by [Jupiter](https://jup.ag).
