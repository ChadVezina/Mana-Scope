export type Locale = "fr" | "en";
export type MtgFormat = "commander" | "standard";

export type EvidenceLevel =
  | "official_rules"
  | "oracle"
  | "structured_data"
  | "strategy_data"
  | "community";

export interface EvidenceRef {
  id: string;
  level: EvidenceLevel;
  title: string;
  url: string;
  version?: string;
  retrievedAt: string;
  excerpt?: string;
}

export interface CardRef {
  oracleId: string;
  name: string;
  localizedName?: string;
  manaCost?: string;
  manaValue: number;
  colors: string[];
  colorIdentity: string[];
  typeLine: string;
  oracleText: string;
  legalities: Partial<Record<MtgFormat, "legal" | "not_legal" | "banned" | "restricted">>;
  prices?: { usd?: string; eur?: string };
  scryfallUri?: string;
}

export interface DeckCard {
  quantity: number;
  rawName: string;
  card?: CardRef;
  section: "mainboard" | "commander" | "sideboard";
}

export interface DeckSnapshot {
  id: string;
  revision: number;
  name: string;
  format: MtgFormat;
  locale: Locale;
  cards: DeckCard[];
  createdAt: string;
  sourceText: string;
}

export interface RuleClause {
  id: string;
  ruleNumber: string;
  title: string;
  text: string;
  effectiveDate: string;
  sourceUrl: string;
  sourceHash: string;
}

export interface MetaSnapshot {
  id: string;
  format: MtgFormat;
  region: string;
  observedAt: string;
  sampleSize: number;
  sourceUrl: string;
  archetypes: Array<{ name: string; share: number; winRate?: number }>;
}

export type DeckRole =
  | "lands"
  | "ramp"
  | "draw"
  | "interaction"
  | "protection"
  | "tutor"
  | "threat"
  | "win_condition"
  | "other";

export interface ProbabilityMetric {
  id: string;
  label: string;
  value: number;
  inputs: Record<string, number>;
  explanation: string;
}

export interface DeckIssue {
  id: string;
  severity: "low" | "medium" | "high";
  title: string;
  detail: string;
  evidence: string[];
}

export interface Recommendation {
  id: string;
  remove?: string;
  add?: string;
  reason: string;
  estimatedPriceUsd?: number;
  expectedEffects: Array<{ metric: string; delta: number }>;
  tradeoffs: string[];
  confidence: number;
  evidence: EvidenceRef[];
}

export interface AnalysisReport {
  id: string;
  engineVersion: string;
  generatedAt: string;
  deckId: string;
  deckRevision: number;
  format: MtgFormat;
  resolvedCards: number;
  unresolvedCards: string[];
  totalCards: number;
  legal: boolean;
  legalityNotes: string[];
  landCount: number;
  averageManaValue: number;
  manaCurve: Record<string, number>;
  roles: Record<DeckRole, number>;
  probabilities: ProbabilityMetric[];
  commanderProfile?: {
    speed: number;
    consistency: number;
    interaction: number;
    resilience: number;
    explosiveness: number;
  };
  issues: DeckIssue[];
  recommendations: Recommendation[];
  confidence: number;
  dataVersion: string;
}

export interface ContextManifest {
  id: string;
  version: "0.1.0";
  createdAt: string;
  locale: Locale;
  route: "rules" | "card_lookup" | "deck_analysis" | "optimization" | "strategy";
  user: {
    experience: "new" | "intermediate" | "advanced";
    budgetUsd?: number;
    goal?: string;
  };
  deck?: Pick<DeckSnapshot, "id" | "revision" | "name" | "format">;
  analysis?: AnalysisReport;
  rules: RuleClause[];
  meta?: MetaSnapshot;
  evidence: EvidenceRef[];
  missingInformation: string[];
  conversationSummary?: string;
}

export interface EvalCase {
  id: string;
  category: "rules" | "cards" | "commander" | "standard" | "ambiguity";
  locale: Locale;
  prompt: string;
  expectedSignals: string[];
  forbiddenSignals: string[];
  requiresCitation: boolean;
}
