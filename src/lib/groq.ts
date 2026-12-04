import { GROQ_MODELS, RULES } from "./rules";

export interface GeneratedQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  timestampSeconds: number;
  explanation: string;
}

const SYSTEM_PROMPT = `You write exam questions from a video transcript. Rules:
- Write application-based multiple choice questions, not recall of trivia.
- Every question must be answerable from the transcript alone.
- 4 options per question, exactly one correct.
- Never use "all of the above" or "none of the above".
- Keep options similar in length so the answer is not obvious.
- Each question must include the transcript timestamp in seconds where the answer is covered.
- Return JSON only, no other text.`;

function buildPrompt(
  title: string,
  transcript: string,
  count: number,
): string {
  return `${SYSTEM_PROMPT}

Video title: ${title}

Transcript (timestamps are seconds into the video):
${transcript}

Return a JSON object exactly like this:
{"questions": [{"question": "...", "options": ["...", "...", "...", "..."], "correctIndex": 0, "timestampSeconds": 123, "explanation": "One sentence, grounded in the transcript."}, ...]}

Write ${count} questions.`;
}

function chunkTranscript(text: string, maxChars = 9000): string[] {
  if (text.length <= maxChars) return [text];
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + maxChars, text.length);
    if (end < text.length) {
      const cut = text.lastIndexOf(". ", end);
      if (cut > start + 2000) end = cut + 1;
    }
    chunks.push(text.slice(start, end));
    start = end;
  }
  return chunks;
}

function validateQuestions(raw: unknown): GeneratedQuestion[] {
  if (!raw || typeof raw !== "object") return [];
  const list = (raw as { questions?: unknown }).questions;
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: GeneratedQuestion[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const q = item as Record<string, unknown>;
    const question = typeof q.question === "string" ? q.question.trim() : "";
    const options = Array.isArray(q.options)
      ? q.options.filter((o): o is string => typeof o === "string").map((o) => o.trim())
      : [];
    const correctIndex = typeof q.correctIndex === "number" ? q.correctIndex : -1;
    const timestampSeconds =
      typeof q.timestampSeconds === "number" ? Math.max(0, Math.floor(q.timestampSeconds)) : 0;
    const explanation = typeof q.explanation === "string" ? q.explanation.trim() : "";
    if (question.length < 10 || options.length !== 4) continue;
    if (correctIndex < 0 || correctIndex > 3) continue;
    if (options.some((o) => o.length === 0)) continue;
    const lowered = question.toLowerCase();
    if (lowered.includes("all of the above") || lowered.includes("none of the above")) continue;
    if (options.some((o) => /all of the above|none of the above/i.test(o))) continue;
    if (seen.has(question)) continue;
    seen.add(question);
    out.push({ question, options, correctIndex, timestampSeconds, explanation });
  }
  return out;
}

async function callGroq(
  apiKey: string,
  model: string,
  prompt: string,
): Promise<GeneratedQuestion[]> {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ],
      temperature: 0.4,
      max_tokens: 6000,
      response_format: { type: "json_object" },
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Groq ${model} failed (${res.status}): ${body.slice(0, 200)}`);
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content ?? "";
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error(`Groq ${model} returned invalid JSON.`);
  }
  return validateQuestions(parsed);
}

/**
 * Generate questions for one video. Rotates through the free Groq models
 * until one returns enough valid questions. Returns the questions and the
 * model that produced them. Throws when every model fails.
 */
export async function generateQuestions(
  apiKey: string,
  title: string,
  transcript: string,
): Promise<{ questions: GeneratedQuestion[]; model: string }> {
  const chunks = chunkTranscript(transcript);
  const perChunk = Math.max(
    8,
    Math.ceil(RULES.questionsPerVideo / chunks.length),
  );
  const all: GeneratedQuestion[] = [];
  const errors: string[] = [];
  for (const chunk of chunks) {
    let done = false;
    for (const model of GROQ_MODELS) {
      try {
        const qs = await callGroq(
          apiKey,
          model,
          buildPrompt(title, chunk, perChunk),
        );
        if (qs.length > 0) {
          all.push(...qs);
          done = true;
          break;
        }
      } catch (err) {
        errors.push(err instanceof Error ? err.message : String(err));
      }
    }
    if (!done) {
      throw new Error(
        `Question generation failed for a transcript section. ${errors[errors.length - 1] ?? ""}`,
      );
    }
    if (all.length >= RULES.questionsPerVideo) break;
  }
  const unique = Array.from(
    new Map(all.map((q) => [q.question, q])).values(),
  );
  const modelUsed = GROQ_MODELS[0];
  return { questions: unique.slice(0, RULES.questionsPerVideo), model: modelUsed };
}

export function groqApiKey(): string | null {
  return process.env.GROQ_API_KEY?.trim() || null;
}
