// Prompt: prompts/insights-editorial.prompt.md

import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";

const base = process.env.INSIGHTS_QA_URL || "http://127.0.0.1:3100";
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/, "use the owned local server for product verification");
const captureDir = process.env.INSIGHTS_QA_SCREENSHOTS || ".local-qa/adsense-value-after";
const snapshot = JSON.parse(await readFile(new URL("../data/supabase-snapshot.json", import.meta.url), "utf8"));
const adDomain = /(^|\.)(googlesyndication\.com|doubleclick\.net|googleadservices\.com|fundingchoicesmessages\.google\.com)$/i;
const languages = {
  en: { controls: ["Competition", "Edition", "Team", "Compare with"], more: "More", trust: ["Editorial policy", "About RugbyNow", "Privacy Policy", "Sources and coverage", "Terms of Use"], unequal: "different numbers" },
  es: { controls: ["Competición", "Edición", "Equipo", "Comparar con"], more: "Más", trust: ["Política editorial", "Sobre RugbyNow", "Politica de privacidad", "Fuentes y cobertura", "Terminos de uso"], unequal: "distinta cantidad" },
  fr: { controls: ["Compétition", "Édition", "Équipe", "Comparer avec"], more: "Plus", trust: ["Politique éditoriale", "A propos de RugbyNow", "Politique de confidentialite", "Sources et couverture", "Conditions d'utilisation"], unequal: "nombre de matchs différent" },
  it: { controls: ["Competizione", "Edizione", "Squadra", "Confronta con"], more: "Altro", trust: ["Politica editoriale", "Su RugbyNow", "Informativa sulla privacy", "Fonti e copertura", "Termini di utilizzo"], unequal: "numero diverso" },
};
const trustPaths = ["editorial", "about", "privacy", "sources", "terms"];
const teams = new Map(snapshot.teams.map(team => [team.id, team]));
const rowById = new Map(snapshot.matches.map(row => [row.id, row]));
const browser = await chromium.launch();
const attempted = [];

async function blockThirdParties(context) {
  await context.route("**/*", route => {
    const target = new URL(route.request().url());
    if (adDomain.test(target.hostname)) attempted.push(target.href);
    return target.origin === base ? route.continue() : route.abort("blockedbyclient");
  });
}
async function visit(page, path) {
  const result = await page.goto(base + path, { waitUntil: "domcontentloaded" });
  assert.equal(result.status(), 200, path);
}
async function canonical(page, path) {
  assert.equal(new URL(await page.locator('link[rel="canonical"]').getAttribute("href"), base).pathname, path);
  assert.equal(await page.locator('link[rel="alternate"][hreflang]').count(), 0);
  const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
  const data = schemas.map(text => JSON.parse(text)).find(item => item["@type"] === "WebPage" && item.url.endsWith(path));
  assert.ok(data, path);
  assert.equal(data.publisher.name, "RugbyNow");
  assert.equal(data.author.name, "RugbyNow");
  assert.equal(data.dateModified, undefined);
}

async function noAds(page) {
  assert.equal(await page.locator("body").getAttribute("data-adsense-status"), "not-approved");
  assert.equal(await page.locator("#adsense-loader, ins.adsbygoogle").count(), 0);
  assert.equal(await page.evaluate(() => window.__insightsAdPushes), 0);
}

async function themeContrast(page, selector) {
  const { color, surface, background } = await page.locator(selector).first().evaluate(element => {
    const style = getComputedStyle(element);
    return {
      color: style.color,
      surface: getComputedStyle(element.closest("section, [data-trust-page] > div")).backgroundColor,
      background: getComputedStyle(document.body).backgroundColor,
    };
  });
  const channels = value => (value.match(/[\d.]+/g) || []).map(Number);
  const behind = channels(background);
  const panel = channels(surface);
  const opacity = panel[3] ?? 1;
  const effective = behind.slice(0, 3).map((channel, index) => channel * (1 - opacity) + panel[index] * opacity);
  function luminance(rgb) {
    const linear = rgb.slice(0, 3).map(channel => {
      const srgb = channel / 255;
      return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  }
  const values = [luminance(channels(color)), luminance(effective)].sort((a, b) => b - a);
  assert.ok((values[0] + 0.05) / (values[1] + 0.05) >= 4.5, selector + " text contrast at " + page.url());
}

async function checkReferences(page, slug, teamIds, editionId) {
  const panels = await page.locator("[data-insights-recent]").all();
  assert.equal(panels.length, teamIds.length);
  let firstHref;
  for (const [index, panel] of panels.entries()) {
    const links = await panel.locator("li a").all();
    assert.ok(links.length > 0 && links.length <= 5);
    for (const link of links) {
      const href = await link.getAttribute("href");
      assert.match(href, new RegExp("^/matches/" + slug + "/\\d+$"));
      const match = rowById.get(Number(href.split("/").at(-1)));
      assert.equal(match?.status, "FT");
      assert.equal(match.season_id, editionId);
      assert.ok([match.home_team_id, match.away_team_id].includes(teamIds[index]));
      assert.equal((await link.locator("time").getAttribute("datetime")), match.match_date);
      assert.equal((await link.locator("strong").textContent()), teams.get(match.home_team_id).name + " " + match.home_score + "–" + match.away_score + " " + teams.get(match.away_team_id).name);
      firstHref ??= href;
    }
  }
  return firstHref;
}

function snapshotSample(slug, edition, teamId) {
  const competition = snapshot.competitions.find(row => row.slug === slug);
  assert.ok(snapshot.seasons.some(season => season.id === edition && season.competition_id === competition.id));
  const sample = snapshot.matches.filter(row => {
    const time = row.kickoff_time;
    const before = time
      ? Date.parse(row.match_date + "T" + time + "Z") <= Date.parse(snapshot.generatedAt)
      : row.match_date < snapshot.generatedAt.slice(0, 10);
    return row.season_id === edition && row.status === "FT" && before && row.home_score != null && row.away_score != null
      && [row.home_team_id, row.away_team_id].includes(teamId);
  });
  const result = { won: 0, drawn: 0, lost: 0, pointsFor: 0, pointsAgainst: 0 };
  for (const row of sample) {
    const home = row.home_team_id === teamId;
    const scored = home ? row.home_score : row.away_score;
    const conceded = home ? row.away_score : row.home_score;
    result[scored > conceded ? "won" : scored === conceded ? "drawn" : "lost"]++;
    result.pointsFor += scored;
    result.pointsAgainst += conceded;
  }
  const difference = result.pointsFor - result.pointsAgainst;
  return {
    played: sample.length, ...result, difference,
    pointsForAverage: result.pointsFor / sample.length,
    pointsAgainstAverage: result.pointsAgainst / sample.length,
    differenceAverage: difference / sample.length,
  };
}

async function scoreTable(page, slug, edition, teamIds, lang) {
  const round = new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const roundSigned = new Intl.NumberFormat(lang, { signDisplay: "exceptZero", minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const whole = new Intl.NumberFormat(lang);
  const signed = new Intl.NumberFormat(lang, { signDisplay: "exceptZero" });
  const sample = teamIds.map(id => snapshotSample(slug, edition, id));
  assert.equal(await page.locator("[data-insights-metric]").count(), 10);
  for (const metric of Object.keys(sample[0])) {
    const formatter = metric === "difference" ? signed : metric === "differenceAverage" ? roundSigned : metric.endsWith("Average") ? round : whole;
    assert.deepEqual(await page.locator('[data-insights-metric="' + metric + '"] td').allTextContents(),
      sample.map(row => formatter.format(row[metric])), metric);
  }
  return sample;
}

try {
  await mkdir(captureDir, { recursive: true });
  const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 950 }, serviceWorkers: "block" });
  await blockThirdParties(noJs);
  const server = await noJs.newPage();
  await visit(server, "/insights");
  assert.equal(await server.getByRole("heading", { level: 1 }).textContent(), "RugbyNow Insights.");
  const selects = server.locator("[data-insights] select");
  assert.equal(await selects.nth(0).inputValue(), "fr-pro-d2");
  const initialEdition = Number(await selects.nth(1).inputValue());
  const initialTeams = await Promise.all([selects.nth(2).inputValue(), selects.nth(3).inputValue()]).then(ids => ids.map(Number));
  const matchHref = await checkReferences(server, "fr-pro-d2", initialTeams, initialEdition);
  await scoreTable(server, "fr-pro-d2", initialEdition, initialTeams, "en");
  assert.equal(await server.locator("[data-insights-generated]").getAttribute("datetime"), new Date(snapshot.generatedAt).toISOString());
  assert.equal(await server.locator("[data-insights] h3").count(), 3);
  assert.equal(await server.locator("footer").getByRole("link", { name: "RugbyNow Insights" }).getAttribute("href"), "/insights");
  await canonical(server, "/insights");
  await visit(server, matchHref);
  const matchResponse = await server.request.get(base + "/api/matches/" + matchHref.split("/").at(-1) + "?competition=fr-pro-d2");
  assert.equal(matchResponse.status(), 200);
  const loadedMatch = (await matchResponse.json()).match;
  assert.equal(Number(loadedMatch.id), Number(matchHref.split("/").at(-1)));
  assert.equal(loadedMatch.home_score, rowById.get(Number(loadedMatch.id)).home_score);
  await visit(server, "/editorial");
  await canonical(server, "/editorial");
  assert.equal(await server.locator('[data-trust-page="editorial"] a[href^="mailto:"]').getAttribute("href"), "mailto:lopresttivito@gmail.com");
  await visit(server, "/weekly/week-1");
  assert.match(await server.locator('meta[name="robots"]').getAttribute("content"), /noindex.*follow/);
  await noJs.close();

  for (const width of [1440, 390]) {
    for (const [lang, copy] of Object.entries(languages)) {
      for (const theme of ["rugby", "light", "dark"]) {
        const context = await browser.newContext({
          viewport: { width, height: width === 1440 ? 950 : 844 },
          locale: "de-DE", timezoneId: "Pacific/Auckland", serviceWorkers: "block", reducedMotion: "reduce",
        });
        await blockThirdParties(context);
        await context.addInitScript(({ lang, theme }) => {
          localStorage.setItem("lang", lang);
          localStorage.setItem("theme", theme);
          localStorage.setItem("rn:analytics-consent", "granted");
          window.__insightsAdPushes = 0;
          const queue = [];
          queue.push = (...args) => {
            window.__insightsAdPushes++;
            return Array.prototype.push.apply(queue, args);
          };
          window.adsbygoogle = queue;
        }, { lang, theme });
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        await visit(page, "/insights");
        await page.waitForFunction(({lang, theme}) => document.documentElement.lang === lang
          && document.documentElement.classList.contains("theme-" + theme), {lang, theme});
        const [competition, edition, first, compare] = copy.controls.map(name => page.getByRole("combobox", { name, exact: true }));
        await competition.waitFor();
        assert.equal(await competition.inputValue(), "fr-pro-d2");
        const currentTeams = [Number(await first.inputValue()), Number(await compare.inputValue())];
        const sample = await scoreTable(page, "fr-pro-d2", Number(await edition.inputValue()), currentTeams, lang);
        if (sample[0].played !== sample[1].played) assert.match(await page.locator("[data-insights] [role='status']").first().textContent(), new RegExp(copy.unequal));
        await themeContrast(page, "[data-insights] section p");
        await noAds(page);
        if (lang === "en") await page.screenshot({ path: captureDir + "/insights-" + theme + "-" + width + ".png", animations: "disabled" });

        // Use the actual menu and a native control via keyboard before exercising its options.
        const more = page.getByRole("button", { name: copy.more, exact: true });
        await more.focus();
        await more.press("Enter");
        assert.equal(await page.locator("#rn-more-links").getByRole("link", { name: "RugbyNow Insights" }).getAttribute("href"), "/insights");
        await page.keyboard.press("Escape");
        await competition.press("End");
        assert.notEqual(await competition.inputValue(), "fr-pro-d2");
        const multipleEditions = snapshot.competitions.find(comp => new Set(snapshot.matches.filter(row => row.status === "FT")
          .map(row => row.season_id).filter(id => snapshot.seasons.some(season => season.id === id && season.competition_id === comp.id))).size > 1);
        await competition.selectOption(multipleEditions.slug);
        assert.ok(await edition.locator("option").count() > 1);
        const firstEdition = await edition.inputValue();
        await edition.press("End");
        assert.notEqual(await edition.inputValue(), firstEdition);
        const chosenId=Number(await edition.inputValue());
        const chosenName=snapshot.seasons.find(row=>row.id===chosenId).name;
        const editionLink=await page.locator('section[aria-labelledby="insights-coverage"] a[href^="/leagues/"]').getAttribute("href");
        assert.equal(new URL(editionLink,base).searchParams.get("season"),chosenName);
        await compare.selectOption("0");
        assert.equal(await page.locator("[data-insights-recent]").count(), 1);
        await first.press("End");
        await checkReferences(page, await competition.inputValue(), [Number(await first.inputValue())], Number(await edition.inputValue()));
        await scoreTable(page, await competition.inputValue(), Number(await edition.inputValue()), [Number(await first.inputValue())], lang);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

        for (const [index, path] of trustPaths.entries()) {
          await visit(page, "/" + path);
          const content = page.locator('[data-trust-page="' + path + '"]');
          await content.waitFor();
          await page.getByRole("heading", { name: copy.trust[index] + ".", exact: true, level: 1 }).waitFor();
          await themeContrast(page, '[data-trust-page="' + path + '"] p');
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), path + " does not overflow");
          await noAds(page);
          if (lang === "en" && theme === "light") await page.screenshot({ path: captureDir + "/" + path + "-" + width + ".png", animations: "disabled" });
        }

        if (lang === "en" && theme === "light") {
          await visit(page, "/weekly");
          assert.match(await page.locator("h1").textContent(), /archive/i);
          assert.equal(await page.getByText(/upgraded with AI/i).count(),0);
          assert.ok(await page.locator("time[datetime]").first().isVisible());
          assert.match(await page.locator("time[datetime]").first().textContent(), /UTC/);
          assert.ok(await page.locator("h2").count() > 1, "archived digest stays populated");
        }
        assert.deepEqual(errors, [], [width, lang, theme].join(" "));
        await context.unrouteAll({ behavior: "wait" });
        await context.close();
      }
    }
  }
  assert.deepEqual(attempted, [], "blocked advertising requests still count as attempted delivery");
  console.log(JSON.stringify({ insights: true, ssr: true, trust: true, variants: 24, attemptedAds: attempted.length, captureDir }));
} finally {
  await browser.close();
}
