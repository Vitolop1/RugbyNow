import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { after, before, test } from "node:test";
import { chromium } from "playwright";

const base = process.env.RN_PREFS_TEST_URL ?? "http://127.0.0.1:3132";
const evidence = process.env.RN_PREFS_SCREENSHOTS;
let browser;
let server;

before(async () => {
  if (!process.env.RN_PREFS_TEST_URL) {
    const url = new URL(base);
    server = spawn(process.execPath, [
      "node_modules/next/dist/bin/next", "dev", "--webpack",
      "--hostname", url.hostname, "--port", url.port,
    ], { stdio: "ignore", env: { ...process.env, CIRCLE_NODE_TOTAL: process.env.PDD_CHECK_CPUS ?? "1" } });
    let ready = false;
    for (let attempt = 0; attempt < 60 && !ready; attempt++) {
      ready = await fetch(`${base}/settings`, { signal: AbortSignal.timeout(5000) })
        .then(async response => { await response.text(); return response.ok; }).catch(() => false);
      if (!ready) await delay(500);
    }
    assert.ok(ready, "local /settings server must start");
  }
  browser = await chromium.launch();
  if (evidence) await mkdir(evidence, { recursive: true });
});

after(async () => {
  await browser?.close();
  server?.kill();
});

for (const width of [1440, 390]) {
  for (const fault of ["read", "write", "all", "none"]) {
    test(`${width}px: settings with storage fault=${fault}`, async () => {
      const context = await browser.newContext({
        viewport: { width, height: width === 390 ? 844 : 1000 },
        timezoneId: "Europe/London",
        serviceWorkers: "block",
      });
      try {
        await context.route("**/*", route => new URL(route.request().url()).origin === base
          ? route.continue() : route.abort("blockedbyclient"));
        await context.addInitScript(mode => {
          const keys = new Set(["lang", "theme", "tz"]);
          if (mode === "all") {
            Object.defineProperty(window, "localStorage", {
              get() { throw new DOMException("Storage unavailable", "SecurityError"); },
            });
          }
          if (mode === "read") {
            const read = Storage.prototype.getItem;
            Storage.prototype.getItem = function (key) {
              if (keys.has(key)) throw new DOMException("Read unavailable", "SecurityError");
              return read.call(this, key);
            };
          }
          if (mode === "write") {
            const write = Storage.prototype.setItem;
            write.call(localStorage, "rn:analytics-consent", "denied");
            write.call(localStorage, "lang", "en");
            write.call(localStorage, "theme", "rugby");
            Storage.prototype.setItem = function (key, value) {
              if (keys.has(key)) throw new DOMException("Write unavailable", "QuotaExceededError");
              return write.call(this, key, value);
            };
          }
        }, fault);
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        const response = await page.goto(`${base}/settings`);
        assert.equal(response?.status(), 200);
        const zone = page.getByRole("combobox").first();
        await page.getByRole("button", { name: "Change language" }).click();
        if (fault === "none") {
          await page.waitForFunction(() => document.querySelector("select")?.value === "Europe/London");
        }
        const initialZone = await zone.inputValue();
        await page.getByRole("button", { name: "Español" }).click();
        const dark = page.getByRole("button", { name: /^(Dark|Oscuro)$/ });
        await dark.click();
        await zone.selectOption("Asia/Tokyo");
        if (evidence && fault === "write") {
          await page.screenshot({ path: `${evidence}/settings-${width}.png`, animations: "disabled", fullPage: true });
        }

        assert.deepEqual(errors, [], "storage exceptions must not escape");
        assert.equal(initialZone, "Europe/London", "detected zone must be usable");
        assert.equal(await page.locator("html").getAttribute("lang"), "es");
        assert.equal(await page.getByRole("heading", { name: "Configuración.", exact: true }).count(), 1);
        assert.equal(await page.getByRole("button", { name: "Cambiar idioma" }).getAttribute("aria-expanded"), "false");
        assert.equal(await page.locator("html").evaluate(root => root.classList.contains("theme-dark")), true);
        assert.equal(await page.getByRole("button", { name: "Oscuro" }).getAttribute("aria-pressed"), "true");
        assert.equal(await zone.inputValue(), "Asia/Tokyo");
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

        if (fault === "none") {
          assert.deepEqual(await page.evaluate(() => ["lang", "theme", "tz"].map(key => localStorage.getItem(key))),
            ["es", "dark", "Asia/Tokyo"]);
          await page.reload();
        } else {
          assert.doesNotMatch(await page.locator("main").innerText(),
            /se guardan|se guarda automáticamente|changes are saved|saved automatically|preferences stay on this device/i);
          await page.getByRole("link", { name: "Noticias", exact: true }).first().click();
          await page.waitForURL("**/news");
          await page.goBack();
          await page.waitForURL("**/settings");
        }
        await page.getByRole("heading", { name: "Configuración.", exact: true }).waitFor();
        assert.equal(await zone.inputValue(), "Asia/Tokyo", "changes survive component remounts");
        assert.equal(await page.getByRole("button", { name: "Oscuro" }).getAttribute("aria-pressed"), "true");
        assert.deepEqual(errors, [], "storage exceptions must not escape");
      } finally {
        await context.close();
      }
    });
  }
}

test("storage recovers cross-tab synchronization after a failed write", async () => {
  const context = await browser.newContext();
  try {
    await context.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    await context.addInitScript(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (window.rnWriteBlocked && ["lang","theme","tz"].includes(key)) throw new DOMException("Full", "QuotaExceededError");
        return original.call(this,key,value);
      };
    });
    const first = await context.newPage();
    await first.goto(`${base}/settings`);
    await first.evaluate(() => { window.rnWriteBlocked = true; });
    await first.getByRole("button", {name:"Change language"}).click();
    await first.getByRole("button", {name:"Español"}).click();
    assert.equal(await first.locator("html").getAttribute("lang"),"es");
    await first.getByRole("button", {name:"Oscuro",exact:true}).click();
    await first.getByRole("combobox").first().selectOption("Asia/Tokyo");
    assert.equal(await first.getByRole("combobox").first().inputValue(),"Asia/Tokyo");
    await first.evaluate(() => { window.rnWriteBlocked = false; });
    const second = await context.newPage();
    await second.goto(`${base}/settings`);
    await second.evaluate(() => {
      localStorage.setItem("lang","fr");localStorage.setItem("theme","light");localStorage.setItem("tz","UTC");
    });
    for (let i=0;i<40 && await first.locator("html").getAttribute("lang")!=="fr";i++) await delay(50);
    assert.equal(await first.locator("html").getAttribute("lang"),"fr","valid cross-tab storage event must recover synchronization after failed write");
    await first.waitForFunction(()=>document.documentElement.classList.contains("theme-light")&&document.querySelector("select")?.value==="UTC");
    await second.evaluate(()=>sessionStorage.setItem("lang","it"));
    await delay(100);
    assert.equal(await first.locator("html").getAttribute("lang"),"fr","session storage must not override local preferences");
    await second.evaluate(()=>localStorage.clear());
    await first.waitForFunction(()=>document.documentElement.lang==="en"&&document.documentElement.classList.contains("theme-rugby"));
    assert.notEqual(await first.getByRole("combobox").first().inputValue(),"Asia/Tokyo","clear removes stale unsaved zone");
  } finally { await context.close(); }
});
