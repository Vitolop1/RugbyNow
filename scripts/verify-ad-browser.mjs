import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.AD_QA_URL || "http://127.0.0.1:3100";
const alias = new URL(base);
alias.hostname = "rugby.localhost";
const publisherHosts = /(^|\.)(googlesyndication\.com|doubleclick\.net|googleadservices\.com|fundingchoicesmessages\.google\.com)$/i;
const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP rugby.localhost 127.0.0.1"] });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  const attempted = [];
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (publisherHosts.test(url.hostname)) attempted.push(url.hostname + url.pathname);
    return url.origin === alias.origin ? route.continue() : route.abort("blockedbyclient");
  });
  await context.addInitScript(() => {
    localStorage.setItem("lang", "es");
    localStorage.setItem("rn:analytics-consent", "granted");
    window.__qaAdRequests = 0;
    const queue = [];
    queue.push = function (value) { window.__qaAdRequests++; return Array.prototype.push.call(this, value); };
    window.adsbygoogle = queue;
  });
  const page = await context.newPage();
  const paths = ["/news", "/", "/watch", "/leagues/fr-pro-d2", "/matches/fr-pro-d2/16913"];
  for (const path of paths) {
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal((await page.goto(alias.origin + path, { waitUntil: "domcontentloaded" })).status(), 200);
    await page.waitForFunction(() => document.documentElement.lang === "es");
    assert.equal(await page.locator("body").getAttribute("data-adsense-status"), "not-approved");
    assert.ok((await page.locator('meta[name="google-adsense-account"]').getAttribute("content")).startsWith("ca-pub-"));
    assert.equal(await page.locator('#adsense-loader, ins.adsbygoogle').count(), 0);
    assert.ok(await page.locator('[data-ad-placement][data-delivery="not-approved"][hidden]').count());
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    if (path === "/news") await page.waitForTimeout(13000);
    assert.equal(await page.evaluate(() => window.__qaAdRequests), 0, path);
    assert.equal(await page.locator("aside.rn-ad-rail:visible").count(), 0, "inactive delivery takes no desktop rail");
  }
  const adsTxt = await page.request.get(base + "/ads.txt");
  assert.equal(adsTxt.status(), 200);
  assert.match(await adsTxt.text(), /google\.com,\s*pub-4088690490762441,\s*DIRECT/);
  assert.deepEqual(attempted, [], "even a blocked ad request counts as attempted delivery");
  await page.close();
  await context.unrouteAll({ behavior: "wait" });
  console.log(JSON.stringify({ passed: true, status: "not-approved", attemptedAds: 0, queuePushes: 0, paths, ownershipMetadata: true }));
} finally {
  await browser.close();
}
