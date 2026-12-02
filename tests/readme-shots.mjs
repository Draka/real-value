// Screenshots for the README (window-sized, light): node tests/readme-shots.mjs → docs/
import { copyFileSync } from 'node:fs';
import { openChrome } from './cdp.mjs';

const DEMO = '3ampiiA7W6f32iDZENhazXiy2bRX6xLXSxthiZcWn71Y';
const page = await openChrome({ width: 1280 });
await page.go('/');
await page.settle(10_000);
await page.shot('readme-home.png');
await page.go(`/wallet/${DEMO}`);
await page.settle();
await page.shot('readme-report.png');
await page.js(`document.querySelector('main').scrollTo(0, document.querySelector('[aria-labelledby="group-sellable"]').offsetTop - 20)`);
await page.shot('readme-groups.png');
page.close();
for (const f of ['readme-home', 'readme-report', 'readme-groups']) copyFileSync(`tests/screenshots/${f}.png`, `docs/${f.replace('readme-', '')}.png`);
copyFileSync('tests/screenshots/owner-close.png', 'docs/cleanup.png');
