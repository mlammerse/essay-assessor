import { z } from "zod";
import { BLOOM_LEVELS } from "./ai";

// ---- Question generation ----

export const questionSchema = z.object({
  id: z.string().describe("Stable kebab-case identifier, e.g. 'q1'."),
  bloomLevel: z
    .enum(BLOOM_LEVELS)
    .describe("Which Bloom's Taxonomy level this question targets."),
  question: z
    .string()
    .describe(
      "The critical-thinking question, addressed to the student in plain Year 8–10 English."
    ),
  rationale: z
    .string()
    .describe(
      "One short sentence for the teacher: what understanding this question is checking."
    ),
});

export const questionsResponseSchema = z.object({
  topic: z
    .string()
    .describe("A 3–6 word label for what the essay is about."),
  questions: z
    .array(questionSchema)
    .min(4)
    .max(5)
    .describe("Four to five questions, mostly at the analyze/evaluate/create levels."),
});

export type Question = z.infer<typeof questionSchema>;
export type QuestionsResponse = z.infer<typeof questionsResponseSchema>;

// ---- Answer evaluation ----

export const perQuestionFeedbackSchema = z.object({
  questionId: z.string(),
  score: z
    .number()
    .min(0)
    .max(5)
    .describe("0–5: how well the answer demonstrates the targeted understanding."),
  feedback: z
    .string()
    .describe(
      "Warm, specific, constructive feedback addressed to the student. 1–3 sentences."
    ),
});

export const evaluationResponseSchema = z.object({
  understandingLevel: z
    .enum(["Emerging", "Developing", "Proficient", "Advanced"])
    .describe("Overall judgement of the student's demonstrated understanding."),
  overallScore: z
    .number()
    .min(0)
    .max(100)
    .describe("Overall percentage across all answered questions."),
  summary: z
    .string()
    .describe("2–3 sentence overall summary addressed to the student."),
  strengths: z.array(z.string()).describe("2–3 specific things the student did well."),
  nextSteps: z
    .array(z.string())
    .describe("2–3 concrete, actionable suggestions to deepen their thinking."),
  perQuestion: z.array(perQuestionFeedbackSchema),
});

export type EvaluationResponse = z.infer<typeof evaluationResponseSchema>;
