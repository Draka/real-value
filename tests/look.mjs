// Opens a page in headless Chrome (DevTools protocol, Node 26 has WebSocket built in), waits until the wallet is
// read and every quote has arrived, and saves full-page screenshots in light and dark to tests/screenshots/.
// Needs the dev server running. Usage: node tests/look.mjs <path> [name] [width] [locale]
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PROFILE = `${HERE}/.chrome-profile`;
const [path = '/', name = 'page', width = '1280', locale = 'en'] = process.argv.slice(2);
mkdirSync(`${HERE}/screenshots`, { recursive: true });
rmSync(PROFILE, { recursive: true, force: true });

const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=9334', '--hide-scrollbars', `--window-size=${width},900`, `--user-data-dir=${PROFILE}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));

let target;
for (let i = 0; i < 50 && !target; i++) {
	await sleep(200);
	const list = await fetch('http://127.0.0.1:9334/json/list').then((r) => r.json()).catch(() => []);
	target = list.find((/** @type {any} */ t) => t.type === 'page');
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map();
ws.onmessage = (/** @type {MessageEvent} */ e) => {
	const msg = JSON.parse(e.data);
	if (msg.id && waiting.has(msg.id)) (waiting.get(msg.id)(msg), waiting.delete(msg.id));
};
/** @param {string} method @param {object} [params] @returns {Promise<any>} */
const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
/** @param {string} expr */
const js = async (expr) => (await cdp('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.result?.value;
/** @param {string} file */
const shot = async (file) => {
	const { result } = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
	writeFileSync(`${HERE}/screenshots/${file}`, Buffer.from(result.data, 'base64'));
};

await cdp('Page.enable');
await cdp('Network.setCookie', { name: 'PARAGLIDE_LOCALE', value: locale, url: 'http://localhost:5620' });
await cdp('Page.navigate', { url: `http://localhost:5620${path}` });
const start = Date.now();
await sleep(1500);
// wait while the wallet is being read or quotes are pending (up to 3 minutes)
const busy = `!!document.querySelector('[aria-busy="true"], [data-quoting="true"]')`;
while (Date.now() - start < 180_000 && (await js(busy))) await sleep(1000);
console.log(`settled after ${Math.round((Date.now() - start) / 1000)} s`);
console.log(await js(`document.querySelector('[data-quoting]')?.innerText ?? ''`));
// OPEN=1 unfolds every group, so the capture (and CHECK) see all rows
if (process.env.OPEN) await js(`document.querySelectorAll('details').forEach((d) => (d.open = true))`);
// CHECK=<regex> fails if the visible text matches, e.g. names that must stay hidden
if (process.env.CHECK) {
	const hits = await js(`(document.body.innerText.match(new RegExp(${JSON.stringify(process.env.CHECK)}, 'gi')) ?? []).join(', ')`);
	console.log(hits ? `CHECK FAILED: ${hits}` : 'CHECK passed');
}
// the app scrolls inside <main>: let the page grow so the capture holds everything
await js(`document.querySelector('main').style.overflow = 'visible'; document.querySelector('main').parentElement.style.height = 'auto'`);
await js(`document.documentElement.classList.remove('dark')`);
await sleep(200);
await shot(`${name}-light.png`);
await js(`document.documentElement.classList.add('dark')`);
await sleep(200);
await shot(`${name}-dark.png`);
ws.close();
chrome.kill();
