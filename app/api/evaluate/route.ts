import { generateObject } from "ai";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { MODEL } from "@/lib/ai";
import { friendlyAiError } from "@/lib/errors";
import { evaluationResponseSchema } from "@/lib/schemas";

export const maxDuration = 60;

const SYSTEM = `You are an encouraging secondary-school English teacher giving feedback
to a student aged 13–16 on how well they understood and reasoned about their own essay.

You are given the essay, the critical-thinking questions that were asked, and the
student's answers. Assess the QUALITY OF THINKING shown in the answers — reasoning,
use of evidence from their essay, awareness of other viewpoints, and depth — not
grammar or spelling.

Be warm but honest. Reward genuine reasoning; gently flag answers that restate the
question, are vague, or miss the point. Address the student directly as "you".
Keep every piece of feedback concrete and tied to what they actually wrote.
If an answer is blank, score it 0 and say what a strong answer would have explored.`;

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { essay, questions, answers } = await req.json();

    if (!Array.isArray(questions) || typeof answers !== "object" || !answers) {
      return NextResponse.json({ error: "Malformed submission." }, { status: 400 });
    }

    const qa = questions
      .map((q: { id: string; question: string; bloomLevel: string }, i: number) => {
        const a = (answers as Record<string, string>)[q.id]?.trim() || "(no answer given)";
        return `Question ${i + 1} [${q.bloomLevel}]: ${q.question}\nStudent's answer: ${a}`;
      })
      .join("\n\n");

    const { object } = await generateObject({
      model: MODEL,
      schema: evaluationResponseSchema,
      system: SYSTEM,
      prompt: `The student's original essay:\n"""\n${String(essay).trim()}\n"""\n\nThe questions and the student's answers:\n\n${qa}`,
    });

    return NextResponse.json(object);
  } catch (err) {
    console.error("[/api/evaluate] failed:", err);
    return NextResponse.json({ error: friendlyAiError(err) }, { status: 500 });
  }
}
