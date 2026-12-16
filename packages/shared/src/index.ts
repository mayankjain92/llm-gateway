import { z } from "zod";

export type ApiResponse<T> =
  | { success: true; payload: T }
  | { success: false; message: string };

export const UuidSchema = z.string().uuid();

export const CreateApiKeySchema = z.object({
  name: z.string().trim().min(1),
  rate_limit_per_min: z.number().int().min(1).max(1000).optional(),
  cache_enabled: z.boolean().optional(),
});

export const UpdateApiKeySchema = z.object({
  rate_limit_per_min: z.number().int().min(1).max(1000).optional(),
  cache_enabled: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const ALLOWED_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.8-flash",
  "gemini-4-hydrogen",
] as const;

export type AllowedModel = (typeof ALLOWED_MODELS)[number];

export const MODEL_PRICING: Record<
  AllowedModel,
  { input: number; output: number }
> = {
  "gemini-3.5-flash-lite": { input: 0.1, output: 0.4 },
  "gemini-3.1-flash-lite": { input: 0.1, output: 0.4 },
  "gemini-3.8-flash": { input: 0.15, output: 0.6 },
  "gemini-4-hydrogen": { input: 0.5, output: 2.0 },
};

export function calculateCost(
  model: string,
  promptTokens: number,
  completionTokens: number,
): number {
  const pricing =
    (
      MODEL_PRICING as Record<
        string,
        { input: number; output: number } | undefined
      >
    )[model] ?? MODEL_PRICING["gemini-3.5-flash-lite"];
  return (
    (promptTokens * pricing.input + completionTokens * pricing.output) /
    1_000_000
  );
}

export const ChatRequestSchema = z.object({
  prompt: z.string().trim().min(1),
  model: z.enum(ALLOWED_MODELS).default("gemini-3.5-flash-lite"),
  temperature: z.number().min(0).max(2).default(0.7),
  jsonMode: z.boolean().default(false),
});

export const EvalRequestSchema = z.object({
  name : z.string().trim().min(1),
  promptV1: z.string().trim().min(1),
  promptV2: z.string().trim().min(1),
  testCases : z.array(z.string().trim().min(1)).min(1).max(15),
})

export const JudgeScoreSchema = z.object({
  score: z.number().int().min(1).max(10),
  reason: z.string().trim().min(1),
})

export type ChatRequest = z.infer<typeof ChatRequestSchema>;
export type CreateItem = z.infer<typeof CreateApiKeySchema>;
export type UpdateItem = z.infer<typeof UpdateApiKeySchema>;
export type EvalRequest = z.infer<typeof EvalRequestSchema>;
export type JudgeScore = z.infer<typeof JudgeScoreSchema>;
