import { jsPDF } from "jspdf";
import type { Question, EvaluationResponse } from "./schemas";
import { stripEmphasis } from "./markdown";

const BLOOM_LABEL: Record<string, string> = {
  remember: "Remember",
  understand: "Understand",
  apply: "Apply",
  analyze: "Analyse",
  evaluate: "Evaluate",
  create: "Create",
};

type ReportInput = {
  topic: string;
  essay: string;
  questions: Question[];
  answers: Record<string, string>;
  evaluation: EvaluationResponse;
};

// Colours mirror the on-screen palette so the report feels like the same product.
const INK: [number, number, number] = [26, 23, 51];
const SOFT: [number, number, number] = [90, 87, 117];
const BRAND: [number, number, number] = [74, 63, 214];

export function buildReport({ topic, essay, questions, answers, evaluation }: ReportInput) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 48;
  const contentW = pageW - margin * 2;
  let y = margin;

  const ensure = (needed: number) => {
    if (y + needed > pageH - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const text = (
    str: string,
    opts: { size?: number; color?: [number, number, number]; bold?: boolean; gap?: number; indent?: number } = {}
  ) => {
    const { size = 10, color = INK, bold = false, gap = 4, indent = 0 } = opts;
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(str, contentW - indent);
    for (const line of lines) {
      ensure(size + 2);
      doc.text(line, margin + indent, y);
      y += size + 2;
    }
    y += gap;
  };

  // A line that begins with a bold label (e.g. "Answer:") followed by normal body
  // text. Words are placed with a single, consistently-measured space and wrapped
  // at the right margin — no weird spacing, and no markdown parsing.
  const labeledLine = (
    label: string,
    body: string,
    opts: {
      size?: number;
      labelColor?: [number, number, number];
      bodyColor?: [number, number, number];
      gap?: number;
      indent?: number;
    } = {}
  ) => {
    const { size = 9.5, labelColor = INK, bodyColor = SOFT, gap = 4, indent = 8 } = opts;
    doc.setFontSize(size);
    const lineH = size + 3;
    const startX = margin + indent;
    const maxX = pageW - margin;
    let x = startX;
    ensure(lineH);

    const words: { t: string; bold: boolean }[] = [];
    for (const w of label.trim().split(/\s+/)) if (w) words.push({ t: w, bold: true });
    for (const w of body.trim().split(/\s+/)) if (w) words.push({ t: w, bold: false });

    words.forEach((wd, k) => {
      doc.setFont("helvetica", wd.bold ? "bold" : "normal");
      const c = wd.bold ? labelColor : bodyColor;
      doc.setTextColor(c[0], c[1], c[2]);
      const ww = doc.getTextWidth(wd.t);
      if (k > 0) {
        const sp = doc.getTextWidth(" ");
        if (x + sp + ww > maxX) {
          x = startX;
          y += lineH;
          ensure(lineH);
        } else {
          x += sp;
        }
      }
      doc.text(wd.t, x, y);
      x += ww;
    });
    y += lineH + gap;
  };

  const rule = () => {
    ensure(12);
    doc.setDrawColor(231, 230, 240);
    doc.setLineWidth(1);
    doc.line(margin, y, pageW - margin, y);
    y += 14;
  };

  // ---- header band ----
  doc.setFillColor(15, 16, 32);
  doc.rect(0, 0, pageW, 70, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text("Thinkpiece", margin, 34);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(183, 180, 214);
  doc.text("Critical-Thinking Assessment Report", margin, 50);
  const stamp = new Date().toLocaleString();
  doc.text(stamp, pageW - margin, 50, { align: "right" });
  y = 96;

  // ---- overview ----
  text("Essay topic", { size: 9, color: BRAND, bold: true, gap: 2 });
  text(topic, { size: 14, bold: true, gap: 8 });

  text(
    `Understanding level:  ${evaluation.understandingLevel}        Overall score:  ${Math.round(
      evaluation.overallScore
    )}%`,
    { size: 11, bold: true, color: BRAND, gap: 8 }
  );
  text(stripEmphasis(evaluation.summary), { size: 10, color: SOFT, gap: 12 });

  // ---- strengths / to improve ----
  text("Strengths", { size: 11, bold: true, gap: 4 });
  evaluation.strengths.forEach((s) =>
    text(`•  ${stripEmphasis(s)}`, { size: 10, color: SOFT, gap: 3, indent: 8 })
  );
  y += 4;
  text("To Improve", { size: 11, bold: true, gap: 4 });
  evaluation.nextSteps.forEach((s) =>
    text(`•  ${stripEmphasis(s)}`, { size: 10, color: SOFT, gap: 3, indent: 8 })
  );
  y += 6;
  rule();

  // ---- per-question ----
  text("Question by question", { size: 12, bold: true, gap: 8 });

  questions.forEach((q, i) => {
    const fb =
      evaluation.perQuestion.find((p) => p.questionId === q.id) ?? evaluation.perQuestion[i];
    const score = fb?.score ?? 0;
    const bloom = BLOOM_LABEL[q.bloomLevel] ?? q.bloomLevel;

    ensure(60);
    text(`Q${i + 1}  ·  ${bloom}  ·  Score ${score}/5`, { size: 10.5, bold: true, color: BRAND, gap: 4 });
    text(stripEmphasis(q.question), { size: 10, gap: 4 });
    const ans = (answers[q.id] ?? "").trim() || "(no answer given)";
    labeledLine("Answer:", ans, { size: 9.5, gap: 4, indent: 8 });
    if (fb) labeledLine("Feedback:", stripEmphasis(fb.feedback), { size: 9.5, gap: 12, indent: 8 });
  });

  // ---- appendix: original essay ----
  doc.addPage();
  y = margin;
  text("Appendix A — original essay", { size: 12, bold: true, gap: 8 });
  text(essay.trim(), { size: 9.5, color: SOFT, gap: 0 });

  // ---- appendix: Bloom's Taxonomy & scoring rubric ----
  doc.addPage();
  y = margin;
  text("Appendix B — Bloom's Taxonomy & scoring rubric", { size: 12, bold: true, gap: 10 });

  text("Methodology", { size: 10.5, bold: true, color: BRAND, gap: 4 });
  text(
    "Questions are anchored in Bloom's Taxonomy and weighted toward the higher-order levels, where critical thinking lives. The six levels, from lower to higher order, are:",
    { size: 9.5, color: SOFT, gap: 6 }
  );
  text("Remember  ·  Understand  ·  Apply  ·  Analyse  ·  Evaluate  ·  Create", {
    size: 10,
    bold: true,
    gap: 4,
  });
  text(
    "At most one lower-level question (remember / understand / apply) is asked per essay; the rest target analyse, evaluate and create.",
    { size: 9.5, color: SOFT, gap: 12 }
  );

  text("How answers are scored", { size: 10.5, bold: true, color: BRAND, gap: 4 });
  text(
    "Each answer is rated 0–5 for the depth of reasoning, use of evidence from the essay, and awareness of other viewpoints. The ratings combine into an overall percentage and one of four understanding levels:",
    { size: 9.5, color: SOFT, gap: 8 }
  );
  labeledLine("Emerging —", "Mostly restates the question or essay; little independent reasoning.", { size: 9.5, gap: 4 });
  labeledLine("Developing —", "Some reasoning, but vague or thin on evidence and alternative views.", { size: 9.5, gap: 4 });
  labeledLine("Proficient —", "Clear reasoning grounded in the essay; engages with challenges.", { size: 9.5, gap: 4 });
  labeledLine("Advanced —", "Nuanced, self-aware thinking that weighs evidence and counter-arguments.", { size: 9.5, gap: 4 });

  // ---- footer on every page ----
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(139, 136, 173);
    doc.text(
      "AI-generated — meant to support a teacher's judgement, not replace it.",
      margin,
      pageH - 24
    );
    doc.text(`Page ${p} of ${pages}`, pageW - margin, pageH - 24, { align: "right" });
  }

  const safeTopic = topic.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").toLowerCase();
  doc.save(`thinkpiece-report-${safeTopic || "essay"}.pdf`);
}
