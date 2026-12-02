// Walks through the owner's cleanup with a pretend wallet: it connects as the given address and "signs" by handing
// the transactions back untouched. Solana and Jupiter then refuse them (no signature), so nothing can move: this
// checks the screens and the flow, not the money. Needs the dev server running.
// Usage: node tests/owner.mjs [address] [width] [locale]   → tests/screenshots/owner-*.png
import { openChrome, sleep } from './cdp.mjs';

const [address = '3ampiiA7W6f32iDZENhazXiy2bRX6xLXSxthiZcWn71Y', width = '1280', locale = 'en'] = process.argv.slice(2);

// A Wallet Standard wallet with no keys: connect returns the address, signTransaction returns its input
const MOCK = `(() => {
	const account = { address: ${JSON.stringify(address)}, publicKey: new Uint8Array(32), chains: ['solana:mainnet'], label: 'Test', icon: undefined,
		features: ['solana:signTransaction', 'solana:signAndSendTransaction'] };
	const wallet = {
		version: '1.0.0', name: 'Test Wallet', chains: ['solana:mainnet'], accounts: [account],
		icon: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxIDEiLz4=',
		features: {
			'standard:connect': { version: '1.0.0', connect: async () => ({ accounts: [account] }) },
			'standard:events': { version: '1.0.0', on: () => () => {} },
			'solana:signAndSendTransaction': { version: '1.0.0', supportedTransactionVersions: ['legacy', 0], signAndSendTransaction: async () => { throw new Error('not in tests'); } },
			'solana:signTransaction': { version: '1.0.0', supportedTransactionVersions: ['legacy', 0],
				signTransaction: async (...inputs) => { window.__signed = (window.__signed ?? 0) + inputs.length; return inputs.map((i) => ({ signedTransaction: i.transaction })); } }
		}
	};
	localStorage.setItem('real-value-wallet', 'Test Wallet');
	const register = (api) => api.register(wallet);
	try { window.dispatchEvent(new CustomEvent('wallet-standard:register-wallet', { detail: register })); } catch {}
	window.addEventListener('wallet-standard:app-ready', (e) => register(e.detail));
})();`;

/** @param {string} text  a button whose text starts with it */
const click = (text) => `(() => { const b = [...document.querySelectorAll('button')].find((b) => b.innerText.trim().startsWith(${JSON.stringify(text)}) && !b.disabled); b?.click(); return !!b; })()`;

const page = await openChrome({ width, locale });
await page.cdp('Page.addScriptToEvaluateOnNewDocument', { source: MOCK });
await page.go(`/wallet/${address}`);
console.log(`settled after ${await page.settle()} s`);
console.log('owner bar:', await page.until(`!!document.querySelector('.sticky.bottom-3')`, 20_000));
await page.until(`![...document.querySelectorAll('input[type=checkbox]')].some((c) => c.disabled && !c.checked) || true`, 1000);
await sleep(3000); // on-chain accounts
console.log(await page.js(`document.querySelector('.sticky.bottom-3')?.innerText`));
await page.shot('owner-report.png', true);

// Sell what's picked by default
console.log('open sell:', await page.js(click('Sell')));
await page.until(`!!document.querySelector('dialog[open]')`, 5000);
await page.shot('owner-sell.png');
console.log('confirm sell:', await page.js(click('Sell for USDC')));
await page.until(`[...document.querySelectorAll('dialog[open] button')].some((b) => b.innerText.trim() === 'Done')`, 120_000);
console.log('signed so far:', await page.js('window.__signed'));
console.log(await page.js(`document.querySelector('dialog[open]')?.innerText`));
await page.shot('owner-sell-result.png');
await page.js(click('Done'));
await sleep(800);

// Pick every dust token, then close them and the empty accounts
await page.js(`document.querySelectorAll('details').forEach((d) => (d.open = true))`);
console.log('pick dust:', await page.js(click('Close all') ) || await page.js(`(() => { const l = [...document.querySelectorAll('label')].find((l) => l.innerText.startsWith('Close all')); l?.querySelector('input')?.click(); return !!l; })()`));
await sleep(300);
console.log(await page.js(`document.querySelector('.sticky.bottom-3')?.innerText`));
console.log('open close:', await page.js(click('Close')));
await page.until(`!!document.querySelector('dialog[open]')`, 5000);
await page.shot('owner-close.png');
await page.js(`document.querySelector('dialog[open] label input[type=checkbox]')?.click()`);
console.log('confirm close:', await page.js(click('Burn and close')) || (await page.js(click('Close accounts'))));
await page.until(`[...document.querySelectorAll('dialog[open] button')].some((b) => b.innerText.trim() === 'Done')`, 180_000);
console.log('signed so far:', await page.js('window.__signed'));
console.log(await page.js(`document.querySelector('dialog[open]')?.innerText`));
await page.shot('owner-close-result.png');
page.close();
