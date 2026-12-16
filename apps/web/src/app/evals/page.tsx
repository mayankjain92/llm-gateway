"use client";

import {
  apiFetch,
  type EvalRun,
  type EvalRunListItem,
} from "@/lib/api";
import { useEffect, useState } from "react";

const SAMPLE_DATASET = {
  name: "Support Reply Conciseness",
  promptV1: "Reply to this customer message politely:\n{{input}}",
  promptV2:
    "Reply to this customer message in under 2 sentences with a clear next step and empathetic tone:\n{{input}}",
  testCases: [
    "My order #4821 arrived damaged, what should I do?",
    "I was charged twice for my monthly subscription.",
    "How do I reset my API key without breaking production?",
    "Your dashboard has been loading slowly all morning.",
  ].join("\n"),
};

export default function EvalsPage() {
  const [name, setName] = useState("");
  const [promptV1, setPromptV1] = useState("");
  const [promptV2, setPromptV2] = useState("");
  const [testCasesText, setTestCasesText] = useState("");
  const [currentRun, setCurrentRun] = useState<EvalRun | null>(null);
  const [history, setHistory] = useState<EvalRunListItem[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<EvalRunListItem[]>("/api/evals")
      .then(setHistory)
      .catch(() => {});
  }, []);

  function loadSample() {
    setName(SAMPLE_DATASET.name);
    setPromptV1(SAMPLE_DATASET.promptV1);
    setPromptV2(SAMPLE_DATASET.promptV2);
    setTestCasesText(SAMPLE_DATASET.testCases);
  }

  async function handleRun(e: React.FormEvent) {
    e.preventDefault();
    const testCases = testCasesText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    if (testCases.length === 0) {
      setError("Add at least one test case.");
      return;
    }

    setError(null);
    setIsRunning(true);
    try {
      const run = await apiFetch<EvalRun>("/api/evals/run", {
        method: "POST",
        body: JSON.stringify({ name, promptV1, promptV2, testCases }),
      });
      setCurrentRun(run);
      setHistory((prev) => [
        {
          id: run.id,
          name: run.name,
          summary: run.summary,
          created_at: run.created_at,
        },
        ...prev,
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Eval failed");
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Eval Studio (V1 vs V2)</h1>
        <button
          type="button"
          onClick={loadSample}
          className="rounded border px-3 py-1.5 text-sm"
        >
          Load Sample Dataset
        </button>
      </div>

      <form onSubmit={handleRun} className="space-y-4">
        <input
          type="text"
          placeholder="Evaluation name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded border px-3 py-2 text-sm"
          required
        />

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">
              Prompt V1 (use {"{{input}}"})
            </label>
            <textarea
              rows={4}
              value={promptV1}
              onChange={(e) => setPromptV1(e.target.value)}
              className="w-full rounded border px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              Prompt V2 (use {"{{input}}"})
            </label>
            <textarea
              rows={4}
              value={promptV2}
              onChange={(e) => setPromptV2(e.target.value)}
              className="w-full rounded border px-3 py-2 text-sm"
              required
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Test Cases (one per line, max 15)
          </label>
          <textarea
            rows={4}
            value={testCasesText}
            onChange={(e) => setTestCasesText(e.target.value)}
            className="w-full rounded border px-3 py-2 text-sm"
            required
          />
        </div>

        <button
          type="submit"
          disabled={isRunning}
          className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          {isRunning ? "Running Eval..." : "Run Evaluation"}
        </button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {currentRun && (
        <div className="space-y-4 rounded border p-4">
          <div className="flex flex-wrap gap-6 text-sm font-semibold">
            <span>V1 Avg: {currentRun.summary.avgScoreV1}/10</span>
            <span>V2 Avg: {currentRun.summary.avgScoreV2}/10</span>
            <span className="uppercase">
              Winner: {currentRun.summary.winner}
            </span>
          </div>

          <div className="space-y-3">
            {currentRun.results.map((item, idx) =>
              "error" in item ? (
                <div key={idx} className="rounded border border-red-300 p-3 text-sm">
                  <p className="font-medium">{item.input}</p>
                  <p className="text-red-600">{item.error}</p>
                </div>
              ) : (
                <div key={idx} className="space-y-2 rounded border p-3 text-sm">
                  <p className="font-medium">Input: {item.input}</p>
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded bg-gray-50 p-2">
                      <p className="font-semibold">
                        V1 ({item.gradeA.score}/10)
                      </p>
                      <p className="mt-1">{item.outputA}</p>
                      <p className="mt-1 text-xs text-gray-500">
                        Judge: {item.gradeA.reason}
                      </p>
                    </div>
                    <div className="rounded bg-gray-50 p-2">
                      <p className="font-semibold">
                        V2 ({item.gradeB.score}/10)
                      </p>
                      <p className="mt-1">{item.outputB}</p>
                      <p className="mt-1 text-xs text-gray-500">
                        Judge: {item.gradeB.reason}
                      </p>
                    </div>
                  </div>
                </div>
              ),
            )}
          </div>
        </div>
      )}

      <div>
        <h2 className="mb-2 text-lg font-semibold">Past Evaluations</h2>
        <div className="space-y-2">
          {history.map((run) => (
            <div
              key={run.id}
              className="flex items-center justify-between rounded border p-3 text-sm"
            >
              <span className="font-medium">{run.name}</span>
              <span>
                V1: {run.summary.avgScoreV1} | V2: {run.summary.avgScoreV2} |
                Winner: {run.summary.winner.toUpperCase()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
