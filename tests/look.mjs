// Opens a page in headless Chrome, waits until the wallet is read and every quote has arrived, and saves full-page
// screenshots in light and dark to tests/screenshots/.
// Needs the dev server running. Usage: node tests/look.mjs <path> [name] [width] [locale]
import { openChrome } from './cdp.mjs';

const [path = '/', name = 'page', width = '1280', locale = 'en'] = process.argv.slice(2);
const page = await openChrome({ width, locale });
await page.go(path);
console.log(`settled after ${await page.settle()} s`);
console.log(await page.js(`document.querySelector('[data-quoting]')?.innerText ?? ''`));
// OPEN=1 unfolds every group, so the capture (and CHECK) see all rows
if (process.env.OPEN) await page.js(`document.querySelectorAll('details').forEach((d) => (d.open = true))`);
// CHECK=<regex> fails if the visible text matches, e.g. names that must stay hidden
if (process.env.CHECK) {
	const hits = await page.js(`(document.body.innerText.match(new RegExp(${JSON.stringify(process.env.CHECK)}, 'gi')) ?? []).join(', ')`);
	console.log(hits ? `CHECK FAILED: ${hits}` : 'CHECK passed');
}
await page.js(`document.documentElement.classList.remove('dark')`);
await page.shot(`${name}-light.png`, true);
await page.js(`document.documentElement.classList.add('dark')`);
await page.shot(`${name}-dark.png`, true);
page.close();
