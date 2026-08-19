import OpenAI from "openai";
import { chatTurnSchema } from "@/src/api/schemas";
import { buildContextManifest } from "@/src/context/build-manifest";
import { CONTEXT_PACK, serializeManifest } from "@/src/context/context-pack";
import type { AnalysisReport, DeckSnapshot } from "@/src/domain/types";

function localAnswer(
  locale: "fr" | "en",
  route: string,
  analysis?: AnalysisReport,
) {
  if (locale === "en") {
    if (analysis)
      return `I checked the active deck with the deterministic engine. It contains ${analysis.totalCards} cards, ${analysis.landCount} lands, and an average nonland mana value of ${analysis.averageManaValue}. ${analysis.issues[0]?.detail ?? "No major structural issue was detected."}`;
    return route === "rules"
      ? "I need the exact cards and current game state to cite the relevant Comprehensive Rules without guessing."
      : "Add or import a deck so I can ground the recommendation in exact cards and reproducible calculations.";
  }
  if (analysis)
    return `J’ai vérifié le deck actif avec le moteur déterministe. Il contient ${analysis.totalCards} cartes, ${analysis.landCount} terrains et une valeur de mana moyenne hors terrains de ${analysis.averageManaValue}. ${analysis.issues[0]?.detail ?? "Aucun problème structurel majeur n’a été détecté."}`;
  return route === "rules"
    ? "J’ai besoin des cartes exactes et de l’état de la partie pour citer les Comprehensive Rules pertinentes sans deviner."
    : "Importez un deck pour que je puisse ancrer la recommandation dans des cartes exactes et des calculs reproductibles.";
}

function sse(data: unknown) {
  return `data: ${JSON.stringify(data)}\n\n`;
}

export async function POST(request: Request) {
  const parsed = chatTurnSchema.safeParse(await request.json());
  if (!parsed.success)
    return Response.json({ error: "Message invalide" }, { status: 400 });

  const deck = parsed.data.deck as DeckSnapshot | undefined;
  const analysis = parsed.data.analysis as AnalysisReport | undefined;
  const manifest = buildContextManifest({
    message: parsed.data.message,
    locale: parsed.data.locale,
    deck,
    analysis,
    conversationSummary: parsed.data.conversationSummary,
  });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (payload: unknown) =>
        controller.enqueue(encoder.encode(sse(payload)));
      const selectedModel = parsed.data.deep
        ? (process.env.OPENAI_MODEL_DEEP ?? "gpt-5.6-sol")
        : (process.env.OPENAI_MODEL_DEFAULT ?? "gpt-5.6-terra");
      emit({
        type: "context",
        manifestId: manifest.id,
        route: manifest.route,
        model: process.env.OPENAI_API_KEY ? selectedModel : "local-fallback",
      });

      if (!process.env.OPENAI_API_KEY) {
        emit({
          type: "delta",
          text: localAnswer(parsed.data.locale, manifest.route, analysis),
        });
        emit({ type: "sources", sources: manifest.evidence });
        emit({
          type: "done",
          responseId: crypto.randomUUID(),
          confidence: analysis?.confidence ?? 0.72,
        });
        controller.close();
        return;
      }

      try {
        const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
        const responseStream = await client.responses.create({
          model: selectedModel,
          instructions: CONTEXT_PACK,
          input: `USER REQUEST\n${parsed.data.message}\n\nCONTEXT MANIFEST\n${serializeManifest(manifest)}`,
          reasoning: { effort: parsed.data.deep ? "high" : "medium" },
          text: { verbosity: "medium" },
          safety_identifier: `guest_${manifest.id.slice(0, 12)}`,
          store: false,
          stream: true,
        });

        for await (const event of responseStream) {
          if (event.type === "response.output_text.delta")
            emit({ type: "delta", text: event.delta });
          if (event.type === "response.completed") {
            emit({ type: "sources", sources: manifest.evidence });
            emit({
              type: "done",
              responseId: event.response.id,
              confidence: analysis?.confidence ?? 0.78,
            });
          }
          if (event.type === "error")
            emit({ type: "error", message: event.message });
        }
      } catch (error) {
        emit({
          type: "error",
          message:
            error instanceof Error ? error.message : "OpenAI request failed",
        });
        emit({
          type: "delta",
          text: localAnswer(parsed.data.locale, manifest.route, analysis),
        });
        emit({
          type: "done",
          responseId: crypto.randomUUID(),
          confidence: analysis?.confidence ?? 0.55,
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
