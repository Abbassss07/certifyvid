import QRCode from "qrcode";

export interface VideoRow {
  id: string;
  youtube_id: string;
  title: string;
  creator: string;
  duration_seconds: number;
  transcript_status: string;
  created_by: string | null;
  created_at: string;
}

export interface QuestionRow {
  id: string;
  video_id: string;
  question: string;
  options: string[];
  correct_index: number;
  timestamp_seconds: number;
  explanation: string | null;
}

export interface AttemptRow {
  id: string;
  user_id: string;
  video_id: string;
  question_ids: string[];
  answers: Record<string, number>;
  question_started_at: string | null;
  current_index: number;
  status: string;
  score: number | null;
  started_at: string;
  finished_at: string | null;
  fail_reason: string | null;
}

export interface CertificateRow {
  id: string;
  verify_id: string;
  user_id: string;
  video_id: string;
  attempt_id: string;
  name: string;
  video_title: string;
  creator: string;
  score: number;
  total: number;
  issued_at: string;
}

export function makeVerifyId(): string {
  // 10 random characters from a 31-character alphabet (about 49 bits),
  // lengthened 2026-12-12 from 6 characters so the public verify
  // endpoint cannot be enumerated. Rejection sampling avoids modulo
  // bias. Old 6-character IDs remain valid via the pattern below.
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const limit = Math.floor(256 / alphabet.length) * alphabet.length;
  const chars: string[] = [];
  while (chars.length < 10) {
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    for (const b of bytes) {
      if (b < limit && chars.length < 10) chars.push(alphabet[b % alphabet.length]);
    }
  }
  return `CV-${chars.slice(0, 5).join("")}-${chars.slice(5).join("")}`;
}

export const VERIFY_ID_PATTERN = /^CV-(?:[A-Z0-9]{4}-[A-Z0-9]{2}|[A-Z0-9]{5}-[A-Z0-9]{5})$/;

export const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

export async function qrDataUrl(text: string): Promise<string> {
  try {
    return await QRCode.toDataURL(text, { margin: 1, width: 200 });
  } catch {
    return "";
  }
}

export function publicQuestion(q: QuestionRow): {
  id: string;
  question: string;
  options: string[];
} {
  // Deliberately no timestamp: it would point a second device straight
  // at the segment that contains the answer.
  return { id: q.id, question: q.question, options: q.options };
}
