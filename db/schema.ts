import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const guests = sqliteTable("guests", {
  id: text("id").primaryKey(),
  locale: text("locale", { enum: ["fr", "en"] }).notNull().default("fr"),
  dailyUsage: integer("daily_usage").notNull().default(0),
  usageDate: text("usage_date").notNull(),
  createdAt: text("created_at").notNull(),
});

export const decks = sqliteTable("decks", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id"),
  name: text("name").notNull(),
  format: text("format", { enum: ["commander", "standard"] }).notNull(),
  locale: text("locale", { enum: ["fr", "en"] }).notNull().default("fr"),
  currentRevision: integer("current_revision").notNull().default(1),
  shareToken: text("share_token"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [
  index("idx_decks_owner_updated").on(table.ownerId, table.updatedAt),
  uniqueIndex("idx_decks_share_token").on(table.shareToken),
]);

export const deckRevisions = sqliteTable("deck_revisions", {
  id: text("id").primaryKey(),
  deckId: text("deck_id").notNull().references(() => decks.id, { onDelete: "cascade" }),
  revision: integer("revision").notNull(),
  sourceText: text("source_text").notNull(),
  snapshotJson: text("snapshot_json").notNull(),
  analysisJson: text("analysis_json"),
  engineVersion: text("engine_version").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [
  uniqueIndex("idx_deck_revisions_deck_revision").on(table.deckId, table.revision),
]);

export const feedback = sqliteTable("feedback", {
  id: text("id").primaryKey(),
  responseId: text("response_id"),
  rating: integer("rating").notNull(),
  correction: text("correction"),
  consentToAnonymizedUse: integer("consent_to_anonymized_use", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
}, (table) => [index("idx_feedback_response_id").on(table.responseId)]);

export const responseEvents = sqliteTable("response_events", {
  id: text("id").primaryKey(),
  model: text("model").notNull(),
  route: text("route").notNull(),
  latencyMs: integer("latency_ms").notNull(),
  inputTokens: integer("input_tokens"),
  outputTokens: integer("output_tokens"),
  estimatedCostUsdMicros: integer("estimated_cost_usd_micros"),
  citationCount: integer("citation_count").notNull().default(0),
  success: integer("success", { mode: "boolean" }).notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [index("idx_response_events_created_at").on(table.createdAt)]);
