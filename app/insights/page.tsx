// Prompt: prompts/insights-editorial.prompt.md

import type { Metadata } from "next";
import snapshot from "@/data/supabase-snapshot.json";
import { buildInsights } from "@/lib/insightsResults";
import { buildStaticMetadata } from "@/lib/seo";
import { EditorialWebPage } from "@/app/components/editorial/EditorialWebPage";
import InsightsClient from "./InsightsClient";
import { insightsCopy } from "./copy";

const title = "RugbyNow Insights";
const description = insightsCopy.en.introduction;
export const metadata: Metadata = buildStaticMetadata({ title, description, path: "/insights" });

export default function InsightsPage() {
  return <>
    <EditorialWebPage path="/insights" title={title} description={description} />
    <InsightsClient data={buildInsights(snapshot)} />
  </>;
}
