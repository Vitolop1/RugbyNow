import fs from "node:fs/promises";
import path from "node:path";
import { parseLnrBroadcastRound } from "../lib/lnrBroadcasts";
import { replaceLnrBroadcastRound } from "../lib/lnrBroadcastIntegrity";
import type { ConfirmedMatchBroadcast } from "../lib/matchBroadcasts";

async function main() {
  const args = process.argv.slice(2);
  const file = args.find(arg => arg.startsWith("--file="))?.slice(7);
  const source = args.find(arg => arg.startsWith("--source="))?.slice(9) ?? "https://prod2.lnr.fr/calendrier-et-resultats";
  const url = new URL(source);
  const competitionSlug=url.hostname==="top14.lnr.fr"?"fr-top14":"fr-pro-d2";
  if (!["https://prod2.lnr.fr","https://top14.lnr.fr"].includes(url.origin) || !/^\/calendrier-et-resultats(?:\/\d{4}-\d{4}\/j\d+)?\/?$/.test(url.pathname)) {
    throw new Error("Only official LNR Pro D2 calendar sources are accepted");
  }
  const response = file ? null : await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (response && !response.ok) throw new Error(`LNR returned HTTP ${response.status}`);
  const html = file ? await fs.readFile(file, "utf8") : await response!.text();
  const now = new Date().toISOString();
  const round = parseLnrBroadcastRound(html, now,competitionSlug);
  const target = path.join(process.cwd(), "data", "match-broadcasts.json");
  const previous = JSON.parse(await fs.readFile(target, "utf8")) as { listings: ConfirmedMatchBroadcast[] };
  const combined = replaceLnrBroadcastRound(previous.listings, round);
  await fs.writeFile(`${target}.tmp`, JSON.stringify({ updatedAt: now, listings: combined }, null, 2) + "\n", "utf8");
  await fs.rename(`${target}.tmp`, target);
  console.log(`Confirmed broadcasts: ${round.listings.length} refreshed, ${combined.length} stored (France, ${competitionSlug}).`);
}

main().catch(error => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; });
