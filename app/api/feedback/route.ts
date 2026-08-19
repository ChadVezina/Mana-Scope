import { feedbackSchema } from "@/src/api/schemas";
import { persistFeedback } from "@/src/data/repository";

export async function POST(request: Request) {
  const parsed = feedbackSchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: "Retour invalide" }, { status: 400 });

  const stored = await persistFeedback(parsed.data);
  return Response.json({
    id: crypto.randomUUID(),
    accepted: true,
    stored,
    note: stored ? "Retour enregistré." : "Retour accepté; la base locale n’est pas initialisée.",
  }, { status: 202 });
}
