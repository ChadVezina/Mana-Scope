import { z } from "zod";

const querySchema = z.string().trim().min(2).max(180);

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = querySchema.safeParse(url.searchParams.get("q"));
  if (!parsed.success)
    return Response.json({ error: "Recherche trop courte" }, { status: 400 });

  const endpoint = new URL("https://api.scryfall.com/cards/search");
  endpoint.searchParams.set("q", parsed.data);
  endpoint.searchParams.set("order", "edhrec");
  endpoint.searchParams.set("unique", "cards");

  try {
    const response = await fetch(endpoint, {
      headers: {
        Accept: "application/json",
        "User-Agent":
          process.env.SCRYFALL_USER_AGENT ??
          "ManaScope/0.2 (https://bo-dusky.vercel.app)",
      },
      next: { revalidate: 3600 },
    });
    if (!response.ok) {
      const message =
        response.status === 404
          ? "Aucune carte trouvée"
          : "Scryfall est momentanément indisponible";
      return Response.json(
        { error: message },
        { status: response.status === 404 ? 404 : 502 },
      );
    }

    const payload = (await response.json()) as {
      data?: Array<Record<string, unknown>>;
      total_cards?: number;
    };
    const cards = (payload.data ?? []).slice(0, 18).map((card) => {
      const faces = Array.isArray(card.card_faces)
        ? (card.card_faces as Array<Record<string, unknown>>)
        : [];
      const imageUris = (card.image_uris ??
        faces[0]?.image_uris ??
        {}) as Record<string, string>;
      const prices = (card.prices ?? {}) as Record<string, string | null>;
      return {
        id: String(card.id),
        oracleId: String(card.oracle_id ?? card.id),
        name: String(card.name),
        manaCost: String(card.mana_cost ?? faces[0]?.mana_cost ?? ""),
        typeLine: String(
          card.type_line ??
            faces
              .map((face) => face.type_line)
              .filter(Boolean)
              .join(" // "),
        ),
        oracleText: String(
          card.oracle_text ??
            faces
              .map((face) => face.oracle_text)
              .filter(Boolean)
              .join(" // "),
        ),
        image: imageUris.normal ?? imageUris.large ?? null,
        priceUsd: prices.usd ?? prices.usd_foil ?? null,
        legalities: card.legalities ?? {},
        setName: String(card.set_name ?? ""),
        scryfallUri: String(card.scryfall_uri ?? "https://scryfall.com"),
      };
    });
    return Response.json({
      cards,
      total: payload.total_cards ?? cards.length,
      source: "Scryfall Oracle",
    });
  } catch {
    return Response.json(
      { error: "Impossible de joindre Scryfall" },
      { status: 502 },
    );
  }
}
