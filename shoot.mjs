// Take the game's screenshots with headless Chromium (Playwright): serve game/,
// open each ?shot= scene from shots.json, wait for window.__shotReady, and save a
// JPEG (quality 80, 1280x720) into screenshots/. Prints each file's bytes.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { homedir } from 'node:os';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// The Playwright cache holds the full Chromium build (chromium-1187); point the
// launcher at it directly so a playwright-core version skew cannot block the run.
const executablePath = join(homedir(), '.cache/ms-playwright/chromium-1187/chrome-linux/chrome');

const shots = JSON.parse(readFileSync(new URL('./shots.json', import.meta.url), 'utf8'));
const port = 8123;

const server = spawn(process.execPath, ['serve.ts', '--port', String(port)], {
  cwd: new URL('.', import.meta.url).pathname,
  stdio: 'pipe',
});
await new Promise((resolve) => {
  server.stdout.on('data', () => resolve());
  setTimeout(resolve, 5000);
});

const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
try {
  for (const shot of shots) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(`http://127.0.0.1:${port}/${shot.query}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 20000 });
    await page.waitForTimeout(150);
    const path = new URL(`./screenshots/${shot.name}`, import.meta.url).pathname;
    await page.screenshot({ path, type: 'jpeg', quality: 80 });
    console.log(shot.name, statSync(path).size, 'bytes');
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
}
console.log('done');
