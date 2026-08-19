import type {
  AnalysisReport,
  ContextManifest,
  DeckSnapshot,
  EvidenceRef,
  Locale,
} from "@/src/domain/types";

function classifyRoute(message: string): ContextManifest["route"] {
  const normalized = message.toLocaleLowerCase();
  if (/règle|rule|interaction|stack|pile|priority|priorité|trigger/.test(normalized)) return "rules";
  if (/légal|legal|oracle|carte|card|coûte|cost/.test(normalized)) return "card_lookup";
  if (/optim|coupe|cut|ajoute|add|remplace|replace/.test(normalized)) return "optimization";
  if (/deck|courbe|mana|analyse|analy/.test(normalized)) return "deck_analysis";
  return "strategy";
}

export function buildContextManifest(input: {
  message: string;
  locale: Locale;
  deck?: DeckSnapshot;
  analysis?: AnalysisReport;
  conversationSummary?: string;
  goal?: string;
}): ContextManifest {
  const now = new Date().toISOString();
  const evidence: EvidenceRef[] = [
    {
      id: "wotc-comprehensive-rules",
      level: "official_rules",
      title: "Magic: The Gathering Comprehensive Rules",
      url: "https://magic.wizards.com/en/rules",
      retrievedAt: now,
    },
  ];

  if (input.deck) {
    evidence.push({
      id: "scryfall-oracle-data",
      level: "oracle",
      title: "Scryfall card and Oracle data",
      url: "https://scryfall.com/docs/api",
      retrievedAt: now,
      version: input.analysis?.dataVersion,
    });
  }

  return {
    id: crypto.randomUUID(),
    version: "0.1.0",
    createdAt: now,
    locale: input.locale,
    route: classifyRoute(input.message),
    user: { experience: "intermediate", goal: input.goal },
    deck: input.deck
      ? { id: input.deck.id, revision: input.deck.revision, name: input.deck.name, format: input.deck.format }
      : undefined,
    analysis: input.analysis,
    rules: [],
    evidence,
    missingInformation: input.deck ? [] : ["No active deck snapshot was provided."],
    conversationSummary: input.conversationSummary,
  };
}
