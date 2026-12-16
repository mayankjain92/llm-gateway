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

export const ChatRequestSchema = z.object({
  prompt: z.string().trim().min(1),
  model: z.string().trim().min(1).default("gemini-3.5-flash-lite"),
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
