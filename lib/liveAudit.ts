// Prompt: prompts/live-health.prompt.md

import fs from "node:fs";
import type { Page } from "playwright";
import { rugbyDiscipline } from "./headToHead";
import { t } from "./i18n";
import type { Lang } from "./usePrefs";
import {
  acceptLiveReading, distribution, evaluateLiveEvidence, evidenceTime, isActiveLiveScore, readImportAttempt, readLiveScore, readScoreVersion,
  sameLiveIdentity, sameLiveScore, summarizeMonitorRuns, type LiveIdentity, type LiveReading,
  type MonitorRun, type ProviderAttempt,
} from "./liveHealth";
import { parseLnrLiveObservation } from "./lnrLiveObservation";
import { parseMatchId, probeEndpoint, record, summarizeRuns, type WorkflowRun } from "./operationalHealth";
import { appendSourceStatusDetail, readSourceStatusDetail, sourceStatusLabel } from "./sourceStatusDetail";

const stages = ["source", "api", "dom"] as const;
type PollStage = typeof stages[number];
type Match = {
  identity: LiveIdentity;
  window: { from: string; to: string };
  sourceFormat: "json" | "lnr";
  liveUrl: URL;
  resultsUrl?: URL;
  apiEventUrl: string;
};
type Plan = {
  base: URL;
  mode: "public" | "replay";
  deadline: number;
  budget: number;
  intervalMs: Record<PollStage | "idle", number>;
  matches: Match[];
};
const loopback = (url: URL) => ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
const trim = (value: unknown) => typeof value === "string" && value.length <= 150 ? value.trim() : "";
const slug = (value: unknown) => /^[a-z0-9][a-z0-9-]*$/.test(trim(value)) ? trim(value) : "";
const iso = (ms = Date.now()) => new Date(ms).toISOString();

function readIdentity(value: unknown): LiveIdentity | null {
  const row = record(value);
  const provider = slug(row.provider), eventId = trim(row.eventId), competition = slug(row.competition);
  const edition = trim(row.edition), discipline = trim(row.discipline), home = slug(row.home), away = slug(row.away);
  const matchId = typeof row.matchId === "number" ? parseMatchId(String(row.matchId)) : null;
  if (!provider || !eventId || !competition || !edition || discipline !== rugbyDiscipline(competition)
    || !home || !away || home === away || matchId === null) return null;
  return { provider, eventId, matchId, competition, edition, discipline, home, away };
}

function publicUrl(value: unknown, mode: Plan["mode"]) {
  if (typeof value !== "string" || value.length > 2048) throw Error("Expected a bounded public or loopback URL.");
  const url = new URL(value);
  if (url.username || url.password || (mode === "replay"
    ? !loopback(url) || !["http:", "https:"].includes(url.protocol)
    : url.protocol !== "https:" || loopback(url))) throw Error("URL is outside the plan's observation mode.");
  return url;
}

function eventUrl(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
    url.hash = "";
    return url.href;
  } catch {
    return null;
  }
}

export function parseLivePlan(value: unknown, base: URL, now: number): Plan {
  const row = record(value);
  const mode = row.mode;
  if (mode !== "public" && mode !== "replay") throw Error("Choose public or replay.");
  publicUrl(base.href, mode);
  const deadline = Date.parse(String(row.deadline));
  if (!Number.isFinite(deadline) || iso(deadline) !== row.deadline || deadline <= now || deadline - now > 8 * 3600_000) {
    throw Error("Deadline must be canonical UTC and within the next eight hours.");
  }
  const budget = row.requestBudget;
  if (typeof budget !== "number" || !Number.isInteger(budget) || budget < 1 || budget > 10_000) {
    throw Error("Request budget must be 1..10000.");
  }
  const intervals = record(row.intervalSeconds);
  const bounds = { source: [30, 60], api: [10, 15], dom: [10, 15], idle: [60, 600] };
  const intervalMs = Object.fromEntries((["idle", ...stages] as const).map(stage => {
    const seconds = intervals[stage], [min, max] = bounds[stage];
    if (typeof seconds !== "number" || !Number.isInteger(seconds) || seconds < min || seconds > max) {
      throw Error(`Interval for ${stage} must be ${min}..${max} seconds.`);
    }
    return [stage, seconds * 1000];
  })) as Plan["intervalMs"];
  if (!Array.isArray(row.matches) || row.matches.length > 3) throw Error("Supply zero to three match identities.");
  const ids = new Set<string>();
  const events = new Set<string>();
  const matches = row.matches.map((value): Match => {
    const match = record(value), identity = readIdentity(match.identity), window = record(match.window);
    const { from, to } = window;
    const fromMs = Date.parse(String(from)), toMs = Date.parse(String(to));
    if (!identity || typeof from !== "string" || typeof to !== "string" || !(toMs > fromMs)
      || iso(fromMs) !== from || iso(toMs) !== to || fromMs >= deadline) throw Error("Invalid match identity or window.");
    const key = JSON.stringify([identity.competition, identity.matchId]);
    const eventKey = JSON.stringify([identity.provider, identity.eventId, identity.competition, identity.edition]);
    if (ids.has(key) || events.has(eventKey)) throw Error("Duplicate match or provider event.");
    ids.add(key);
    events.add(eventKey);
    const { sourceFormat } = match;
    if (sourceFormat !== "json" && sourceFormat !== "lnr") throw Error("Unknown source format.");
    const liveUrl = publicUrl(match.liveUrl, mode);
    const resultsUrl = match.resultsUrl === undefined ? undefined : publicUrl(match.resultsUrl, mode);
    const apiEventUrl = eventUrl(match.apiEventUrl);
    if (liveUrl.hash || resultsUrl?.hash || !apiEventUrl) throw Error("Invalid source or API event URL.");
    if (sourceFormat === "lnr") {
      const hosts: Record<string, string> = { "fr-pro-d2": "prod2.lnr.fr", "fr-top14": "top14.lnr.fr" };
      if (identity.provider !== "lnr" || !hosts[identity.competition] || (mode === "public"
        && (liveUrl.host !== hosts[identity.competition] || (resultsUrl && resultsUrl.host !== liveUrl.host)))) {
        throw Error("Invalid LNR scoreboard identity.");
      }
    }
    return { identity, sourceFormat, liveUrl, resultsUrl, apiEventUrl, window: { from, to } };
  });
  return { base, mode, deadline, budget, intervalMs, matches };
}

export function readAuditArtifacts(paths: string[], now: number) {
  if (paths.length > 100) throw Error("Supply at most 100 local artifacts.");
  const imports: ProviderAttempt[] = [];
  const readings: LiveReading[] = [];
  const workflowRuns: WorkflowRun[] = [];
  const runIds = new Set<number>();
  let ignored = 0, unreadable = 0;
  for (const path of paths) {
    let value: unknown;
    try {
      const info = fs.statSync(path);
      if (!info.isFile() || info.size > 2_000_000) throw Error("Invalid local audit artifact.");
      value = JSON.parse(fs.readFileSync(path, "utf8"));
    } catch {
      unreadable++;
      continue;
    }
    const object = record(value);
    if (Array.isArray(object.workflow_runs)) {
      for (const value of object.workflow_runs) {
        const run = record(value);
        if (typeof run.id !== "number" || !Number.isSafeInteger(run.id) || runIds.has(run.id)
          || !["name", "event", "head_branch", "status", "created_at", "run_started_at", "updated_at"].every(key =>
            typeof run[key] === "string") || (run.conclusion !== null && typeof run.conclusion !== "string")) continue;
        workflowRuns.push(run as WorkflowRun);
        runIds.add(run.id);
      }
      continue;
    }
    const rows = Array.isArray(value) ? value : [value];
    for (const row of rows) {
      const raw = record(row);
      if (raw.stage === "receipt" || raw.stage === "write") {
        const identity = readIdentity(raw), score = readLiveScore(raw);
        const at = evidenceTime(raw.at, now);
        const version = evidenceTime(raw.versionAt, at.ageMs === null ? now : Date.parse(at.checkedAt));
        if (identity && score && at.ageMs !== null && version.ageMs !== null) {
          readings.push({ ...identity, ...score, stage: raw.stage, at: at.checkedAt, versionAt: version.checkedAt,
            provenance: "event-artifact" });
        } else ignored++;
      } else {
        const attempt = readImportAttempt(raw, now);
        if (attempt) imports.push(attempt);
        else ignored++;
      }
    }
  }
  return { imports, readings, ignored, unreadable, workflowRuns };
}

function cacheEvidence(headers: Headers) {
  const age = headers.get("age");
  const ageSeconds = age !== null && /^\d+$/.test(age) && Number.isSafeInteger(Number(age)) ? Number(age) : null;
  return { ageSeconds, cfCacheStatus: headers.get("cf-cache-status") };
}

async function limitedBody(response: Response) {
  const reader = response.body?.getReader();
  const decoder = new TextDecoder();
  let size = 0, text = "";
  if (reader) {
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 2_000_000) throw Error("payload_limit");
        text += decoder.decode(value, { stream: true });
      }
    } finally {
      await reader.cancel();
    }
  }
  return text + decoder.decode();
}

function sourceReading(match: Match, text: string, at: string): LiveReading | null {
  const { identity } = match;
  const rows: unknown = match.sourceFormat === "lnr"
    ? parseLnrLiveObservation(text, identity.competition, at, identity.edition).matches.map(row => ({
      ...identity, eventId: String(row.sourceId), competition: row.competitionSlug, edition: row.season,
      home: row.homeSlug, away: row.awaySlug, status: row.postponed ? "postponed" : row.status,
      homeScore: row.homeScore, awayScore: row.awayScore,
    }))
    : record(JSON.parse(text)).events;
  if (!Array.isArray(rows)) throw Error("invalid_source_payload");
  const candidates = rows.filter(value => {
    const identified = readIdentity(value);
    return identified && sameLiveIdentity(identity, identified);
  });
  if (candidates.length > 1) throw Error("duplicate_event");
  if (candidates.length === 0) return null;
  const row = record(candidates[0]), score = readLiveScore(row);
  if (!score) throw Error("invalid_source_score");
  const publishedAt = evidenceTime(row.publishedAt, Date.parse(at)).ageMs !== null ? String(row.publishedAt) : null;
  const versionAt = evidenceTime(row.versionAt, Date.parse(at)).ageMs !== null ? String(row.versionAt) : publishedAt;
  return { ...identity, ...score, stage: "source", at, publishedAt, versionAt };
}

function apiReading(match: Match, text: string, at: string): LiveReading | null {
  const { identity } = match;
  const body = record(JSON.parse(text)), row = record(body.match);
  const competition = record(body.competition).slug;
  const season = record(body.season);
  const provenance = typeof body.source === "string" ? body.source : null;
  const seasonMatches = Number.isSafeInteger(season.id)
    && (row.season_id === season.id || (provenance === "snapshot" && row.season_id === undefined));
  if (row.id !== identity.matchId || competition !== identity.competition || season.name !== identity.edition
    || !seasonMatches || record(row.home_team).slug !== identity.home
    || record(row.away_team).slug !== identity.away || eventUrl(row.source_url) !== match.apiEventUrl) return null;
  const score = readLiveScore({ status: readSourceStatusDetail(typeof row.source_url === "string" ? row.source_url : null)?.replace(/^cancelled$/, "CANC") ?? row.status,
    homeScore: row.home_score, awayScore: row.away_score });
  if (!score) return null;
  const versionAt = readScoreVersion(row.updated_at, Date.parse(at));
  return { ...identity, ...score, stage: "api", at, versionAt, provenance };
}

function matchPath(identity: LiveIdentity) {
  return `/matches/${identity.competition}/${identity.matchId}`;
}

function apiPath(identity: LiveIdentity) {
  return `/api/matches/${identity.matchId}?competition=${identity.competition}`;
}

async function domReading(page: Page, match: Match): Promise<LiveReading | null> {
  const { identity } = match;
  const raw = await page.locator("[data-match-center-score]").evaluateAll(elements => {
    if (elements.length !== 1) return null;
    const score = elements[0], section = score.closest("[data-match-center-fixture]");
    if (!section || !score.getClientRects().length || getComputedStyle(score).visibility !== "visible") return null;
    return {
      score: score.textContent?.trim(), label: score.nextElementSibling?.textContent?.trim(),
      context: score.nextElementSibling?.nextElementSibling?.textContent?.trim(),
      badge: score.nextElementSibling?.querySelector("[data-live-status]")?.getAttribute("data-live-status"),
      league: section.querySelector('a[href^="/leagues/"]')?.getAttribute("href"),
      edition: section.querySelector("span")?.textContent?.trim(),
      teams: [...section.querySelectorAll('a[href^="/teams/"]')].map(link => link.getAttribute("href")),
      receivedAt: section.querySelector(".rn-live-freshness time")?.getAttribute("datetime"),
      lang: document.documentElement.lang,
    };
  });
  if (!raw || new URL(page.url()).pathname !== matchPath(identity) || raw.league !== `/leagues/${identity.competition}`
    || raw.edition !== `· ${identity.edition}` || raw.teams.length !== 2
    || ![identity.home, identity.away].every((team, index) => raw.teams[index] ===
      `/teams/${team}${identity.discipline === "rugby-union" ? "" : `?discipline=${identity.discipline}`}`)) return null;
  const lang = (["es", "en", "fr", "it"].includes(raw.lang) ? raw.lang : "en") as Lang;
  const details = ["postponed", "suspended", "cancelled", "delayed", "abandoned", "walkover", "awarded", "after-extra-time"] as const;
  const detail = details.find(status => raw.label === sourceStatusLabel(appendSourceStatusDetail(match.apiEventUrl, status), lang));
  const status = raw.badge ?? (detail === "cancelled" ? "CANC" : detail)
    ?? (raw.label === t(lang, "statusFt") ? "FT" : raw.label === t(lang, "statusCanc") ? "CANC"
      : raw.context === t(lang, "upcoming") || raw.context === t(lang, "resultPending") ? "NS" : null);
  const scores = /^(\d+|–) – (\d+|–)$/.exec(raw.score ?? "");
  if (!scores && raw.score !== "–") return null;
  const parse = (value?: string) => value === undefined || value === "–" ? null : Number(value);
  const score = readLiveScore({ status, homeScore: parse(scores?.[1]), awayScore: parse(scores?.[2]) });
  if (!score) return null;
  const now = Date.now(), versionAt = readScoreVersion(raw.receivedAt, now);
  return { ...identity, ...score, stage: "dom", at: iso(now), versionAt, provenance: "visible-scoreboard" };
}

type Poll = { stage: PollStage; at: string; active: boolean; outcome: string; requests: number };
type Session = {
  match: Match;
  readings: LiveReading[];
  polls: Poll[];
  page?: Page;
  next: Record<PollStage, number>;
  sourceLimited: boolean;
  pageLimited: boolean;
  resultsReads: number;
  browserPolls: {at: string; active: boolean}[];
  source?: LiveReading;
  browserApi?: LiveReading;
  visibleScore?: LiveReading;
};

export async function runLiveAudit(plan: Plan, readArtifacts: (now: number) => ReturnType<typeof readAuditArtifacts>) {
  const startedAt = iso();
  let used = 0, browserRequests = 0;
  const sourceRestrictions = new Set<string>();
  const timeout = () => Math.max(1, Math.min(12_000, plan.deadline - Date.now()));
  const available = () => used < plan.budget && Date.now() < plan.deadline;
  function reserve(browser = false) {
    if (!available()) return false;
    used++;
    if (browser) browserRequests++;
    return true;
  }
  async function read(url: URL) {
    if (!reserve()) throw Error("request_budget_or_deadline");
    return fetch(url, { redirect: "error", signal: AbortSignal.timeout(timeout()) });
  }

  const sessions: Session[] = plan.matches.map(match => ({
    match, readings: [], polls: [], next: { source: 0, api: 0, dom: 0 }, resultsReads: 0,
    sourceLimited: false, pageLimited: false, browserPolls: [],
  }));
  const providerAttempts: ProviderAttempt[] = [];
  const monitorRuns: MonitorRun[] = [];
  let nextMonitor = 0;
  let browser: Awaited<ReturnType<typeof import("playwright").chromium.launch>> | undefined;
  let browserUnavailable = false;
  const monitorProbes: Awaited<ReturnType<typeof probeEndpoint>>[] = [];

  async function openPage(session: Session) {
    if (browserUnavailable || session.pageLimited) return;
    if (!browser) {
      const { chromium } = await import("playwright");
      browser = await chromium.launch({ timeout: timeout() });
    }
    const context = await browser.newContext({ serviceWorkers: "block" });
    await context.routeWebSocket("**/*", route => route.close());
    const urlPath = matchPath(session.match.identity), api = apiPath(session.match.identity);
    await context.route("**/*", async route => {
      const request = route.request(), url = new URL(request.url());
      const localApi = url.pathname + url.search === api;
      // Allow the scoreboard and its application code; block ads, analytics, and unrelated prefetch.
      if (url.origin !== plan.base.origin || request.method() !== "GET"
        || !(url.pathname === urlPath && !url.search || localApi || url.pathname.startsWith("/_next/static/"))
        || !reserve(true)) {
        await route.abort();
        return;
      }
      try {
        const requestAt = iso();
        const response = await route.fetch({ maxRedirects: 0, maxRetries: 0, timeout: timeout() });
        if (response.status() >= 300 && response.status() < 400) await route.abort();
        else {
          if (localApi) {
            session.browserPolls.push({at: requestAt, active: isActiveLiveScore(session.source)});
            const headers = new Headers(response.headers());
            // Only the app's standard match response participates in scoreboard provenance.
            if (response.ok() && Number(headers.get("content-length") ?? 0) <= 2_000_000) {
              const text = await response.text().catch(() => "");
              let row: LiveReading | null = null;
              if (text.length <= 2_000_000) {
                try {
                  row = apiReading(session.match, text, iso());
                } catch {
                  row = null;
                }
              }
              if (row) {
                const evidence = { ...row, ...cacheEvidence(headers), via: "browser" as const };
                session.readings.push(evidence);
                if (acceptLiveReading(session.browserApi, evidence)) session.browserApi = evidence;
              }
            }
          }
          await route.fulfill({ response });
        }
      } catch {
        await route.abort().catch(() => {});
      }
    });
    session.page = await context.newPage();
    await session.page.goto(new URL(urlPath, plan.base).href, { waitUntil: "domcontentloaded", timeout: timeout() });
  }

  async function pollSource(session: Session, previous: LiveReading | undefined) {
    const { match } = session;
    const { identity } = match;
    const started = iso();
    let requests = 0;
    let observation: LiveReading | null = null;
    let outcome = "event_not_listed";
    let changes: number | null = null;
    async function readFeed(url: URL) {
      if (!available() || sourceRestrictions.has(url.origin)) return null;
      requests++;
      const response = await read(url);
      if ([401, 403, 429].includes(response.status) || response.headers.has("retry-after")) {
        sourceRestrictions.add(url.origin);
        session.sourceLimited = true;
      }
      if (!response.ok) {
        await response.body?.cancel();
        throw Error(`source_http_${response.status}`);
      }
      const text = await limitedBody(response);
      const row = sourceReading(match, text, iso());
      return row && { ...row, ...cacheEvidence(response.headers), provenance: match.sourceFormat };
    }
    try {
      observation = await readFeed(match.liveUrl);
      if (!observation && match.resultsUrl && isActiveLiveScore(previous) && session.resultsReads < 3
        && available() && !sourceRestrictions.has(match.resultsUrl.origin)) {
        session.resultsReads++;
        const final = await readFeed(match.resultsUrl);
        if (final?.status === "FT") observation = final;
      }
      if (observation) {
        session.readings.push(observation);
        if (acceptLiveReading(previous, observation)) {
          outcome = "valid";
          changes = Number(!!previous && !sameLiveScore(previous, observation));
          session.source = observation;
          session.resultsReads = 0;
        } else {
          outcome = "stale_or_conflicting_version";
        }
      }
    } catch (error) {
      outcome = error instanceof Error && /^source_http_\d{3}$/.test(error.message) ? error.message : "source_read_failed";
    }
    if (requests) providerAttempts.push({provider: identity.provider, competition: identity.competition,
      execution: `plan:${started}:${identity.matchId}`, at: iso(), valid: outcome === "valid", requests,
      changes});
    return { outcome, requests };
  }

  async function pollApi(session: Session) {
    const response = await read(new URL(apiPath(session.match.identity), plan.base));
    if (!response.ok) {
      await response.body?.cancel();
      return `api_http_${response.status}`;
    }
    const text = await limitedBody(response);
    const reading = apiReading(session.match, text, iso());
    if (!reading) return "identity_or_score";
    session.readings.push({ ...reading, ...cacheEvidence(response.headers), via: "audit" });
    return "read";
  }

  async function pollDom(session: Session) {
    if (!session.page) {
      try {
        await openPage(session);
      } catch {
        if (browser) session.pageLimited = true;
        else browserUnavailable = true;
        return "browser_or_page_unavailable";
      }
    }
    if (!session.page) return "browser_or_page_unavailable";
    await session.page.locator("[data-match-center-score]").waitFor({ state: "visible", timeout: Math.min(2500, timeout()) })
      .catch(() => {});
    const browserApi = session.browserApi;
    const reading = await domReading(session.page, session.match);
    if (!reading) return "scoreboard_unavailable";
    const prior = session.visibleScore;
    session.visibleScore = reading;
    const observedTerminalChange = !isActiveLiveScore(reading) && prior && !sameLiveScore(prior, reading);
    session.readings.push(browserApi?.versionAt && sameLiveScore(browserApi, reading)
      && (browserApi.versionAt === reading.versionAt || (!reading.versionAt && observedTerminalChange))
      ? { ...reading, versionAt: browserApi.versionAt, provenance: browserApi.provenance, via: "browser" }
      : reading);
    return "read";
  }

  let stopReason = "windows_complete";
  try {
    while (available() && sessions.length) {
      const now = Date.now();
      const windows = sessions.filter(session => now < Date.parse(session.match.window.to));
      if (!windows.length) break;
      for (const session of sessions) {
        if (session.page && !windows.includes(session)) {
          await session.page.context().close();
          session.page = undefined;
        }
      }
      const inWindow = windows.filter(session => now >= Date.parse(session.match.window.from));
      if (inWindow.length && nextMonitor <= now && reserve()) {
        const probe = await probeEndpoint(plan.base.origin, { path: "/api/live-monitor", expected: 200, kind: "monitor" }, fetch, timeout());
        monitorProbes.push(probe);
        if (probe.monitorRun) monitorRuns.push(probe.monitorRun);
        nextMonitor = Date.now() + plan.intervalMs.idle;
      }

      for (const session of inWindow) {
        for (const stage of stages) {
          const started = Date.now();
          if (!available() || started >= Date.parse(session.match.window.to) || session.next[stage] > started) continue;
          const active = isActiveLiveScore(session.source);
          if (stage === "source" && (session.sourceLimited || sourceRestrictions.has(session.match.liveUrl.origin))) continue;
          if (stage === "dom" && (!session.source || session.pageLimited || browserUnavailable)) continue;
          const at = iso(started);
          let outcome = "read_failed", requests = 0;
          try {
            if (stage === "source") {
              ({ outcome, requests } = await pollSource(session, session.source));
            } else if (stage === "api") {
              requests = 1;
              outcome = await pollApi(session);
            } else {
              const before = browserRequests;
              outcome = await pollDom(session);
              requests = browserRequests - before;
            }
          } catch {
            outcome = `${stage}_read_failed`;
          }
          session.polls.push({ stage, at, active, outcome, requests });
          session.next[stage] = started + (isActiveLiveScore(session.source) ? plan.intervalMs[stage] : plan.intervalMs.idle);
        }
      }

      if (!available()) break;
      const next = windows.flatMap(session => [
        Date.parse(session.match.window.to),
        ...(!inWindow.includes(session) ? [Date.parse(session.match.window.from)] : []),
        ...stages.flatMap(stage => (
          stage === "source" && (session.sourceLimited || sourceRestrictions.has(session.match.liveUrl.origin))
          || stage === "dom" && (!session.source || session.pageLimited || browserUnavailable)
          || session.next[stage] === 0 ? [] : [session.next[stage]])),
      ]);
      const wait = Math.min(plan.deadline, ...next, ...(inWindow.length ? [nextMonitor] : [])) - Date.now();
      if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
      else await new Promise(resolve => setTimeout(resolve, 50));
    }
    if (used >= plan.budget) stopReason = "request_budget";
    else if (Date.now() >= plan.deadline) stopReason = "deadline";
  } finally {
    await browser?.close();
  }

  const now = Date.now();
  const artifacts = readArtifacts(now);
  const matches = sessions.map(session => {
    const { match, readings, polls } = session;
    const relevant = artifacts.readings.filter(row => sameLiveIdentity(match.identity, row));
    const result = evaluateLiveEvidence(match.identity, [...relevant, ...readings], now);
    const changes = result.changes.filter(c => !c.initial && c.sourceFirstSeenAt >= match.window.from);
    const required = ["sourcePublishedAt", "receiptAt", "writeAt", "apiAt", "domAt"] as const;
    const evidence = changes.filter(isActiveLiveScore).map(change => {
      const missing: string[] = required.filter(stage => change[stage] === null);
      if (plan.mode === "public" && change.apiProvenance !== "supabase") missing.push("apiSupabaseProvenance");
      return missing;
    });
    const missing = evidence.sort((a, b) => a.length - b.length)[0] ?? ["activeChange"];
    const complete = missing.length === 0;
    const active = result.changes.some(change => isActiveLiveScore(change) && change.sourceFirstSeenAt >= match.window.from)
      || polls.some(poll => poll.active);
    const intervalsMs = Object.fromEntries(stages.map(stage => [stage, {
      active: pollIntervals(polls, stage, true),
      idle: pollIntervals(polls, stage, false),
    }]));
    const counts = Object.fromEntries(stages.map(stage => {
      const samples = polls.filter(poll => poll.stage === stage);
      const failed = samples.filter(poll => !["valid", "read"].includes(poll.outcome)).length;
      const accepted = result.totals[stage];
      return [stage, { polls: samples.length, requestsDuringPolls: samples.reduce((sum, sample) => sum + sample.requests, 0),
        failedPolls: failed, successfulPolls: samples.length - failed,
        successfulPollRate: samples.length ? (samples.length - failed) / samples.length : null,
        acceptedObservations: accepted, rejectedObservations: result.rejected.filter(reading => reading.stage === stage).length }];
    }));
    return { ...result, window: match.window, active, complete, missing, intervalsMs, counts, polls,
      observations: readings, browserApiRequests: session.browserPolls,
      browserApiIntervalsMs: distribution(session.browserPolls.slice(1).flatMap((poll, i) =>
        poll.active && session.browserPolls[i].active ? Date.parse(poll.at) - Date.parse(session.browserPolls[i].at) : [])) };
  });
  const monitor = summarizeMonitorRuns(monitorRuns, [...artifacts.imports, ...providerAttempts], now);
  const latestMonitor = monitorProbes.at(-1);
  const findings = [...monitor.findings, ...matches.flatMap(result => result.findings)];
  if (artifacts.unreadable) findings.push({ code: "live_artifact_unavailable", source: "local artifacts",
    note: `${artifacts.unreadable} supplied files could not be read as bounded JSON.` });
  if (latestMonitor && !latestMonitor.ok) findings.push({ code: latestMonitor.issue ?? "monitor_probe_failed",
    source: latestMonitor.path, note: "Latest public monitor response failed its operational check." });
  const sourceToScreenMs = distribution(matches.flatMap(match => match.changes.flatMap(change =>
    !change.initial && change.sourcePublishedAt && change.domAt && change.domAt >= change.sourcePublishedAt
      ? Date.parse(change.domAt) - Date.parse(change.sourcePublishedAt) : [])));
  const competitions = new Set(matches.filter(m => m.complete).map(m => m.identity.competition));
  const reasons = [
    ...(plan.mode === "replay" ? ["Controlled replay."] : []),
    ...(new Set(matches.map(m => m.identity.competition)).size < 3 ? ["Fewer than three planned competitions."] : []),
    ...(!matches.some(m => m.active) ? ["No confirmed activity in the observed windows."] : []),
    ...(competitions.size < 3 ? ["Fewer than three distinct competitions with a fully correlated sporting change."] : []),
  ];
  return { startedAt, finishedAt: iso(now), mode: plan.mode, stopReason, configuredIntervalsMs: plan.intervalMs, sourceToScreenMs,
    requests: { used, budget: plan.budget, browser: browserRequests }, matches, monitor, monitorProbes, findings,
    actions: summarizeRuns(artifacts.workflowRuns), ignoredArtifactRows: artifacts.ignored, unreadableArtifacts: artifacts.unreadable,
    realObservation: { state: reasons.length ? "pending" : "complete", reasons } };
}

function pollIntervals(polls: Poll[], stage: PollStage, active: boolean) {
  const selected = polls.filter(poll => poll.stage === stage);
  return distribution(selected.slice(1).flatMap((poll, index) =>
    poll.active === active && selected[index].active === active ? Date.parse(poll.at) - Date.parse(selected[index].at) : []));
}
