import type { Metadata } from "next";
import TrustPage from "@/app/components/editorial/TrustPage";
import { buildStaticMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildStaticMetadata({
    title: "Week 1 archive",
    description: "The retired Week 1 editorial template. Find dated results and references in the weekly archive.",
    path: "/weekly/week-1",
  }),
  robots: { index: false, follow: true },
};

export default function WeeklyTemplateArchivePage() {
  return <TrustPage page="archive" />;
}
