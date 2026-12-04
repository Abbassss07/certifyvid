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
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const pick = (n: number) =>
    Array.from({ length: n }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  return `CV-${pick(4)}-${pick(2)}`;
}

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
  timestamp_seconds: number;
} {
  return {
    id: q.id,
    question: q.question,
    options: q.options,
    timestamp_seconds: q.timestamp_seconds,
  };
}
