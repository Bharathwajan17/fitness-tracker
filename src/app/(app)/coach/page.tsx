"use client";

import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";

type Focus = "general" | "nutrition" | "training" | "mindset";

export default function CoachPage() {
  const [focus, setFocus] = useState<Focus>("general");
  const [question, setQuestion] = useState("");
  const [content, setContent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<
    { id: string; content: string; created_at: string }[]
  >([]);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/coach?limit=10");
      if (!res.ok) return;
      setHistory(await res.json());
    })();
  }, []);

  async function loadHistory() {
    const res = await fetch("/api/coach?limit=10");
    if (!res.ok) return;
    const rows = await res.json();
    setHistory(rows);
  }

  async function generate() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/coach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        focus,
        question: question.trim() || undefined,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? "Coach unavailable");
      return;
    }
    const row = await res.json();
    setContent(row.content as string);
    void loadHistory();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI coach</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Insights use your last two weeks of workouts, meals, and weight (OpenAI
          on the server).
        </p>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <label className="text-sm font-medium">Focus</label>
        <select
          value={focus}
          onChange={(e) => setFocus(e.target.value as Focus)}
          className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        >
          <option value="general">General check-in</option>
          <option value="nutrition">Nutrition</option>
          <option value="training">Training</option>
          <option value="mindset">Mindset & habits</option>
        </select>
        <label className="mt-4 block text-sm font-medium">
          Optional question
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={3}
            placeholder="e.g. How can I break a plateau?"
            className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          />
        </label>
        {error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={generate}
            disabled={busy}
            className="rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {busy ? "Thinking…" : "Generate insight"}
          </button>
          <button
            type="button"
            onClick={loadHistory}
            className="rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-semibold dark:border-zinc-700"
          >
            Refresh history
          </button>
        </div>
      </section>

      {content ? (
        <article className="rounded-2xl border border-zinc-200 bg-white p-5 text-sm leading-relaxed shadow-sm dark:border-zinc-800 dark:bg-zinc-900 [&_h1]:mt-0 [&_h2]:mt-4 [&_h2]:text-base [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:text-sm [&_h3]:font-semibold [&_li]:my-1 [&_p]:my-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_strong]:font-semibold">
          <ReactMarkdown>{content}</ReactMarkdown>
        </article>
      ) : null}

      {history.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Recent insights</h2>
          <ul className="space-y-3">
            {history.map((h) => (
              <li
                key={h.id}
                className="rounded-xl border border-zinc-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <p className="text-xs text-zinc-500">
                  {new Date(h.created_at).toLocaleString()}
                </p>
                <div className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">
                  {h.content.slice(0, 800)}
                  {h.content.length > 800 ? "…" : ""}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
