// Prompt: prompts/insights-editorial.prompt.md

import type { Metadata } from "next";
import { buildStaticMetadata } from "@/lib/seo";
import { EditorialWebPage } from "@/app/components/editorial/EditorialWebPage";
import TrustPage from "@/app/components/editorial/TrustPage";

const title = "Editorial policy";
const description = "How RugbyNow attributes sources, calculates original analysis, handles corrections and links to official broadcasts.";
export const metadata: Metadata = buildStaticMetadata({ title, description, path: "/editorial" });

export default function EditorialPage() {
  return <>
    <EditorialWebPage path="/editorial" title={title} description={description} />
    <TrustPage page="editorial" />
  </>;
}
