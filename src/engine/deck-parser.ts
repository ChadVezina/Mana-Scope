import type { DeckCard, DeckSnapshot, Locale, MtgFormat } from "@/src/domain/types";

const SECTION_PATTERN = /^(commander|commandant|sideboard|reserve|mainboard|deck|decklist|liste)\s*:? *$/i;
const LINE_PATTERN = /^\s*(\d+)\s*[xX]?\s+(.+?)\s*$/;
const TRAILING_SET_PATTERN = /\s+(?:\([A-Z0-9]{2,6}\)|\[[A-Z0-9]{2,6}\])(?:\s+[A-Z0-9-]+)?\s*$/i;

export function normalizeCardName(value: string) {
  return value
    .replace(/\s+\*F\*\s*$/i, "")
    .replace(TRAILING_SET_PATTERN, "")
    .replace(/\s+#.+$/, "")
    .trim()
    .replace(/\s+/g, " ");
}

export function parseDecklist(input: {
  text: string;
  name?: string;
  format: MtgFormat;
  locale?: Locale;
}): DeckSnapshot {
  let section: DeckCard["section"] = "mainboard";
  const cards: DeckCard[] = [];

  for (const rawLine of input.text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("//") || line.startsWith("#")) continue;

    if (SECTION_PATTERN.test(line)) {
      const normalized = line.toLocaleLowerCase();
      section = /commander|commandant/.test(normalized)
        ? "commander"
        : /sideboard|reserve/.test(normalized)
          ? "sideboard"
          : "mainboard";
      continue;
    }

    const match = line.match(LINE_PATTERN);
    if (!match) continue;

    const quantity = Number.parseInt(match[1], 10);
    const rawName = normalizeCardName(match[2]);
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > 250 || !rawName) continue;
    cards.push({ quantity, rawName, section });
  }

  return {
    id: crypto.randomUUID(),
    revision: 1,
    name: input.name?.trim() || "Deck sans titre",
    format: input.format,
    locale: input.locale ?? "fr",
    cards,
    createdAt: new Date().toISOString(),
    sourceText: input.text,
  };
}
