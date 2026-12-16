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
  const [loadingRunId, setLoadingRunId] = useState<string | null>(null);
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

  async function handleSelectRun(id: string) {
    setError(null);
    setLoadingRunId(id);
    try {
      const run = await apiFetch<EvalRun>(`/api/evals/${id}`);
      setCurrentRun(run);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load evaluation",
      );
    } finally {
      setLoadingRunId(null);
    }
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1>Eval studio</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
            Compare Prompt V1 against Prompt V2 across batched test cases using
            a Zod-validated LLM judge.
          </p>
        </div>
        <button type="button" onClick={loadSample} className="key-btn">
          Load sample dataset
        </button>
      </div>

      <form onSubmit={handleRun} className="cut-panel p-5 space-y-4">
        <div>
          <label htmlFor="eval-name" className="field-label">
            Evaluation name
          </label>
          <input
            id="eval-name"
            type="text"
            placeholder="Support Reply Conciseness"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field-input"
            required
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="eval-v1" className="field-label">
              Prompt V1 (optional{" "}
              <span className="mono-val">{"{{input}}"}</span> placeholder)
            </label>
            <textarea
              id="eval-v1"
              rows={4}
              value={promptV1}
              onChange={(e) => setPromptV1(e.target.value)}
              className="field-input"
              required
            />
          </div>
          <div>
            <label htmlFor="eval-v2" className="field-label">
              Prompt V2 (optional{" "}
              <span className="mono-val">{"{{input}}"}</span> placeholder)
            </label>
            <textarea
              id="eval-v2"
              rows={4}
              value={promptV2}
              onChange={(e) => setPromptV2(e.target.value)}
              className="field-input"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="eval-cases" className="field-label">
            Test cases (one per line, max 15)
          </label>
          <textarea
            id="eval-cases"
            rows={4}
            value={testCasesText}
            onChange={(e) => setTestCasesText(e.target.value)}
            className="field-input"
            required
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isRunning}
            className="key-btn key-btn-primary"
          >
            {isRunning ? "Running evaluation…" : "Run evaluation"}
          </button>
        </div>
      </form>

      {error && <p className="status-error">{error}</p>}

      {currentRun && (
        <section className="space-y-4">
          <div className="kpi-strip">
            <div className="kpi-cell">
              <p className="kpi-label">Prompt V1 average</p>
              <p className="kpi-value">{currentRun.summary.avgScoreV1}/10</p>
            </div>
            <div className="kpi-cell">
              <p className="kpi-label">Prompt V2 average</p>
              <p className="kpi-value">{currentRun.summary.avgScoreV2}/10</p>
            </div>
            <div className="kpi-cell">
              <p className="kpi-label">Winner</p>
              <p className="kpi-value">
                {currentRun.summary.winner === "tie"
                  ? "Tie"
                  : currentRun.summary.winner === "v1"
                    ? "Prompt V1"
                    : "Prompt V2"}
              </p>
            </div>
            <div className="kpi-cell">
              <p className="kpi-label">Completed cases</p>
              <p className="kpi-value">
                {currentRun.summary.completedCases}/
                {currentRun.summary.totalCases}
              </p>
            </div>
          </div>

          <div className="cut-panel overflow-hidden">
            <div className="ledger-wrap">
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Test input</th>
                    <th>Prompt V1 output</th>
                    <th>Prompt V2 output</th>
                  </tr>
                </thead>
                <tbody>
                  {currentRun.results.map((item, idx) =>
                    "error" in item ? (
                      <tr key={idx}>
                        <td className="font-medium">{item.input}</td>
                        <td colSpan={2} className="status-error">
                          {item.error}
                        </td>
                      </tr>
                    ) : (
                      <tr key={idx}>
                        <td className="align-top font-medium max-w-xs">
                          {item.input}
                        </td>
                        <td className="align-top space-y-1.5 max-w-md">
                          <p className="mono-val status-hit">
                            Score: {item.gradeA.score}/10
                          </p>
                          <p>{item.outputA}</p>
                          <p
                            className="text-xs"
                            style={{ color: "var(--color-muted)" }}
                          >
                            Judge: {item.gradeA.reason}
                          </p>
                        </td>
                        <td className="align-top space-y-1.5 max-w-md">
                          <p className="mono-val status-hit">
                            Score: {item.gradeB.score}/10
                          </p>
                          <p>{item.outputB}</p>
                          <p
                            className="text-xs"
                            style={{ color: "var(--color-muted)" }}
                          >
                            Judge: {item.gradeB.reason}
                          </p>
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <section className="cut-panel overflow-hidden">
        <div
          className="flex items-center justify-between px-4 py-3"
          style={{
            borderBottom: "var(--rule-hair) solid var(--color-rule)",
          }}
        >
          <h2>Past evaluations</h2>
          <span className="mono-val" style={{ color: "var(--color-muted)" }}>
            {history.length} runs
          </span>
        </div>

        {history.length === 0 ? (
          <div className="p-6 text-center">
            <p style={{ color: "var(--color-muted)" }}>
              No evaluation runs yet. Load the sample dataset above to run your
              first A/B test.
            </p>
          </div>
        ) : (
          <div className="ledger-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>V1 avg</th>
                  <th>V2 avg</th>
                  <th>Winner</th>
                </tr>
              </thead>
              <tbody>
                {history.map((run) => (
                  <tr
                    key={run.id}
                    onClick={() => handleSelectRun(run.id)}
                    className="cursor-pointer transition-colors hover:bg-black/5"
                    aria-busy={loadingRunId === run.id}
                  >
                    <td className="font-medium">
                      {run.name}
                      {loadingRunId === run.id ? " (loading…)" : ""}
                    </td>
                    <td className="mono-val">{run.summary.avgScoreV1}/10</td>
                    <td className="mono-val">{run.summary.avgScoreV2}/10</td>
                    <td className="status-hit">
                      {run.summary.winner === "tie"
                        ? "Tie"
                        : run.summary.winner === "v1"
                          ? "Prompt V1"
                          : "Prompt V2"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
