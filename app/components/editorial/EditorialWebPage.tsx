// Prompt: prompts/insights-editorial.prompt.md

import { getSiteUrl } from "@/lib/site";

export function EditorialWebPage({ path, title, description }: { path: string; title: string; description: string }) {
  const site = getSiteUrl();
  const url = site + path;
  const organization = { "@type": "Organization", name: "RugbyNow", url: site };
  const data = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": url,
    url,
    name: title,
    description,
    author: organization,
    publisher: organization,
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
