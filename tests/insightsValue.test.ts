import assert from "node:assert/strict";
import test from "node:test";
import snapshot from "../data/supabase-snapshot.json";
import { buildInsights, insightsMatchPath } from "../lib/insightsResults";
import { SEARCH_CORE_PATHS, searchPaths } from "../lib/searchIndex";
import { GET as coreSitemap } from "../app/core-sitemap.xml/route";
import sitemap from "../app/sitemap";
import { insightsCopy } from "../app/insights/copy";
import { trustCopy } from "../app/components/editorial/trustCopy";
import { t } from "../lib/i18n";
import { getAdDeliveryStatus } from "../lib/advertising";

test("bundled Pro D2 has real matches, sufficient teams and exact score references", () => {
  const data = buildInsights(snapshot);
  assert.equal(data.generatedAt, new Date(snapshot.generatedAt).toISOString());
  const [defaultCompetition] = data.competitions;
  assert.equal(defaultCompetition.slug, "fr-pro-d2");
  const [edition] = defaultCompetition.editions;
  assert.ok(edition.matches > 0 && edition.teams.length >= 2);
  const byId = new Map(snapshot.matches.map(match => [match.id, match]));
  const teams = new Map(snapshot.teams.map(team => [team.id, team.name]));
  for (const competition of data.competitions) {
    for (const season of competition.editions) {
      assert.equal(season.matches * 2, season.teams.reduce((total, team) => total + team.played, 0));
      for (const team of season.teams) {
        assert.equal(team.recent.length, Math.min(team.played, 5));
        for (const game of team.recent) {
          const match = byId.get(game.id);
          assert.ok(match && match.status === "FT");
          assert.equal(match.season_id, season.id);
          assert.equal(game.homeScore, match.home_score);
          assert.equal(game.awayScore, match.away_score);
          assert.equal(game.home, teams.get(match.home_team_id!));
          assert.equal(game.away, teams.get(match.away_team_id!));
          assert.ok([match.home_team_id, match.away_team_id].includes(team.id));
          assert.equal(insightsMatchPath(competition.slug, game.id), "/matches/" + competition.slug + "/" + match.id);
        }
      }
    }
  }
});

test("both public sitemaps enumerate only canonical Insights and policy paths without invented dates", async () => {
  assert.ok(SEARCH_CORE_PATHS.includes("/weekly"), "the dated weekly archive stays discoverable");
  assert.ok(!searchPaths(snapshot).includes("/weekly/week-1"));
  const core = await coreSitemap().text();
  for (const path of ["/insights", "/editorial"]) {
    assert.ok(searchPaths(snapshot).includes(path));
    assert.ok(core.includes("<loc>https://rugby-now.com" + path + "</loc>"));
    assert.deepEqual(sitemap().find(row => row.url.endsWith(path)), { url: "https://rugby-now.com" + path });
  }
});

test("every supported language offers complete original guides and consent distinction while delivery remains blocked", () => {
  assert.deepEqual(Object.keys(insightsCopy).sort(), ["en", "es", "fr", "it"]);
  assert.deepEqual(Object.keys(trustCopy).sort(), ["en", "es", "fr", "it"]);
  for (const language of ["en", "es", "fr", "it"] as const) {
    assert.equal(insightsCopy[language].labels.length, 10);
    assert.equal(insightsCopy[language].guides.length, 3);
    assert.ok(insightsCopy[language].guides.every(guide => guide.title && guide.text.length > 170));
    assert.match(trustCopy[language].adsConsent, /Google Analytics/);
    assert.match(trustCopy[language].adsConsent, /AdSense/);
  }
  assert.equal(getAdDeliveryStatus(), "not-approved");
});

test("weekly archive is explicit in every language instead of promising current coverage",()=>{
 for(const lang of ["en","es","fr","it"] as const){
  assert.match(t(lang,"weeklyHubTitle"),/archive|archivo|archives|archivio/i);
  assert.doesNotMatch(t(lang,"weeklyHubBody"),/upgraded with AI|mejorar con IA/i);
  assert.notEqual(t(lang,"weeklyUpcomingMatches"),t(lang,"upcomingMatches"));
 }
});
