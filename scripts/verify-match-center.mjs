import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const before = process.env.MATCH_CENTER_QA_BEFORE === "1";
const base = process.env.MATCH_CENTER_QA_URL || "http://127.0.0.1:3100";
const out = process.env.MATCH_CENTER_QA_OUTPUT || ".local-qa/match-center";
const fixtures = {
  final: { id: 16913, competition: "fr-pro-d2" },
  pending: { id: 16977, competition: "fr-pro-d2" },
  live: { id: 16913, competition: "fr-pro-d2" },
};
const path = ({ competition, id }) => `/matches/${competition}/${id}`;
const api = ({ competition, id }) => `/api/matches/${id}?competition=${competition}`;
const browser = await chromium.launch();
const labels = {
  es: ["Resumen", "Forma", "Enfrentamientos", "Tabla", "Día y hora a confirmar"],
  en: ["Summary", "Form", "Head to head", "Table", "Day and time TBC"],
  fr: ["Résumé", "Forme", "Confrontations", "Classement", "Jour et horaire à confirmer"],
  it: ["Riepilogo", "Forma", "Precedenti", "Classifica", "Giorno e ora da confermare"],
};
const report = [];
mkdirSync(out, { recursive: true });

async function context(width, lang, theme) {
  const context = await browser.newContext({
    viewport: { width, height: 980 }, serviceWorkers: "block", reducedMotion: "reduce",
    timezoneId: "America/Argentina/Buenos_Aires",
  });
  await context.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  await context.addInitScript(({ lang, theme }) => {
    localStorage.setItem("lang", lang);
    localStorage.setItem("theme", theme);
    localStorage.setItem("tz", "America/Argentina/Buenos_Aires");
    localStorage.setItem("rn:tv-country", "FR");
    localStorage.setItem("rn:analytics-consent", "denied");
  }, { lang, theme });
  return context;
}

async function open(page, fixture, lang, theme) {
  const data = page.waitForResponse(response => response.url() === base + api(fixture) && response.ok());
  assert.equal((await page.goto(base + path(fixture), { waitUntil: "domcontentloaded" })).status(), 200);
  await data;
  const payload = await (await page.request.get(base + api(fixture))).json();
  await page.waitForFunction(({ lang, theme }) => document.documentElement.lang === lang &&
    document.documentElement.classList.contains(`theme-${theme}`), { lang, theme });
  return payload;
}

async function liveFixture(context) {
  await context.route("**/api/matches/16913?competition=fr-pro-d2", async route => {
    const response = await route.fetch();
    const payload = await response.json();
    payload.match = { ...payload.match, status: "LIVE", minute: 23, home_score: 12, away_score: 7,
      updated_at: new Date().toISOString(), source_url: "https://example.test/observed-feed" };
    await route.fulfill({ json: payload });
  });
}

async function labelLive(page) {
  await page.evaluate(() => {
    const note = document.createElement("p");
    note.textContent = "FIXTURE DE PRUEBA · LIVE observado, no es un partido en vivo";
    note.style.cssText = "margin:0;padding:8px;text-align:center;background:#fff1ad;color:#222;font-weight:700";
    document.body.prepend(note);
  });
}

async function screenshot(page, name, width, theme) {
  await page.screenshot({ path: `${out}/${name}-${width}-${theme}.png`, animations: "disabled" });
}

try {
  if (before) {
    for (const width of [1440, 390]) for (const theme of ["light", "dark"]) {
      for (const [name, fixture] of Object.entries(fixtures)) {
        const c = await context(width, "es", theme);
        if (name === "live") await liveFixture(c);
        const page = await c.newPage();
        const payload = await open(page, fixture, "es", theme);
        if (name === "pending") {
          assert.equal(payload.pendingFixture.startsAt, null);
          await page.getByRole("link", { name: /LNR: Agen vs Nevers/ }).waitFor();
        } else {
          assert.equal(payload.match.status, "FT");
          await page.getByRole("link", { name: "Montauban", exact: true }).first().waitFor();
        }
        if (name === "live") await labelLive(page);
        await screenshot(page, name, width, theme);
        await c.unrouteAll({ behavior: "wait" });
      await c.close();
      }
    }
    writeFileSync(`${out}/results.json`, JSON.stringify({ base, shots: 12, live: "browser-only test fixture" }, null, 2));
    console.log("Match Center baseline: 12 screenshots");
  } else {
    for (const width of [1440, 390]) for (const lang of Object.keys(labels)) for (const theme of ["light", "dark", "rugby"]) {
      const c = await context(width, lang, theme);
      const page = await c.newPage();
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      const [summary, form, history, table, pendingLabel] = labels[lang];
      const tab = name => page.getByRole("tab", { name, exact: true });
      const active = () => page.getByRole("tab", { selected: true });
      const panel = () => page.getByRole("tabpanel");
      const fixture = page.locator("[data-match-center-fixture]");
      const score = page.locator("[data-match-center-score]");
      const noOverflow = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false, `${width}/${lang}/${theme}`);
      const final = await open(page, fixtures.final, lang, theme);
      assert.equal(final.match.status, "FT");
      assert.equal(await active().textContent(), summary);
      assert.equal(await score.textContent(), "24 – 23");
      assert.match(await fixture.textContent(), /Pro D2.*2026\/2027/);
      assert.ok(await fixture.locator("img").count() >= 3);
      await noOverflow();

      await tab(summary).focus();
      await page.keyboard.press("ArrowRight");
      assert.equal(await active().textContent(), form);
      assert.equal(await tab(form).evaluate(el => el === document.activeElement), true);
      assert.equal(await tab(form).getAttribute("aria-controls"), await panel().getAttribute("id"));
      assert.equal(await tab(form).getAttribute("id"), await panel().getAttribute("aria-labelledby"));
      assert.equal(await tab(form).evaluate(el => getComputedStyle(el).outlineStyle), "solid");
      assert.deepEqual(await panel().locator("li").count(), final.form.home.length + final.form.away.length);
      assert.ok(final.form.home.length > 0 && final.form.home.length <= 5 && final.form.away.length > 0 && final.form.away.length <= 5);
      const kickoff = Date.parse("2026-10-22T19:00:00Z");
      assert.ok([...final.form.home, ...final.form.away].every(game => game.seasonName === final.season.name
        && Date.parse(game.startsAt || game.matchDate) < kickoff));
      assert.match(await panel().textContent(), /2026\/2027/);
      assert.ok(await panel().locator("time[datetime]").count() > 0);
      await noOverflow();
      if (lang === "es") await screenshot(page, "form", width, theme);

      if (final.headToHead?.matches.length) {
        await tab(history).click();
        assert.ok(await panel().locator("time[datetime]").count());
        await noOverflow();
      }
      await tab(table).click();
      assert.equal(await panel().locator("table").count(), 1);
      assert.equal(await panel().locator("tbody tr").count(), 16);
      assert.deepEqual(await panel().locator("tbody tr td:first-child").allTextContents(),
        Array.from({ length: 16 }, (_, i) => String(i + 1)));
      await noOverflow();
      await active().focus();
      await page.keyboard.press("End");
      assert.equal(await active().textContent(), "TV");
      await panel().getByRole("link", { name: /CANAL\+ SPORT/ }).waitFor();
      await panel().getByRole("link", { name: /Ligue Nationale de Rugby/ }).waitFor();
      const country = panel().getByRole("combobox");
      await country.selectOption("IT");
      assert.equal(await panel().getByRole("link", { name: /CANAL\+ SPORT/ }).count(), 0);
      assert.match(await panel().getByRole("status").textContent(), /Italie|Italia|Italy/);
      assert.equal(await active().textContent(), "TV");
      assert.equal(await country.inputValue(), "IT");
      await country.selectOption("FR");
      await panel().getByRole("link", { name: /CANAL\+ SPORT/ }).waitFor();
      await active().focus();
      await page.keyboard.press("Home");
      assert.equal(await active().textContent(), summary);
      const kickoffText = await panel().textContent();
      await page.evaluate(() => {
        localStorage.setItem("tz", "Europe/Paris");
        dispatchEvent(new Event("tz-change"));
      });
      const parisKickoff = new Intl.DateTimeFormat(({ en: "en-US", es: "es-AR", fr: "fr-FR", it: "it-IT" })[lang], { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).format(kickoff);
      await panel().getByText(parisKickoff, { exact: true }).waitFor();
      assert.notEqual(await panel().textContent(), kickoffText);
      await page.keyboard.press("ArrowLeft");
      assert.equal(await active().textContent(), "TV");
      assert.equal(await panel().getByRole("combobox").inputValue(), "FR");
      await panel().getByRole("link", { name: /CANAL\+ SPORT/ }).waitFor();
      await noOverflow();
      if (lang === "es") {
        await tab(summary).click();
        await screenshot(page, "final", width, theme);
      }

      const pending = await open(page, fixtures.pending, lang, theme);
      assert.equal(pending.pendingFixture.startsAt, null);
      assert.equal(await active().textContent(), summary);
      await fixture.getByText(pendingLabel, { exact: true }).waitFor();
      assert.match(await fixture.textContent(), /Agen.*Nevers/);
      assert.equal(await tab("TV").count(), 0);
      await panel().getByRole("link", { name: /LNR/ }).waitFor();
      assert.equal(await score.textContent(), "–");
      await noOverflow();
      if (lang === "es") await screenshot(page, "pending", width, theme);
      assert.deepEqual(errors, []);
      report.push({ width, lang, theme });
      await c.unrouteAll({ behavior: "wait" });
      await c.close();
    }

    for (const width of [1440, 390]) {
      const c = await context(width, "es", "light");
      const page = await c.newPage();
      const head = await open(page, { id: 16243, competition: "fr-top14" }, "es", "light");
      assert.ok(head.headToHead.matches.some(row => row.id === 15100));
      assert.ok(head.headToHead.matches.some(row => row.id === 15183));
      await page.getByRole("tab", { name: "Enfrentamientos" }).click();
      const panel = page.getByRole("tabpanel");
      for (const id of [15100,15183]) {
        const meeting = panel.locator(`a[href="/matches/fr-top14/${id}"]`);
        await meeting.waitFor();
        assert.match(await meeting.textContent(), /2025\/2026/);
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await c.unrouteAll({ behavior: "wait" });
      await c.close();
    }

    for (const width of [1440, 390]) for (const theme of ["light", "dark", "rugby"]) {
      const c = await context(width, "es", theme);
      await liveFixture(c);
      const page = await c.newPage();
      await page.clock.install();
      await open(page, fixtures.live, "es", theme);
      const live = page.locator("[data-live-status=LIVE]");
      await live.waitFor();
      assert.match(await live.textContent(), /23/);
      assert.equal(await page.locator("[data-match-center-score]").textContent(), "12 – 7");
      await page.clock.fastForward(120000);
      assert.match(await live.textContent(), /23/);
      await labelLive(page);
      await screenshot(page, "live", width, theme);
      await c.unrouteAll({ behavior: "wait" });
      await c.close();
    }
    writeFileSync(`${out}/results.json`, JSON.stringify({ passed: true, report,
      finalAndPending: "local application API", live: "browser-only observed score and minute" }, null, 2));
    console.log(`Match Center: ${report.length} language/theme/viewport combinations, real final and pending, isolated LIVE fixture`);
  }
} finally {
  await browser.close();
}
