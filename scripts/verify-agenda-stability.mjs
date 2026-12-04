import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const base = process.env.STABILITY_QA_URL || "http://127.0.0.1:3100";
const out = process.env.STABILITY_QA_OUTPUT || ".local-qa/stability-after";
const browser = await chromium.launch();
const times = [
  ["America/Argentina/Buenos_Aires", "2026-12-03T03:00:00Z"],
  ["America/New_York", "2026-12-03T05:00:00Z"],
  ["Europe/Paris", "2026-12-02T23:00:00Z"],
  ["Pacific/Auckland", "2026-12-02T11:00:00Z"],
];
const report = [];
mkdirSync(out, { recursive: true });

async function openContext(width, timezoneId) {
  const context = await browser.newContext({ viewport: { width, height: 980 }, serviceWorkers: "block",
    reducedMotion: "reduce", timezoneId });
  await context.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  await context.addInitScript(() => {
    localStorage.setItem("lang", "es");
    localStorage.setItem("theme", "light");
    localStorage.setItem("rn:analytics-consent", "denied");
  });
  return context;
}

const checkDay = (page, date) => page.locator(`[data-agenda-date][datetime="${date}"]`).waitFor();
const formatDay = (value, timeZone) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(value);
const isoDate = entry => entry.startsAt ? formatDay(new Date(entry.startsAt), "America/Argentina/Buenos_Aires") : entry.date;
const kickoff = entry => entry.startsAt ? Date.parse(entry.startsAt) : Infinity;
const officialOnly = /viprow|rugbybox|vipleague/i;

try {
  for (const [timezoneId, midnight] of times) {
    const context = await openContext(390, timezoneId);
    const page = await context.newPage();
    const before = Date.parse(midnight) - 20000;
    await page.clock.install({ time: new Date(before) });
    assert.equal((await page.goto(base, { waitUntil: "domcontentloaded" })).status(), 200);
    await page.getByRole("heading", { name: "Partidos de hoy", exact: true }).waitFor();
    const details = page.locator("[data-date-navigation]");
    await details.locator("summary").click();
    const reportedZone = await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
    assert.equal(await details.getByRole("combobox").inputValue(), reportedZone);
    assert.equal(await page.evaluate(() => localStorage.getItem("tz")), null);
    await checkDay(page, "2026-12-02");
    assert.equal(new URL(page.url()).searchParams.has("date"), false);
    assert.match(await page.locator("[data-agenda-date]").innerText(), /miércoles.*diciembre.*2026/i);
    const next = page.getByRole("button", { name: "Día siguiente" });
    const previous = page.getByRole("button", { name: "Día anterior" });
    const today = page.getByRole("button", { name: "Hoy", exact: true });
    for (const button of [previous, today, next]) {
      assert.equal(await button.isVisible(), true);
      assert.ok(await button.evaluate(node => node.getBoundingClientRect().height) >= 44);
    }
    await page.clock.fastForward(21000);
    await checkDay(page, "2026-12-03");
    assert.equal(new URL(page.url()).searchParams.has("date"), false);

    await previous.focus();
    await page.keyboard.press("Enter");
    await checkDay(page, "2026-12-02");
    await page.getByRole("heading", { name: "Partidos del día", exact: true }).waitFor();
    assert.equal(new URL(page.url()).searchParams.get("date"), "2026-12-02");
    const manualZone = timezoneId === "Pacific/Auckland" ? "America/New_York" : "Pacific/Auckland";
    await details.getByRole("combobox").selectOption(manualZone);
    await page.clock.fastForward(86460000);
    await checkDay(page, "2026-12-02");
    await page.reload({ waitUntil: "domcontentloaded" });
    await checkDay(page, "2026-12-02");
    await details.locator("summary").click();
    await page.waitForFunction(zone => document.querySelector("[data-date-navigation] select")?.value === zone, manualZone);
    assert.equal(await details.getByRole("combobox").inputValue(), manualZone);
    assert.equal(await page.evaluate(() => localStorage.getItem("tz")), manualZone);
    const localNow = new Date(await page.evaluate(() => Date.now()));
    await today.click();
    await checkDay(page, formatDay(localNow, manualZone));
    assert.equal(new URL(page.url()).searchParams.has("date"), false);
    await next.click();
    assert.equal(new URL(page.url()).searchParams.has("date"), true);
    report.push({ timezoneId, manualZone, midnight });
    await context.close();
  }

  let groupedDay;
  for (const width of [1440, 390]) {
    const staticContext = await browser.newContext({ javaScriptEnabled: false, serviceWorkers: "block",
      viewport: { width, height: 980 } });
    await staticContext.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    const historyPage = await staticContext.newPage();
    assert.equal((await historyPage.goto(base + "/?date=2026-11-27", { waitUntil: "domcontentloaded" })).status(), 200);
    await historyPage.getByRole("heading", { name: "Matches by date", exact: true }).waitFor();
    await checkDay(historyPage, "2026-11-27");
    assert.equal(new URL(historyPage.url()).searchParams.get("date"), "2026-11-27");
    await historyPage.screenshot({ path: `${out}/historical-${width}.png`, animations: "disabled" });
    await staticContext.close();

    const context = await openContext(width, "America/Argentina/Buenos_Aires");
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Partidos de hoy", exact: true }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.screenshot({ path: `${out}/home-${width}.png`, animations: "disabled" });

    // Keep the real fixture API as the oracle; use a known historical window so replay stays deterministic.
    const sample = await (await page.request.get(base + "/api/agenda?date=2026-11-27")).json();
    const byDay = new Map();
    for (const entry of sample.entries.filter(e => e.kind === "match" && e.competitionSlug)) {
      const day = isoDate(entry);
      byDay.set(day, [...(byDay.get(day) || []), entry]);
    }
    const identity = entry => JSON.stringify([entry.competitionSlug, entry.season, entry.discipline ?? ""]);
    const candidate = [...byDay.entries()].find(([, entries]) => {
      const ordered = entries.slice().sort((a,b) => kickoff(a) - kickoff(b));
      return ordered.some((entry, i) => i > 1 && identity(entry) !== identity(ordered[i - 1])
        && ordered.slice(0, i - 1).some(earlier => identity(earlier) === identity(entry)));
    });
    assert.ok(candidate, "real fixture window contains an interleaved competition");
    [groupedDay] = candidate;
    const data = await (await page.request.get(base + "/api/agenda?date=" + groupedDay)).json();
    await page.goto(base + "/?date=" + groupedDay, { waitUntil: "domcontentloaded" });
    await checkDay(page, groupedDay);
    const entries = data.entries.filter(entry => entry.kind === "match" && isoDate(entry) === groupedDay);
    const grid = page.locator('section[aria-label="Agenda"]');
    await grid.locator("[data-disclosure-ready=true]").first().waitFor();
    const displayed = await grid.locator("[data-competition-group]").evaluateAll(groups => groups.map(group => (
      [...group.querySelectorAll("article[id]")].map(row => row.id)
    )));
    assert.deepEqual(displayed.flat().sort(), entries.map(entry => entry.id).sort());
    const byId = new Map(entries.map(entry => [entry.id, entry]));
    const observedIdentities = displayed.map(ids => identity(byId.get(ids[0])));
    assert.equal(new Set(observedIdentities).size, observedIdentities.length);
    for (const ids of displayed) {
      assert.ok(ids.every(id => identity(byId.get(id)) === identity(byId.get(ids[0]))));
      assert.deepEqual(ids.map(id => kickoff(byId.get(id))), ids.map(id => kickoff(byId.get(id))).sort((a,b)=>a-b));
    }
    const firsts = displayed.map(ids => kickoff(byId.get(ids[0])));
    assert.deepEqual(firsts, firsts.slice().sort((a,b)=>a-b));
    await page.screenshot({ path: `${out}/grouped-${width}.png`, animations: "disabled" });

    await page.goto(base + "/watch", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Plataformas y guías oficiales" }).waitFor();
    assert.equal(await page.locator("a[href]").evaluateAll(links => links.some(link => /viprow|rugbybox|vipleague/i.test(link.href))), false);
    assert.doesNotMatch(await page.locator("main").innerText(), officialOnly);
    await page.getByRole("combobox", { name: "País para consultar" }).selectOption("FR");
    await page.getByRole("link", { name: /CANAL\+/ }).first().waitFor();
    await page.getByText("Partido sin verificar", { exact: true }).first().waitFor();
    await page.screenshot({ path: `${out}/watch-${width}.png`, animations: "disabled" });
    assert.deepEqual(errors, []);
    await context.close();
  }
  writeFileSync(`${out}/results.json`, JSON.stringify({ passed: true, report, groupedDay, legalViewing: true }, null, 2));
  console.log(JSON.stringify({ passed: true, midnightZones: report.length, groupedDay, officialViewing: true }));
} finally {
  await browser.close();
}
