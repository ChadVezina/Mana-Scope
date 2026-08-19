import { z } from "zod";

export const deckImportSchema = z.object({
  text: z.string().min(1).max(100_000),
  name: z.string().max(120).optional(),
  format: z.enum(["commander", "standard"]),
  locale: z.enum(["fr", "en"]).default("fr"),
});

export const chatTurnSchema = z.object({
  message: z.string().min(1).max(8_000),
  locale: z.enum(["fr", "en"]).default("fr"),
  deep: z.boolean().default(false),
  deck: z.any().optional(),
  analysis: z.any().optional(),
  conversationSummary: z.string().max(10_000).optional(),
});

export const optimizationSchema = z.object({
  deck: z.any(),
  analysis: z.any(),
  budgetUsd: z.number().min(0).max(100_000).optional(),
  lockedCards: z.array(z.string()).max(250).optional(),
});

export const feedbackSchema = z.object({
  responseId: z.string().max(200).optional(),
  rating: z.union([z.literal(-1), z.literal(1)]),
  correction: z.string().max(4_000).optional(),
  consentToAnonymizedUse: z.boolean().default(false),
});
