// Prompt: prompts/news-sources.prompt.md

export type NewsSource = { id: string; name: string; url: string; feed: string; language: string; hosts: string[] };
export type NewsDirectory = { id: string; name: string; url: string; language: string; market: string; kind: "feed" | "directory" };

export const NEWS_SOURCES: NewsSource[] = [
  { id: "uar", name: "Unión Argentina de Rugby", url: "https://uar.com.ar/", feed: "https://uar.com.ar/feed/", language: "es", hosts: ["uar.com.ar"] },
  { id: "espn", name: "ESPN Scrum", url: "https://www.espn.com.ar/rugby/", feed: "https://www.espn.com/espn/rss/rugby/news", language: "en", hosts: ["espn.com", "espn.com.ar", "espn.co.uk", "espn.in", "espn.com.au"] },
  { id: "bbc", name: "BBC Rugby Union", url: "https://www.bbc.com/sport/rugby-union", feed: "https://feeds.bbci.co.uk/sport/rugby-union/rss.xml", language: "en", hosts: ["bbc.com", "bbc.co.uk"] },
  { id: "rugbyrama", name: "Rugbyrama", url: "https://www.rugbyrama.fr/", feed: "https://www.rugbyrama.fr/rss.xml", language: "fr", hosts: ["rugbyrama.fr"] },
  { id: "sa-rugby-mag", name: "SA Rugby Magazine", url: "https://www.sarugbymag.co.za/", feed: "https://www.sarugbymag.co.za/feed/", language: "en", hosts: ["sarugbymag.co.za"] },
  { id: "fir", name: "Federazione Italiana Rugby", url: "https://www.federugby.it/", feed: "https://www.federugby.it/feed/", language: "it", hosts: ["federugby.it"] },
];

const sourceMarkets: Record<string, string> = { uar: "AR", espn: "global", bbc: "ENG", rugbyrama: "FR", "sa-rugby-mag": "ZA", fir: "IT" };
export const NEWS_DIRECTORIES: NewsDirectory[] = [
  ...NEWS_SOURCES.map(source => ({ id: source.id, name: source.name, url: source.url, language: source.language, market: sourceMarkets[source.id], kind: "feed" as const })),
  { id: "irfu", name: "Irish Rugby", url: "https://www.irishrugby.ie/", language: "en", market: "IE", kind: "directory" },
  { id: "rugby-au", name: "Rugby Australia", url: "https://www.rugby.com.au/news", language: "en", market: "AU", kind: "directory" },
  { id: "all-blacks", name: "All Blacks", url: "https://www.allblacks.com/", language: "en", market: "NZ", kind: "directory" },
  { id: "world-rugby", name: "World Rugby", url: "https://www.world.rugby/news", language: "en", market: "global", kind: "directory" },
];
export const NEWS_MARKETS = [...new Set(NEWS_DIRECTORIES.map(source => source.market))];
