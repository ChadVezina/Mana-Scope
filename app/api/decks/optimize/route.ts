import { optimizationSchema } from "@/src/api/schemas";
import { optimizeDeck } from "@/src/engine/optimizer";

export async function POST(request: Request) {
  const parsed = optimizationSchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: "Paramètres d’optimisation invalides" }, { status: 400 });
  const recommendations = optimizeDeck(parsed.data);
  return Response.json({ recommendations, generatedAt: new Date().toISOString() });
}
