import { z } from "zod";
import { analyzeDeck } from "@/src/engine/analyzer";

const schema = z.object({ deck: z.any() });

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: "Deck manquant" }, { status: 400 });
  return Response.json({ analysis: analyzeDeck(parsed.data.deck) });
}
