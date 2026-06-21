import { generateObject } from "ai";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { MODEL } from "@/lib/ai";
import { friendlyAiError } from "@/lib/errors";
import { questionsResponseSchema } from "@/lib/schemas";

export const maxDuration = 60;

const SYSTEM = `You are an experienced secondary-school English teacher who assesses
critical thinking, not spelling or grammar. You are given an essay written by a
student aged 13–16 (Years 8–10). Your job is to write questions that check whether
the student genuinely understands their own argument and can think critically about it.

Rules:
- Generate 4–5 questions.
- Anchor questions in the SPECIFIC content of THIS essay — name claims, examples,
  or word choices the student actually used. Never ask generic questions that could
  apply to any essay.
- Weight questions toward the higher Bloom's levels: analyze, evaluate, create.
  At most one lower-level (understand/apply) question.
- Use clear, encouraging language a 13–16 year old can read easily.
- Each question must be answerable from thinking about the essay, without research.`;

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { essay } = await req.json();

    if (typeof essay !== "string" || essay.trim().length < 50) {
      return NextResponse.json(
        { error: "Please paste an essay of at least a few sentences." },
        { status: 400 }
      );
    }

    const { object } = await generateObject({
      model: MODEL,
      schema: questionsResponseSchema,
      system: SYSTEM,
      prompt: `Here is the student's essay:\n\n"""\n${essay.trim()}\n"""`,
    });

    return NextResponse.json(object);
  } catch (err) {
    console.error("[/api/questions] failed:", err);
    return NextResponse.json({ error: friendlyAiError(err) }, { status: 500 });
  }
}
