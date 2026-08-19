import { CARD_CATALOG_BY_NAME } from "@/src/data/card-catalog";
import type { CardRef, DeckSnapshot, MtgFormat } from "@/src/domain/types";

interface ScryfallCard {
  oracle_id?: string;
  name: string;
  mana_cost?: string;
  cmc?: number;
  colors?: string[];
  color_identity?: string[];
  type_line?: string;
  oracle_text?: string;
  legalities?: Record<string, string>;
  prices?: { usd?: string | null; eur?: string | null };
  scryfall_uri?: string;
}

function toCardRef(card: ScryfallCard): CardRef {
  return {
    oracleId: card.oracle_id ?? `scryfall-${card.name.toLocaleLowerCase().replace(/\W+/g, "-")}`,
    name: card.name,
    manaCost: card.mana_cost,
    manaValue: card.cmc ?? 0,
    colors: card.colors ?? [],
    colorIdentity: card.color_identity ?? [],
    typeLine: card.type_line ?? "",
    oracleText: card.oracle_text ?? "",
    legalities: {
      commander: (card.legalities?.commander ?? "not_legal") as CardRef["legalities"][MtgFormat],
      standard: (card.legalities?.standard ?? "not_legal") as CardRef["legalities"][MtgFormat],
    },
    prices: {
      usd: card.prices?.usd ?? undefined,
      eur: card.prices?.eur ?? undefined,
    },
    scryfallUri: card.scryfall_uri,
  };
}

export async function resolveDeckCards(snapshot: DeckSnapshot): Promise<DeckSnapshot> {
  const unresolved = snapshot.cards.filter(
    (entry) => !CARD_CATALOG_BY_NAME.has(entry.rawName.toLocaleLowerCase()),
  );
  const remoteCards = new Map<string, CardRef>();

  if (unresolved.length > 0 && unresolved.length <= 75) {
    try {
      const response = await fetch("https://api.scryfall.com/cards/collection", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json;q=0.9,*/*;q=0.8",
          "User-Agent": "ManaScope/0.1 (independent MTG strategy copilot)",
        },
        body: JSON.stringify({ identifiers: unresolved.map((entry) => ({ name: entry.rawName })) }),
      });
      if (response.ok) {
        const payload = (await response.json()) as { data?: ScryfallCard[] };
        for (const card of payload.data ?? []) remoteCards.set(card.name.toLocaleLowerCase(), toCardRef(card));
      }
    } catch {
      // The bundled seed catalog keeps local development and offline analysis usable.
    }
  }

  return {
    ...snapshot,
    cards: snapshot.cards.map((entry) => ({
      ...entry,
      card:
        CARD_CATALOG_BY_NAME.get(entry.rawName.toLocaleLowerCase()) ??
        remoteCards.get(entry.rawName.toLocaleLowerCase()),
    })),
  };
}
