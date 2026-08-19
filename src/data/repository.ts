import { getDb } from "@/db";
import { deckRevisions, decks, feedback } from "@/db/schema";
import { ENGINE_VERSION } from "@/src/engine/analyzer";
import type { AnalysisReport, DeckSnapshot } from "@/src/domain/types";

export async function persistDeck(deck: DeckSnapshot, analysis: AnalysisReport) {
  try {
    const db = getDb();
    const now = new Date().toISOString();
    await db.batch([
      db.insert(decks).values({
        id: deck.id,
        name: deck.name,
        format: deck.format,
        locale: deck.locale,
        currentRevision: deck.revision,
        createdAt: deck.createdAt,
        updatedAt: now,
      }).onConflictDoUpdate({ target: decks.id, set: { currentRevision: deck.revision, name: deck.name, updatedAt: now } }),
      db.insert(deckRevisions).values({
        id: crypto.randomUUID(),
        deckId: deck.id,
        revision: deck.revision,
        sourceText: deck.sourceText,
        snapshotJson: JSON.stringify(deck),
        analysisJson: JSON.stringify(analysis),
        engineVersion: ENGINE_VERSION,
        createdAt: now,
      }).onConflictDoNothing(),
    ]);
    return true;
  } catch {
    return false;
  }
}

export async function persistFeedback(input: {
  responseId?: string;
  rating: -1 | 1;
  correction?: string;
  consentToAnonymizedUse: boolean;
}) {
  try {
    await getDb().insert(feedback).values({
      id: crypto.randomUUID(),
      responseId: input.responseId,
      rating: input.rating,
      correction: input.correction,
      consentToAnonymizedUse: input.consentToAnonymizedUse,
      createdAt: new Date().toISOString(),
    });
    return true;
  } catch {
    return false;
  }
}
