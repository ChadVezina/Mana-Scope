import { z } from "zod";
import { applyRecommendations } from "@/src/engine/optimizer";

const schema = z.object({ deck: z.any(), recommendations: z.array(z.any()).max(50) });

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: "Révision invalide" }, { status: 400 });
  return Response.json({ deck: applyRecommendations(parsed.data) }, { status: 201 });
}
