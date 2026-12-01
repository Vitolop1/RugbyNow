import assert from 'node:assert/strict';
import { chromium } from 'playwright';

// Real placement/browser observers; provider queue is controlled and Google is
// blocked. This proves lifecycle recovery, never a paid ad or an impression.
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.hostname !== 'rugby.localhost') return route.abort('blockedbyclient');
    const response = await route.fetch({ url: `http://127.0.0.1:3100${url.pathname}${url.search}` });
    return route.fulfill({ response });
  });
  await context.addInitScript(() => {
    localStorage.setItem('lang', 'es');
    window.__qaAdRequests = 0;
    const queue = [];
    queue.push = function (value) { window.__qaAdRequests++; return Array.prototype.push.call(this, value); };
    window.adsbygoogle = queue;
  });
  const page = await context.newPage();
  await page.goto('http://rugby.localhost:3100/news', { waitUntil: 'networkidle' });
  const placement = page.locator('[data-ad-placement="rail"]');
  await placement.waitFor({ state: 'attached' });
  await page.waitForTimeout(13000);
  assert.equal(await placement.getAttribute('hidden'), null);
  assert.equal(await placement.locator('[data-delivery]').getAttribute('data-delivery'), 'waiting');
  const before = await page.evaluate(() => window.__qaAdRequests);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await placement.locator('[data-delivery="requested"]').waitFor();
  const requested = await page.evaluate(() => window.__qaAdRequests);
  assert.equal(requested, before + 1);
  await page.setViewportSize({ width: 1400, height: 1000 });
  await page.setViewportSize({ width: 1440, height: 1000 });
  assert.equal(await page.evaluate(() => window.__qaAdRequests), requested);
  await page.waitForTimeout(13000);
  assert.equal(await placement.getAttribute('hidden'), '');
  assert.equal(await placement.locator('[data-delivery]').getAttribute('data-delivery'), 'timeout');
  await placement.locator('ins').evaluate(ad => ad.setAttribute('data-ad-status', 'filled'));
  await placement.locator('[data-delivery="filled"]').waitFor();
  assert.equal(await placement.getAttribute('hidden'), null);
  assert.equal(await page.evaluate(() => window.__qaAdRequests), requested);
  console.log(JSON.stringify({ passed: true, hiddenWaitMs: 13000, timeoutMs: 13000,
    requestsBeforeExpansion: before, requestsAfterExpansion: requested, lateFillRecovered: true,
    googleRequestsBlocked: true, actualAdDeliveryVerified: false }));
} finally { await browser.close(); }
