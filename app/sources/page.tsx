import type { Metadata } from "next";
import scoreSnapshot from "@/data/supabase-snapshot.json";
import newsSnapshot from "@/data/news-snapshot.json";
import SourceNotes from "@/app/components/editorial/SourceNotes";
import { getCoverageInventory } from "@/lib/coverage";
import { NEWS_SOURCES } from "@/lib/newsSources";
import { buildStaticMetadata } from "@/lib/seo";

export const metadata: Metadata = buildStaticMetadata({
  title: "Rugby data sources and coverage",
  description: "See the editions covered by RugbyNow, its dated results snapshot and the sources linked from its news reader.",
  path: "/sources",
});

export default function SourcesPage() {
  return <SourceNotes
    rows={getCoverageInventory()}
    scoresGenerated={scoreSnapshot.generatedAt}
    newsGenerated={newsSnapshot.generatedAt}
    matches={scoreSnapshot.matches.length}
    competitions={scoreSnapshot.competitions.length}
    newsSources={NEWS_SOURCES.map(({ id, name, url, language }) => ({ id, name, url, language }))}
  />;
}
