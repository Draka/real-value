// Headless Chrome through the DevTools protocol (Node 26 has WebSocket built in), shared by the page checks.
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const BASE = 'http://localhost:5620';
export const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));

/** @param {{ width?: string | number, locale?: string }} [options] */
export async function openChrome({ width = 1280, locale = 'en' } = {}) {
	const profile = `${HERE}/.chrome-profile`;
	mkdirSync(`${HERE}/screenshots`, { recursive: true });
	rmSync(profile, { recursive: true, force: true });
	const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=9334', '--hide-scrollbars', `--window-size=${width},900`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });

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
	const js = async (expr) => (await cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;

	await cdp('Page.enable');
	await cdp('Network.setCookie', { name: 'PARAGLIDE_LOCALE', value: locale, url: BASE });

	return {
		cdp,
		js,
		/** @param {string} path */
		go: (path) => cdp('Page.navigate', { url: BASE + path }),
		/** Waits while anything is loading or being quoted (up to `ms`) */
		settle: async (ms = 180_000) => {
			const start = Date.now();
			await sleep(1500);
			const busy = `!!document.querySelector('[aria-busy="true"], [data-quoting="true"]')`;
			while (Date.now() - start < ms && (await js(busy))) await sleep(1000);
			return Math.round((Date.now() - start) / 1000);
		},
		/** @param {string} expr  waits until it is truthy (up to `ms`) */
		until: async (expr, ms = 60_000) => {
			const start = Date.now();
			while (Date.now() - start < ms) {
				if (await js(expr)) return true;
				await sleep(500);
			}
			return false;
		},
		/** @param {string} file @param {boolean} [full]  the whole page, not just what fits in the window */
		shot: async (file, full = false) => {
			if (full) await js(`document.querySelector('main').style.overflow = 'visible'; document.querySelector('main').parentElement.style.height = 'auto'`);
			await sleep(200);
			const { result } = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full });
			writeFileSync(`${HERE}/screenshots/${file}`, Buffer.from(result.data, 'base64'));
		},
		close: () => (ws.close(), chrome.kill())
	};
}
