import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { createServer } from "node:net";
import { after, before, test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

const screenshotDir = process.env.RN_NEWS_SCREENSHOT_DIR;
const captureOnly = Boolean(screenshotDir);
const dataPath = captureOnly ? "../data/news-snapshot.json" : "./fixtures/news-editorial.json";
const edition = JSON.parse(await readFile(new URL(dataPath, import.meta.url)));
const publisherPreviews = new Set(edition.items.map(item => item.image));
const rugbyBall = await readFile(new URL("../public/icons/rugby-ball.svg", import.meta.url));
const [featured, secondary] = edition.items;
const languages = {
  es: { title: "Noticias de rugby", search: "Buscar noticias", name: "Español" },
  en: { title: "Rugby news", search: "Search news", name: "English" },
  fr: { title: "Actualités rugby", search: "Rechercher des actualités", name: "Français" },
  it: { title: "Notizie di rugby", search: "Cerca notizie", name: "Italiano" },
};
let base = process.env.RN_NEWS_TEST_URL;
let browser;
let server;

before(async () => {
  if (!base) {
    const socket = createServer();
    await new Promise((resolve, reject) => socket.listen(0, "127.0.0.1", resolve).once("error", reject));
    const { port } = socket.address();
    await new Promise(resolve => socket.close(resolve));
    base = `http://127.0.0.1:${port}`;
    const fixture = new URL("./fixtures/news-editorial-preload.mjs", import.meta.url);
    server = spawn(process.execPath, [
      "node_modules/next/dist/bin/next", "dev", "--webpack", "--hostname", "127.0.0.1", "--port", String(port),
    ], {
      env: {
        ...process.env,
        NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --import=${fixture.href}`.trim(),
        NEXT_TELEMETRY_DISABLED: "1",
        CIRCLE_NODE_TOTAL: "2",
        RN_NEWS_FIXTURE_MODE: captureOnly ? "fallback" : "feeds",
      },
      stdio: ["ignore", "ignore", "pipe"],
    });
    let stderr = "";
    server.stderr.on("data", chunk => { stderr = (stderr + chunk).slice(-3000); });
    let ready = false;
    for (let i = 0; i < 100 && !ready && server.exitCode === null; i++) {
      ready = await fetch(`${base}/news`, { signal: AbortSignal.timeout(5000) })
        .then(async response => { await response.text(); return response.ok; })
        .catch(() => false);
      if (!ready) await delay(300);
    }
    assert.ok(ready, `the local news server must start\n${stderr}`);
  }
  assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
  browser = await chromium.launch();
  if (captureOnly) await mkdir(screenshotDir, { recursive: true });
});

after(async () => {
  await browser?.close();
  server?.kill();
});

async function visit({ width, lang, theme }, exercise) {
  const viewport = { width, height: width < 500 ? 844 : 1000 };
  const context = await browser.newContext({ viewport, serviceWorkers: "block", reducedMotion: "reduce" });
  const errors = [];
  const external = [];
  try {
    await context.route("**/*", route => {
      const { origin, href } = new URL(route.request().url());
      if (origin === base) return route.continue();
      if (route.request().resourceType() === "image" && publisherPreviews.has(href)) {
        if (captureOnly) return route.continue();
        if (href === featured.image) return route.fulfill({ contentType: "image/svg+xml", body: rugbyBall });
      }
      external.push(href);
      return route.abort("blockedbyclient");
    });
    await context.addInitScript(({ lang, theme }) => {
      localStorage.setItem("lang", lang);
      localStorage.setItem("theme", theme);
      localStorage.setItem("tz", "America/Argentina/Buenos_Aires");
      localStorage.setItem("rn:analytics-consent", "denied");
    }, { lang, theme });
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    const response = await page.goto(`${base}/news`);
    assert.equal(response.status(), 200);
    await page.getByRole("heading", { level: 1, name: new RegExp(languages[lang].title) }).waitFor();
    await page.locator("[data-news-ready=true]").waitFor();
    await page.waitForFunction(theme => document.documentElement.classList.contains(`theme-${theme}`), theme);
    await exercise(page, external);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

if (captureOnly) {
  test("capturas comparables", async () => {
    for (const width of [1440, 390]) {
      for (const lang of Object.keys(languages)) {
        for (const theme of ["light", "dark"]) {
          await visit({ width, lang, theme }, async page => {
            await page.getByRole("link", { name: new RegExp(featured.title.slice(0, 17)) }).first().waitFor();
            await page.evaluate(async () => {
              const visible = [...document.images].filter(image => image.getBoundingClientRect().top < innerHeight);
              await Promise.race([
                Promise.allSettled(visible.map(image => image.decode())),
                new Promise(resolve => setTimeout(resolve, 4000)),
              ]);
            });
            await page.screenshot({
              path: `${screenshotDir}/${width}-${lang}-${theme}.png`,
              animations: "disabled",
              style: "nextjs-portal { visibility: hidden }",
            });
          });
        }
      }
    }
  });
} else {
  test("las noticias preceden al detalle de cobertura y conservan sus datos originales", async () => {
    await visit({ width: 1440, lang: "es", theme: "light" }, async page => {
      const mainStory = page.getByRole("heading", { level: 2, name: featured.title, exact: true });
      assert.equal(await mainStory.count(), 1, "el primer titular debe tener jerarquía de portada");
      const coverage = page.getByRole("button", { name: /Estado de las fuentes.*1 sin actualizar/ });
      const health = page.locator(".rn-news-health");
      const directory = page.getByText("Fuentes internacionales", { exact: true });
      const firstLink = page.getByRole("link", { name: new RegExp(featured.title.slice(0, 17)) }).first();
      assert.equal(await firstLink.getAttribute("href"), featured.href);
      assert.equal(await mainStory.getAttribute("lang"), featured.language);
      assert.equal(await firstLink.locator("time").getAttribute("datetime"), featured.publishedAt);
      assert.match(await firstLink.locator("time").innerText(), /hace 8 horas.*12:01/);
      await firstLink.locator("img").evaluate(image => image.decode());
      assert.equal(await firstLink.locator("img").getAttribute("src"), featured.image);
      const second = page.getByRole("heading", { level: 3 }).filter({ hasText: "qu'on retiendra" });
      assert.equal(await second.count(), 1, "las referencias numéricas deben mostrarse como puntuación original");
      assert.equal(await page.getByRole("heading", { level: 3, name: "Sharks brace for ‘bone-on-bone’ battle" }).count(), 1);
      const secondLink = second.locator("xpath=ancestor::a");
      await secondLink.scrollIntoViewIfNeeded();
      await secondLink.locator('img[src="/icons/rugby-ball.svg"]').waitFor();
      assert.equal(await secondLink.getAttribute("href"), secondary.href);
      const ordering = await mainStory.evaluate((title, original) => {
        const first = title.closest("article");
        const next = [...document.querySelectorAll("article a")].find(link => link.getAttribute("href") === original);
        const directory = [...document.querySelectorAll("summary")].find(node => node.textContent === "Fuentes internacionales");
        return Boolean(first.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING) &&
          Boolean(next.compareDocumentPosition(directory) & Node.DOCUMENT_POSITION_FOLLOWING);
      }, secondary.href);
      assert.equal(ordering, true);
      assert.ok((await mainStory.boundingBox()).y < (await directory.boundingBox()).y);
      assert.ok((await mainStory.boundingBox()).y < (await health.boundingBox()).y);
      assert.equal(await health.evaluate(node => node.open), false);
      await coverage.focus();
      assert.equal(await coverage.evaluate(node => getComputedStyle(node).outlineStyle), "solid");
      await page.keyboard.press("Enter");
      assert.equal(await health.evaluate(node => node.open), true);
      assert.equal(await page.locator(":focus").innerText(), "Estado de las fuentes");
      assert.match(await health.innerText(), /ESPN Scrum.*No se pudo actualizar/);
      assert.match(await health.innerText(), /Rugbyrama.*Consultada/);
      assert.ok(await health.locator('time[datetime]').count());
    });
  });

  test("búsqueda y filtros se combinan, distinguen vacíos y mantienen el original al cambiar idioma", async () => {
    await visit({ width: 390, lang: "es", theme: "dark" }, async page => {
      const market = page.getByRole("combobox", { name: "Mercado de la fuente" });
      const source = page.getByRole("combobox", { name: "Todas las fuentes" });
      const search = page.getByRole("searchbox", { name: "Buscar noticias" });
      assert.ok((await search.boundingBox()).width >= 300);
      await market.selectOption("FR");
      await source.selectOption("rugbyrama");
      await search.fill("  ENTRAINEMENT  ");
      const title = page.getByRole("heading", { level: 2, name: featured.title, exact: true });
      await title.waitFor();
      await page.getByRole("button", { name: "Cambiar idioma" }).click();
      await page.getByRole("button", { name: languages.it.name }).click();
      assert.equal(await page.getByRole("searchbox", { name: languages.it.search }).inputValue(), "  ENTRAINEMENT  ");
      assert.equal(await title.getAttribute("lang"), "fr");
      assert.equal(await title.locator("xpath=ancestor::a").getAttribute("href"), featured.href);
      await page.getByRole("combobox", { name: "Mercato della fonte" }).selectOption("NZ");
      await page.getByText("Nessun titolo con questi filtri.", { exact: true }).waitFor();
      assert.equal(await page.getByRole("combobox", { name: "Tutte le fonti" }).inputValue(), "");
      await page.getByText("Fonti internazionali", { exact: true }).click();
      assert.equal(await page.getByRole("link", { name: /All Blacks/ }).getAttribute("href"), "https://www.allblacks.com/");
    });
  });

  test("cuatro idiomas, cuatro anchos y dos temas mantienen enlaces y controles utilizables", async () => {
    for (const width of [1920, 1440, 390, 320]) {
      for (const lang of Object.keys(languages)) {
        for (const theme of ["light", "dark"]) {
          await visit({ width, lang, theme }, async page => {
            assert.equal(await page.locator("html").getAttribute("lang"), lang);
            const search = page.getByRole("searchbox", { name: languages[lang].search });
            await search.focus();
            await page.keyboard.press("Tab");
            assert.equal(await page.locator(":focus").getAttribute("aria-controls"), "news-coverage");
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${width}/${lang}/${theme}`);
            const title = page.getByRole("heading", { level: 2, name: featured.title, exact: true });
            assert.ok((await title.boundingBox()).y < (width < 500 ? 844 : 1000));
            const contrast = await title.evaluate(node => {
              const luminance = color => color.match(/\d+(?:\.\d+)?/g).slice(0, 3)
                .map(value => Number(value) / 255)
                .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
                .reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
              const foreground = luminance(getComputedStyle(node).color);
              const background = luminance(getComputedStyle(node.closest("article")).backgroundColor);
              return (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05);
            });
            assert.ok(contrast >= 4.5, `contraste del titular ${width}/${lang}/${theme}`);
            const headings = page.locator('article h2[lang], article h3[lang]');
            for (const language of ["es", "en", "fr", "it"]) {
              assert.ok(await headings.and(page.locator(`[lang="${language}"]`)).count(), language);
            }
          });
        }
      }
    }
  });
}
