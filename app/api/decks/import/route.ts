import { deckImportSchema } from "@/src/api/schemas";
import { resolveDeckCards } from "@/src/data/scryfall";
import { analyzeDeck } from "@/src/engine/analyzer";
import { parseDecklist } from "@/src/engine/deck-parser";
import { persistDeck } from "@/src/data/repository";

export async function POST(request: Request) {
  try {
    const parsed = deckImportSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ error: "Decklist invalide", details: parsed.error.flatten() }, { status: 400 });
    }
    const snapshot = parseDecklist(parsed.data);
    if (snapshot.cards.length === 0) {
      return Response.json({ error: "Aucune ligne de carte reconnue. Utilisez par exemple « 4 Island »." }, { status: 400 });
    }
    const resolvedDeck = await resolveDeckCards(snapshot);
    const analysis = analyzeDeck(resolvedDeck);
    const persisted = await persistDeck(resolvedDeck, analysis);
    return Response.json({ deck: resolvedDeck, analysis, source: "seed+scryfall", persisted }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Échec de l’import" }, { status: 500 });
  }
}
