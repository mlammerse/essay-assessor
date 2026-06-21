// Tiny inline-emphasis parser for the AI feedback. The model emits markdown
// emphasis (e.g. *how* or **mechanism**); we treat both single- and double-
// asterisk spans as bold and render them in the UI and the PDF.

export type TextRun = { text: string; bold: boolean };

const EMPHASIS = /\*\*([^*]+)\*\*|\*([^*]+)\*/g;

export function parseEmphasis(input: string): TextRun[] {
  const runs: TextRun[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  EMPHASIS.lastIndex = 0;
  while ((m = EMPHASIS.exec(input)) !== null) {
    if (m.index > last) {
      runs.push({ text: input.slice(last, m.index), bold: false });
    }
    runs.push({ text: m[1] ?? m[2] ?? "", bold: true });
    last = m.index + m[0].length;
  }
  if (last < input.length) {
    runs.push({ text: input.slice(last), bold: false });
  }
  return runs;
}

// Plain text with the emphasis markers removed — for things that can't show
// formatting, like text sent to speech synthesis.
export function stripEmphasis(input: string): string {
  return parseEmphasis(input)
    .map((r) => r.text)
    .join("");
}
