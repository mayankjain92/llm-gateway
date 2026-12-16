import { GoogleGenAI } from "@google/genai";
import {
  EvalRequestSchema,
  JudgeScoreSchema,
  UuidSchema,
  type JudgeScore,
} from "@llm-gateway/shared";
import type { Request, Response } from "express";
import { pool } from "../configs/db.js";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = "gemini-3.5-flash-lite";

function fillPrompt(template: string, input: string) {
  return template.includes("{{input}}")
    ? template.replaceAll("{{input}}", input)
    : `${template}\n\nInput: ${input}`;
}

async function judgeOutput(input: string, output: string) {
  try {
    const result = await ai.models.generateContent({
      model: MODEL,
      contents: `Grade this output from 1 to 10 for the given input. Return JSON: {"score": number, "reason": string}.\nInput: ${input}\nOutput: ${output}`,
      config: { responseMimeType: "application/json" },
    });

    const data = JSON.parse(result.text ?? "");
    const parsed = JudgeScoreSchema.safeParse(data);
    if (!parsed.success) {
      return { score: 0, reason: "Judge failed" };
    }

    return parsed.data;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
  }

  return { score: 0, reason: "Judge failed" };
}

export const runEval = async (req: Request, res: Response) => {
  const parsed = EvalRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid eval inputs",
    });
  }

  const { name, promptV1, promptV2, testCases } = parsed.data;

  const results = [];
  for (let i = 0; i < testCases.length; i += 3) {
    const batch = testCases.slice(i, i + 3);
    const settled = await Promise.allSettled(
      batch.map(async (item) => {
        const [resA, resB] = await Promise.all([
          ai.models.generateContent({
            model: MODEL,
            contents: fillPrompt(promptV1, item),
          }),
          ai.models.generateContent({
            model: MODEL,
            contents: fillPrompt(promptV2, item),
          }),
        ]);

        const outputA = resA.text ?? "";
        const outputB = resB.text ?? "";

        const [gradeA, gradeB] = await Promise.all([
          judgeOutput(item, outputA),
          judgeOutput(item, outputB),
        ]);

        return { input: item, outputA, outputB, gradeA, gradeB };
      }),
    );

    for (const [idx, r] of settled.entries()) {
      if (r.status === "fulfilled") results.push(r.value);
      else results.push({ input: batch[idx] ?? "", error: "Eval failed" });
    }
  }

  let totalV1 = 0;
  let totalV2 = 0;
  let scoredV1Count = 0;
  let scoredV2Count = 0;
  let completedCount = 0;

  for (const r of results) {
    if (!("outputA" in r)) continue;
    completedCount++;
    if (r.gradeA.score > 0) {
      totalV1 += r.gradeA.score;
      scoredV1Count++;
    }
    if (r.gradeB.score > 0) {
      totalV2 += r.gradeB.score;
      scoredV2Count++;
    }
  }

  const avgScoreV1 = scoredV1Count
    ? Number((totalV1 / scoredV1Count).toFixed(2))
    : 0;
  const avgScoreV2 = scoredV2Count
    ? Number((totalV2 / scoredV2Count).toFixed(2))
    : 0;

  let winner: "v1" | "v2" | "tie" = "tie";
  if (avgScoreV1 > avgScoreV2) winner = "v1";
  else if (avgScoreV2 > avgScoreV1) winner = "v2";

  const summary = {avgScoreV1, avgScoreV2, winner, totalCases : testCases.length, completedCases: completedCount}
  const {rows} = await pool.query(`INSERT INTO eval_runs (name, prompt_v1, prompt_v2, test_cases, results, summary)
   VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`, [name, promptV1, promptV2, JSON.stringify(testCases), JSON.stringify(results), JSON.stringify(summary)])

   if (!rows[0]) {
    return res.status(500).json({
        success: false,
        message: "Evaluation failed"
    })
   }
  return res.status(201).json({
    success: true,
    payload : rows[0],
  });
};

export const listEvals = async (req: Request, res: Response) => {
  const result = await pool.query(
    `SELECT id, name, summary, created_at FROM eval_runs ORDER BY created_at DESC LIMIT 20`,
  );
  const rows = result.rows;
  if (!rows) {
    return res.status(500).json({
      success: false,
      message: "Failed to list evals",
    });
  }
  res.status(200).json({ success: true, payload: rows });
};

export const getEvalById = async (req: Request, res: Response) => {
  const id = UuidSchema.safeParse(req.params.id);
  if (!id.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid eval ID",
    });
  }

  const { rows } = await pool.query(
    `SELECT id, name, prompt_v1, prompt_v2, test_cases, results, summary, created_at
     FROM eval_runs
     WHERE id = $1`,
    [id.data],
  );

  if (!rows[0]) {
    return res.status(404).json({
      success: false,
      message: "Eval not found",
    });
  }

  return res.status(200).json({ success: true, payload: rows[0] });
};
