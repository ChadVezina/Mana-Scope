import type {
  AnalysisReport,
  CardRef,
  DeckIssue,
  DeckRole,
  DeckSnapshot,
  EvidenceRef,
  Recommendation,
} from "@/src/domain/types";

export const ENGINE_VERSION = "0.1.0";

const ALL_ROLES: DeckRole[] = [
  "lands",
  "ramp",
  "draw",
  "interaction",
  "protection",
  "tutor",
  "threat",
  "win_condition",
  "other",
];

function has(text: string, pattern: RegExp) {
  return pattern.test(text.toLocaleLowerCase());
}

export function classifyCardRoles(card: CardRef): DeckRole[] {
  const text = `${card.typeLine}\n${card.oracleText}`;
  if (has(card.typeLine, /land/)) return ["lands"];

  const roles = new Set<DeckRole>();
  if (has(text, /add (one|two|three|\{[wubrgc]\}) mana|add (?:\{[wubrgc]\}){1,5}|search your library for .*land|treasure token/)) roles.add("ramp");
  if (has(text, /draw (a|one|two|three|that many) card|whenever .* draws? a card/)) roles.add("draw");
  if (has(text, /destroy target|exile target|counter target|return target .* to .* hand|deals? \d+ damage|target opponent.*discards?/)) roles.add("interaction");
  if (has(text, /hexproof|indestructible|protection from|phase out|can't be countered/)) roles.add("protection");
  if (has(text, /search your library for (a|any) card/)) roles.add("tutor");
  if (has(card.typeLine, /creature|planeswalker|battle/)) roles.add("threat");
  if (has(text, /you win the game|each opponent loses|infinite|extra turn/)) roles.add("win_condition");
  if (roles.size === 0) roles.add("other");
  return [...roles];
}

function combination(n: number, k: number) {
  if (k < 0 || k > n) return 0;
  const effectiveK = Math.min(k, n - k);
  let result = 1;
  for (let i = 1; i <= effectiveK; i += 1) result = (result * (n - effectiveK + i)) / i;
  return result;
}

export function hypergeometricAtLeast(input: {
  population: number;
  successes: number;
  draws: number;
  atLeast: number;
}) {
  const { population, successes, draws, atLeast } = input;
  const denominator = combination(population, draws);
  if (!denominator) return 0;
  let probability = 0;
  const max = Math.min(successes, draws);
  for (let hits = atLeast; hits <= max; hits += 1) {
    probability += (combination(successes, hits) * combination(population - successes, draws - hits)) / denominator;
  }
  return Math.min(1, Math.max(0, probability));
}

function evidenceNow(): EvidenceRef {
  return {
    id: "scryfall-oracle-data",
    level: "oracle",
    title: "Scryfall Oracle and legality data",
    url: "https://scryfall.com/docs/api",
    retrievedAt: new Date().toISOString(),
  };
}

function buildIssues(input: {
  format: DeckSnapshot["format"];
  totalCards: number;
  landCount: number;
  roles: Record<DeckRole, number>;
  unresolved: string[];
}): DeckIssue[] {
  const issues: DeckIssue[] = [];
  if (input.unresolved.length) {
    issues.push({
      id: "unresolved-cards",
      severity: "high",
      title: "Cartes non résolues",
      detail: `${input.unresolved.length} nom(s) n’ont pas pu être associés aux données Oracle.`,
      evidence: input.unresolved,
    });
  }
  const targetLands = input.format === "commander" ? 35 : 24;
  if (input.landCount < targetLands - 2) {
    issues.push({
      id: "low-land-count",
      severity: "high",
      title: "Base de mana fragile",
      detail: `${input.landCount} terrains détectés, contre une référence initiale de ${targetLands}.`,
      evidence: ["Calcul déterministe de la liste"],
    });
  }
  const scale = input.format === "commander" ? 1 : 0.6;
  const thresholds: Array<[DeckRole, number, string]> = [
    ["ramp", Math.round(9 * scale), "Accélération insuffisante"],
    ["draw", Math.round(10 * scale), "Pioche insuffisante"],
    ["interaction", Math.round(9 * scale), "Peu d’interactions"],
    ["protection", Math.round(4 * scale), "Protection limitée"],
  ];
  for (const [role, threshold, title] of thresholds) {
    if (input.roles[role] < threshold) {
      issues.push({
        id: `low-${role}`,
        severity: role === "interaction" || role === "draw" ? "high" : "medium",
        title,
        detail: `${input.roles[role]} carte(s) classée(s) dans ce rôle; cible de départ : ${threshold}.`,
        evidence: ["Classification reproductible du texte Oracle"],
      });
    }
  }
  return issues;
}

function buildRecommendations(format: DeckSnapshot["format"], issues: DeckIssue[]): Recommendation[] {
  const evidence = [evidenceNow()];
  const recommendations: Recommendation[] = [];
  if (issues.some((issue) => issue.id === "low-protection") && format === "commander") {
    recommendations.push({
      id: "add-heroic-intervention",
      add: "Heroic Intervention",
      reason: "Ajoute une protection efficace contre les destructions de masse sans ralentir le plan principal.",
      expectedEffects: [{ metric: "protection", delta: 1 }],
      tradeoffs: ["N’aide pas contre l’exil de masse ni les effets de sacrifice."],
      confidence: 0.86,
      evidence,
    });
  }
  if (issues.some((issue) => issue.id === "low-ramp") && format === "commander") {
    recommendations.push({
      id: "add-arcane-signet",
      add: "Arcane Signet",
      reason: "Accélération colorée peu coûteuse adaptée à une identité couleur multicolore.",
      expectedEffects: [{ metric: "ramp", delta: 1 }],
      tradeoffs: ["Vulnérable aux destructions d’artefacts."],
      confidence: 0.91,
      evidence,
    });
  }
  if (issues.some((issue) => issue.id === "low-interaction")) {
    recommendations.push({
      id: format === "standard" ? "add-go-for-the-throat" : "add-swords-to-plowshares",
      add: format === "standard" ? "Go for the Throat" : "Swords to Plowshares",
      reason: "Augmente la densité d’interaction à faible coût de mana.",
      expectedEffects: [{ metric: "interaction", delta: 1 }],
      tradeoffs: [format === "standard" ? "Ne détruit pas les créatures-artefacts." : "Donne des points de vie au contrôleur de la cible."],
      confidence: 0.88,
      evidence,
    });
  }
  return recommendations.slice(0, 3);
}

export function analyzeDeck(snapshot: DeckSnapshot): AnalysisReport {
  const mainCards = snapshot.cards.filter((entry) => entry.section !== "sideboard");
  const totalCards = mainCards.reduce((sum, entry) => sum + entry.quantity, 0);
  const resolvedEntries = mainCards.filter((entry) => entry.card);
  const resolvedCards = resolvedEntries.reduce((sum, entry) => sum + entry.quantity, 0);
  const unresolvedCards = mainCards.filter((entry) => !entry.card).map((entry) => entry.rawName);

  const roles = Object.fromEntries(ALL_ROLES.map((role) => [role, 0])) as Record<DeckRole, number>;
  const manaCurve: Record<string, number> = { "0–1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6+": 0 };
  let nonLandManaValue = 0;
  let nonLandCards = 0;

  for (const entry of resolvedEntries) {
    const card = entry.card!;
    for (const role of classifyCardRoles(card)) roles[role] += entry.quantity;
    if (!/land/i.test(card.typeLine)) {
      nonLandCards += entry.quantity;
      nonLandManaValue += card.manaValue * entry.quantity;
      const bucket = card.manaValue <= 1 ? "0–1" : card.manaValue >= 6 ? "6+" : String(Math.floor(card.manaValue));
      manaCurve[bucket] = (manaCurve[bucket] ?? 0) + entry.quantity;
    }
  }

  const legalityNotes: string[] = [];
  const expectedSize = snapshot.format === "commander" ? 100 : 60;
  if (snapshot.format === "commander" && totalCards !== expectedSize) legalityNotes.push(`Commander demande exactement ${expectedSize} cartes; ${totalCards} détectées.`);
  if (snapshot.format === "standard" && totalCards < expectedSize) legalityNotes.push(`Standard demande au moins ${expectedSize} cartes; ${totalCards} détectées.`);
  for (const entry of resolvedEntries) {
    const legality = entry.card!.legalities[snapshot.format];
    if (legality && legality !== "legal") legalityNotes.push(`${entry.card!.name} est ${legality.replace("_", " ")} en ${snapshot.format}.`);
  }

  const nameCounts = new Map<string, number>();
  for (const entry of mainCards) nameCounts.set(entry.rawName.toLocaleLowerCase(), (nameCounts.get(entry.rawName.toLocaleLowerCase()) ?? 0) + entry.quantity);
  if (snapshot.format === "commander") {
    for (const entry of resolvedEntries) {
      const count = nameCounts.get(entry.rawName.toLocaleLowerCase()) ?? 0;
      const unlimited = /basic land/i.test(entry.card!.typeLine) || /any number of cards named/i.test(entry.card!.oracleText);
      if (count > 1 && !unlimited) legalityNotes.push(`${entry.card!.name} apparaît ${count} fois dans un deck singleton.`);
    }
  }

  const issues = buildIssues({ format: snapshot.format, totalCards, landCount: roles.lands, roles, unresolved: unresolvedCards });
  const drawCount = Math.min(totalCards, snapshot.format === "commander" ? 10 : 9);
  const landProbability = totalCards > 0
    ? hypergeometricAtLeast({ population: totalCards, successes: roles.lands, draws: drawCount, atLeast: 3 })
    : 0;
  const scale = snapshot.format === "commander" ? 1 : 0.6;

  return {
    id: crypto.randomUUID(),
    engineVersion: ENGINE_VERSION,
    generatedAt: new Date().toISOString(),
    deckId: snapshot.id,
    deckRevision: snapshot.revision,
    format: snapshot.format,
    resolvedCards,
    unresolvedCards,
    totalCards,
    legal: legalityNotes.length === 0 && unresolvedCards.length === 0,
    legalityNotes,
    landCount: roles.lands,
    averageManaValue: nonLandCards ? Number((nonLandManaValue / nonLandCards).toFixed(2)) : 0,
    manaCurve,
    roles,
    probabilities: [{
      id: "three-lands-by-turn-three",
      label: "Au moins 3 terrains vus au tour 3",
      value: Number(landProbability.toFixed(4)),
      inputs: { population: totalCards, lands: roles.lands, draws: drawCount },
      explanation: "Distribution hypergéométrique, sans mulligan ni sélection de cartes.",
    }],
    commanderProfile: snapshot.format === "commander" ? {
      speed: Math.min(10, Number((roles.ramp / 1.2).toFixed(1))),
      consistency: Math.min(10, Number(((roles.draw + roles.tutor * 1.5) / 1.7).toFixed(1))),
      interaction: Math.min(10, Number((roles.interaction / 1.2).toFixed(1))),
      resilience: Math.min(10, Number((roles.protection / 0.7).toFixed(1))),
      explosiveness: Math.min(10, Number(((roles.win_condition * 1.5 + roles.threat * 0.15) / 1.2).toFixed(1))),
    } : undefined,
    issues,
    recommendations: buildRecommendations(snapshot.format, issues),
    confidence: Number(Math.max(0.25, Math.min(0.98, resolvedCards / Math.max(1, totalCards))).toFixed(2)),
    dataVersion: `seed+scryfall:${new Date().toISOString().slice(0, 10)}:${scale}`,
  };
}
