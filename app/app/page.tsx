"use client";

import { useState } from "react";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import type { QuestionsResponse, EvaluationResponse } from "@/lib/schemas";
import { MicButton, SpeakButton, useVoiceSupport } from "@/app/components/voice";
import { parseEmphasis } from "@/lib/markdown";
import { SAMPLE_ESSAY } from "@/lib/sample";

// Render AI text with *…* / **…** emphasis as bold.
function withEmphasis(text: string) {
  return parseEmphasis(text).map((run, i) =>
    run.bold ? <strong key={i}>{run.text}</strong> : <span key={i}>{run.text}</span>
  );
}

type Stage = "input" | "answering" | "results";

const BLOOM_META: Record<string, { label: string; tier: "lower" | "higher" }> = {
  remember: { label: "Remember", tier: "lower" },
  understand: { label: "Understand", tier: "lower" },
  apply: { label: "Apply", tier: "lower" },
  analyze: { label: "Analyse", tier: "higher" },
  evaluate: { label: "Evaluate", tier: "higher" },
  create: { label: "Create", tier: "higher" },
};

const LEVEL_TONE: Record<string, string> = {
  Emerging: "tone-emerging",
  Developing: "tone-developing",
  Proficient: "tone-proficient",
  Advanced: "tone-advanced",
};

export default function AssessorPage() {
  const [stage, setStage] = useState<Stage>("input");
  const [essay, setEssay] = useState("");
  const [data, setData] = useState<QuestionsResponse | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [evaluation, setEvaluation] = useState<EvaluationResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const voice = useVoiceSupport();
  // Mic dictation lives on each tile and is available whenever the browser
  // supports speech recognition. Read-aloud buttons are always shown (they run
  // server-side via ElevenLabs, with a browser fallback).
  const canDictate = voice.stt;

  const words = essay.trim() ? essay.trim().split(/\s+/).length : 0;

  async function generateQuestions() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ essay }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      setData(json as QuestionsResponse);
      setAnswers({});
      setStage("answering");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function submitAnswers() {
    if (!data) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ essay, questions: data.questions, answers }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      setEvaluation(json as EvaluationResponse);
      setStage("results");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setStage("input");
    setData(null);
    setAnswers({});
    setEvaluation(null);
    setError(null);
  }

  async function downloadReport() {
    if (!data || !evaluation) return;
    setError(null);
    try {
      // Loaded on demand so jsPDF stays out of the initial bundle.
      const { buildReport } = await import("@/lib/pdf");
      buildReport({
        topic: data.topic,
        essay,
        questions: data.questions,
        answers,
        evaluation,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate the PDF.");
    }
  }

  const answeredCount = data
    ? data.questions.filter((q) => (answers[q.id] ?? "").trim().length > 0).length
    : 0;

  return (
    <div className="app-shell">
      <nav className="appbar">
        <Link href="/" className="brand brand-sm">
          <span className="brand-mark">✦</span>
          <span className="brand-name">Thinkpiece</span>
        </Link>
        <div className="appbar-right">
          <Link href="/" className="appbar-link">
            Home
          </Link>
          <UserButton afterSignOutUrl="/" />
        </div>
      </nav>

      <main className="page">
        <header className="masthead masthead-tight">
          <h1 className="page-h1">Assess an essay</h1>
          <p className="tagline">
            Critical-thinking checks ·{" "}
            <a
              className="inline-link"
              href="https://en.wikipedia.org/wiki/Bloom's_taxonomy"
              target="_blank"
              rel="noopener noreferrer"
            >
              Bloom&apos;s Taxonomy
            </a>
          </p>
        </header>

        {error && (
          <div className="alert" role="alert">
            {error}
          </div>
        )}

        {/* progress rail */}
        <ol className="steps" aria-label="Progress">
          {(["input", "answering", "results"] as Stage[]).map((s, i) => {
            const labels = ["Paste essay", "Answer questions", "See feedback"];
            const order: Record<Stage, number> = { input: 0, answering: 1, results: 2 };
            const state =
              order[stage] === i ? "current" : order[stage] > i ? "done" : "todo";
            return (
              <li key={s} className={`step step-${state}`}>
                <span className="step-dot">{state === "done" ? "✓" : i + 1}</span>
                <span className="step-label">{labels[i]}</span>
              </li>
            );
          })}
        </ol>

        {/* ---------- STAGE 1: ESSAY INPUT ---------- */}
        {stage === "input" && (
          <section className="card">
            <h2 className="card-title">Paste the student&apos;s essay</h2>
            <p className="card-sub">
              We&apos;ll read it and write 4–5 questions that check how well the student
              understands and can reason about their own argument.
            </p>
            <textarea
              className="essay-input"
              value={essay}
              onChange={(e) => setEssay(e.target.value)}
              placeholder={
                canDictate
                  ? "Paste, type, or use the mic to dictate the essay…"
                  : "Paste or type the full essay here…"
              }
              rows={14}
            />
            <div className="toolbar">
              <span className="wordcount">
                {words} words
                {canDictate && (
                  <MicButton
                    onTranscript={(t) =>
                      setEssay((prev) => (prev ? `${prev} ${t}` : t))
                    }
                  />
                )}
              </span>
              <div className="action-group">
                <button
                  className="btn btn-ghost"
                  onClick={() => setEssay(SAMPLE_ESSAY)}
                  disabled={busy}
                >
                  Insert sample essay
                </button>
                <button
                  className="btn btn-primary"
                  onClick={generateQuestions}
                  disabled={busy || words < 20}
                >
                  {busy ? (
                    <>
                      <span className="spinner" /> Reading the essay…
                    </>
                  ) : (
                    "Generate questions →"
                  )}
                </button>
              </div>
            </div>
            {words > 0 && words < 20 && (
              <p className="hint">Add a little more — at least a short paragraph.</p>
            )}
          </section>
        )}

        {/* ---------- STAGE 2: ANSWERING ---------- */}
        {stage === "answering" && data && (
          <section>
            <div className="card card-topic">
              <span className="topic-eyebrow">Essay topic</span>
              <h2 className="card-title">{data.topic}</h2>
              <p className="card-sub">
                Answer in your own words. There are no trick questions — explain your
                thinking.
              </p>
            </div>

            <div className="questions">
              {data.questions.map((q, i) => {
                const meta = BLOOM_META[q.bloomLevel] ?? {
                  label: q.bloomLevel,
                  tier: "higher" as const,
                };
                return (
                  <div className="card question" key={q.id}>
                    <div className="q-head">
                      <span className="q-num">Q{i + 1}</span>
                      <span className={`pill pill-${meta.tier}`}>{meta.label}</span>
                      <span className="q-head-spacer">
                        <SpeakButton text={q.question} label="Read question" />
                      </span>
                    </div>
                    <p className="q-text">{q.question}</p>
                    <textarea
                      className="answer-input"
                      value={answers[q.id] ?? ""}
                      onChange={(e) =>
                        setAnswers((a) => ({ ...a, [q.id]: e.target.value }))
                      }
                      placeholder={canDictate ? "Type or dictate your answer…" : "Type your answer…"}
                      rows={4}
                    />
                    {canDictate && (
                      <div className="answer-tools">
                        <MicButton
                          small
                          onTranscript={(t) =>
                            setAnswers((a) => ({
                              ...a,
                              [q.id]: a[q.id] ? `${a[q.id]} ${t}` : t,
                            }))
                          }
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="card sticky-actions">
              <span className="wordcount">
                {answeredCount} of {data.questions.length} answered
              </span>
              <div className="action-group">
                <button className="btn btn-ghost" onClick={reset} disabled={busy}>
                  Start over
                </button>
                <button
                  className="btn btn-primary"
                  onClick={submitAnswers}
                  disabled={busy || answeredCount === 0}
                >
                  {busy ? (
                    <>
                      <span className="spinner" /> Marking your thinking…
                    </>
                  ) : (
                    "Get feedback →"
                  )}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ---------- STAGE 3: RESULTS ---------- */}
        {stage === "results" && evaluation && data && (
          <section>
            <div className="card result-hero">
              <div
                className="score-ring"
                style={
                  { "--score": Math.round(evaluation.overallScore) } as React.CSSProperties
                }
                aria-hidden
              >
                <span className="score-ring-inner">
                  <span className="score-num">{Math.round(evaluation.overallScore)}</span>
                  <span className="score-pct">%</span>
                </span>
              </div>
              <div className="result-hero-body">
                <span
                  className={`level-badge ${LEVEL_TONE[evaluation.understandingLevel] ?? ""}`}
                >
                  {evaluation.understandingLevel}
                </span>
                <p className="result-summary">{withEmphasis(evaluation.summary)}</p>
                <SpeakButton
                  text={`Your overall level is ${evaluation.understandingLevel}, scoring ${Math.round(
                    evaluation.overallScore
                  )} percent. ${evaluation.summary}`}
                  label="Read summary"
                />
              </div>
            </div>

            <div className="two-col">
              <div className="card mini-card">
                <h2 className="mini-title">✓ Strengths</h2>
                <ul className="mini-list">
                  {evaluation.strengths.map((s, i) => (
                    <li key={i}>{withEmphasis(s)}</li>
                  ))}
                </ul>
              </div>
              <div className="card mini-card">
                <h2 className="mini-title">→ Next steps</h2>
                <ul className="mini-list">
                  {evaluation.nextSteps.map((s, i) => (
                    <li key={i}>{withEmphasis(s)}</li>
                  ))}
                </ul>
              </div>
            </div>

            <h2 className="section-heading">Question by question</h2>
            <div className="questions">
              {data.questions.map((q, i) => {
                // Match by id, but fall back to position — the model sometimes
                // returns "1" instead of "q1". Order is always preserved.
                const fb =
                  evaluation.perQuestion.find((p) => p.questionId === q.id) ??
                  evaluation.perQuestion[i];
                const score = fb?.score ?? 0;
                return (
                  <div className="card feedback-card" key={q.id}>
                    <div className="q-head">
                      <span className="q-num">Q{i + 1}</span>
                      <span className="score-chips" aria-label={`${score} out of 5`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <span
                            key={n}
                            className={`chip ${n <= Math.round(score) ? "chip-on" : ""}`}
                          />
                        ))}
                      </span>
                    </div>
                    <p className="q-text">{q.question}</p>
                    <p className="your-answer">
                      <span className="ya-label">Your answer:</span>{" "}
                      {(answers[q.id] ?? "").trim() || (
                        <em className="muted">(no answer given)</em>
                      )}
                    </p>
                    {fb && <p className="fb-text">{withEmphasis(fb.feedback)}</p>}
                    {fb && (
                      <div className="answer-tools">
                        <SpeakButton text={fb.feedback} label="Read feedback" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="card sticky-actions">
              <button className="btn btn-ghost" onClick={reset}>
                Assess another essay
              </button>
              <button className="btn btn-primary" onClick={downloadReport}>
                ↓ Download PDF report
              </button>
            </div>
          </section>
        )}

        <footer className="footer">
          Feedback is AI-generated and meant to support a teacher&apos;s judgement, not
          replace it.
        </footer>
      </main>
    </div>
  );
}
