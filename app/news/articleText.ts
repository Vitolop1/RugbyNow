// Prompt: prompts/news-editorial.prompt.md

export function headlineText(title: string) {
  return title.replace(/&#(?:([0-9]+)|[xX]([0-9a-fA-F]+));/g, (reference, decimal, hex) => {
    const codePoint = Number.parseInt(decimal ?? hex, decimal ? 10 : 16);
    const isScalar = codePoint > 0 && codePoint <= 0x10ffff && (codePoint < 0xd800 || codePoint > 0xdfff);
    return isScalar ? String.fromCodePoint(codePoint) : reference;
  });
}

export function relativeAge(format: Intl.RelativeTimeFormat, publishedAt: string, viewedAt: string, justNow: string) {
  const minutes = Math.floor((Date.parse(viewedAt) - Date.parse(publishedAt)) / 60_000);
  if (!Number.isFinite(minutes) || minutes < 0) return null;
  if (minutes === 0) return justNow;
  if (minutes < 60) return format.format(-minutes, "minute");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return format.format(-hours, "hour");
  return format.format(-Math.floor(hours / 24), "day");
}
