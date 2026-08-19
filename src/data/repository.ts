import { ENGINE_VERSION } from "@/src/engine/analyzer";
import type { AnalysisReport, DeckSnapshot } from "@/src/domain/types";

function supabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url, key } : null;
}

async function insertRows(table: string, rows: Record<string, unknown>[]) {
  const config = supabaseConfig();
  if (!config) return false;

  const response = await fetch(`${config.url}/rest/v1/${table}`, {
    method: "POST",
    headers: {
      apikey: config.key,
      Authorization: `Bearer ${config.key}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify(rows),
  });

  if (!response.ok) {
    throw new Error(`Supabase persistence failed (${response.status})`);
  }
  return true;
}

export async function persistDeck(deck: DeckSnapshot, analysis: AnalysisReport) {
  try {
    const now = new Date().toISOString();
    await insertRows("decks", [{
        id: deck.id,
        name: deck.name,
        format: deck.format,
        locale: deck.locale,
        current_revision: deck.revision,
        created_at: deck.createdAt,
        updated_at: now,
      }]);
    await insertRows("deck_revisions", [{
        id: crypto.randomUUID(),
        deck_id: deck.id,
        revision: deck.revision,
        source_text: deck.sourceText,
        snapshot_json: deck,
        analysis_json: analysis,
        engine_version: ENGINE_VERSION,
        created_at: now,
      }]);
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
    await insertRows("feedback", [{
      id: crypto.randomUUID(),
      response_id: input.responseId,
      rating: input.rating,
      correction: input.correction,
      consent_to_anonymized_use: input.consentToAnonymizedUse,
      created_at: new Date().toISOString(),
    }]);
    return true;
  } catch {
    return false;
  }
}
