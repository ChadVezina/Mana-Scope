import type { AnalysisReport, DeckSnapshot, Recommendation } from "@/src/domain/types";

export function optimizeDeck(input: {
  deck: DeckSnapshot;
  analysis: AnalysisReport;
  budgetUsd?: number;
  lockedCards?: string[];
}): Recommendation[] {
  const locked = new Set((input.lockedCards ?? []).map((name) => name.toLocaleLowerCase()));
  return input.analysis.recommendations
    .filter((recommendation) => !recommendation.remove || !locked.has(recommendation.remove.toLocaleLowerCase()))
    .filter((recommendation) => input.budgetUsd === undefined || (recommendation.estimatedPriceUsd ?? 0) <= input.budgetUsd)
    .map((recommendation) => ({
      ...recommendation,
      tradeoffs: [...recommendation.tradeoffs, "La coupe exacte doit être confirmée selon votre plan de jeu et vos cartes intouchables."],
    }));
}

export function applyRecommendations(input: {
  deck: DeckSnapshot;
  recommendations: Recommendation[];
}): DeckSnapshot {
  const cards = input.deck.cards.map((entry) => ({ ...entry }));
  for (const recommendation of input.recommendations) {
    if (recommendation.remove) {
      const index = cards.findIndex((entry) => entry.rawName.toLocaleLowerCase() === recommendation.remove!.toLocaleLowerCase());
      if (index >= 0) {
        cards[index].quantity -= 1;
        if (cards[index].quantity <= 0) cards.splice(index, 1);
      }
    }
    if (recommendation.add) {
      const existing = cards.find((entry) => entry.rawName.toLocaleLowerCase() === recommendation.add!.toLocaleLowerCase());
      if (existing) existing.quantity += 1;
      else cards.push({ quantity: 1, rawName: recommendation.add, section: "mainboard" });
    }
  }
  return {
    ...input.deck,
    id: crypto.randomUUID(),
    revision: input.deck.revision + 1,
    cards,
    createdAt: new Date().toISOString(),
    sourceText: cards.map((entry) => `${entry.quantity} ${entry.rawName}`).join("\n"),
  };
}
