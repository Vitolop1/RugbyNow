// Prompt: prompts/sitemap-dates.prompt.md

export type SitemapDateEvidence = {modifiedAt?: string | null; observedAt?: string | null};

export function sitemapDateFields(evidence: SitemapDateEvidence): {lastModified?: string} {
  const value = evidence.modifiedAt;
  if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)) return {};
  const timestamp = new Date(value);
  if (!Number.isFinite(timestamp.getTime())) return {};
  const normalized = timestamp.toISOString();
  const expected = value.includes(".")
    ? value.replace(/\.(\d{1,3})Z$/, (_, fraction: string) => `.${fraction.padEnd(3, "0")}Z`)
    : value.replace(/Z$/, ".000Z");
  return normalized === expected ? {lastModified: normalized} : {};
}
