// Prompt: prompts/official-watch-directory.prompt.md

export type OfficialWatchEntry = {
  id: string;
  name: string;
  kind: "platform" | "official-directory";
  href: string;
  countries: string[];
  sourceUrl: string;
  checkedAt: string;
  matchAvailability: "unverified";
};

// Editorial review of the publisher's own page, not an event or link-health
// verification. Country codes organize the directory without granting rights.
const checkedAt = "2026-12-01T05:16:53.000Z";
const catalogue: readonly OfficialWatchEntry[] = [
  { id: "disney-plus-ar", name: "Disney+", kind: "platform", countries: ["AR"],
    href: "https://www.disneyplus.com/es-ar", sourceUrl: "https://www.disneyplus.com/es-ar", checkedAt, matchAvailability: "unverified" },
  { id: "canal-plus-fr", name: "CANAL+", kind: "platform", countries: ["FR"],
    href: "https://www.canalplus.com/sport/rugby", sourceUrl: "https://www.canalplus.com/sport/rugby", checkedAt, matchAvailability: "unverified" },
  { id: "tnt-sports-gb", name: "TNT Sports", kind: "official-directory", countries: ["GB"],
    href: "https://www.tntsports.co.uk/rugby/", sourceUrl: "https://www.tntsports.co.uk/rugby/", checkedAt, matchAvailability: "unverified" },
  { id: "peacock-us", name: "Peacock", kind: "platform", countries: ["US"],
    href: "https://www.peacocktv.com/sports/rugby", sourceUrl: "https://www.peacocktv.com/sports/rugby", checkedAt, matchAvailability: "unverified" },
  { id: "now-it", name: "NOW", kind: "platform", countries: ["IT"],
    href: "https://www.nowtv.it/sport", sourceUrl: "https://www.nowtv.it/sport", checkedAt, matchAvailability: "unverified" },
  { id: "rugbypass-tv", name: "RugbyPass TV", kind: "platform", countries: [],
    href: "https://rugbypass.tv/", sourceUrl: "https://info.rugbypass.tv/faqs/", checkedAt, matchAvailability: "unverified" },
  { id: "rugby-europe-tv", name: "Rugby Europe TV", kind: "official-directory", countries: [],
    href: "https://www.rugbyeurope.eu/rugby-europe-tv", sourceUrl: "https://www.rugbyeurope.eu/rugby-europe-tv", checkedAt, matchAvailability: "unverified" },
  { id: "six-nations-watch", name: "Six Nations · Where to Watch", kind: "official-directory", countries: [],
    href: "https://www.sixnationsrugby.com/en/where-to-watch/m6n", sourceUrl: "https://www.sixnationsrugby.com/en/where-to-watch/m6n", checkedAt, matchAvailability: "unverified" },
];

export function getOfficialWatchDirectory(country?: string | null): OfficialWatchEntry[] {
  const audience = country?.trim().toUpperCase();
  return catalogue.filter(entry => entry.countries.length === 0 || entry.countries.includes(audience || ""))
    .map(entry => ({ ...entry, countries: [...entry.countries] }));
}
