import type { Metadata } from "next";
import catalog from "@/scripts/autopilot/competition-catalog.json";
import {verifiedSevensStops} from "@/lib/sevensCalendar";
import LeaguesClient from "@/app/leagues/LeaguesClient";
import { buildStaticMetadata } from "@/lib/seo";

export const metadata: Metadata = buildStaticMetadata({
  title: "Rugby Leagues, Competitions and Standings",
  description:
    "Browse rugby leagues, competitions, standings, fixtures and results across international and club tournaments on RugbyNow.",
  path: "/leagues",
  keywords: [
    "rugby leagues",
    "rugby competitions",
    "rugby standings",
    "six nations standings",
    "super rugby results",
    "rugby fixtures",
  ],
});

export const dynamic = "force-dynamic";

export default function LeaguesPage() {
  return <LeaguesClient sevensStops={verifiedSevensStops(catalog)} calendarDay={new Date().toISOString().slice(0,10)} />;
}
