/** Turn Shopify product HTML into a plain-text description for metadata and JSON-LD. */

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

export function decodeHtmlEntities(value: string): string {
  let current = value;
  for (let i = 0; i < 4; i++) {
    const next = current.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
      if (entity[0] === "#") {
        const code =
          entity[1] === "x" || entity[1] === "X"
            ? Number.parseInt(entity.slice(2), 16)
            : Number.parseInt(entity.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : match;
      }
      return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
    });
    if (next === current) return current;
    current = next;
  }
  return current;
}

export function htmlToPlainText(html: string): string {
  const withBreaks = html
    .replace(/<\s*br\s*\/?\s*>/gi, " ")
    .replace(/<\/(p|div|h[1-6]|li|tr|section|article)>/gi, " ")
    .replace(/<[^>]*>/g, " ");
  return decodeHtmlEntities(withBreaks).replace(/\s+/g, " ").trim();
}

/** Clip at a complete sentence when possible, otherwise at a complete word. */
export function clipAtWordOrSentence(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;

  const window = clean.slice(0, max);
  const sentenceMatch = window.match(/^[\s\S]*[.!?](?=\s|$)/);
  if (sentenceMatch && sentenceMatch[0].trim().length >= Math.min(40, max)) {
    return sentenceMatch[0].trim();
  }

  const lastSpace = window.lastIndexOf(" ");
  const clipped = (lastSpace > 0 ? window.slice(0, lastSpace) : window).replace(/[,;:\s—-]+$/, "");
  return clipped.trim();
}

export function productPlainDescription(
  html: string | undefined,
  fallback: string,
  max: number,
): string {
  const plain = html ? htmlToPlainText(html) : "";
  return clipAtWordOrSentence(plain || fallback, max);
}
