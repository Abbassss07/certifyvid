import { YoutubeTranscript } from "youtube-transcript";
import { RULES } from "./rules";

export interface VideoMeta {
  videoId: string;
  title: string;
  author: string;
  durationSeconds: number;
  thumbnail: string;
  isLive: boolean;
}

export interface TranscriptSegment {
  text: string;
  offset: number;
  duration: number;
}

export function extractVideoId(input: string): string | null {
  const value = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "");
  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0];
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const v = url.searchParams.get("v");
    if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
    const parts = url.pathname.split("/").filter(Boolean);
    if (
      (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") &&
      parts[1] &&
      /^[A-Za-z0-9_-]{11}$/.test(parts[1])
    ) {
      return parts[1];
    }
  }
  return null;
}

function parsePlayerResponse(html: string): Record<string, unknown> | null {
  const marker = "ytInitialPlayerResponse = ";
  const start = html.indexOf(marker);
  if (start === -1) return null;
  const jsonStart = start + marker.length;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = jsonStart; i < html.length; i++) {
    const ch = html[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(jsonStart, i + 1)) as Record<
            string,
            unknown
          >;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function parseISO8601Duration(iso: string): number {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const h = Number(match[1] ?? 0);
  const m = Number(match[2] ?? 0);
  const s = Number(match[3] ?? 0);
  return h * 3600 + m * 60 + s;
}

/**
 * Official YouTube Data API v3 lookup. This is the reliable path: the
 * watch-page scrape below is sometimes blocked by YouTube bot checks
 * ("Sign in to confirm you're not a bot"), which return no video details.
 * Needs YOUTUBE_API_KEY. Returns null when the key is missing or the
 * video is not found.
 */
async function fetchVideoMetaFromDataApi(videoId: string): Promise<VideoMeta | null> {
  const key = process.env.YOUTUBE_API_KEY?.trim();
  if (!key) return null;
  try {
    const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,status&id=${encodeURIComponent(videoId)}&key=${encodeURIComponent(key)}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      items?: {
        snippet?: { title?: string; channelTitle?: string; liveBroadcastContent?: string };
        contentDetails?: { duration?: string };
        status?: { privacyStatus?: string };
      }[];
    };
    const item = data.items?.[0];
    if (!item?.snippet?.title) return null;
    return {
      videoId,
      title: item.snippet.title,
      author: item.snippet.channelTitle ?? "Unknown creator",
      durationSeconds: parseISO8601Duration(item.contentDetails?.duration ?? ""),
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      isLive: item.snippet.liveBroadcastContent === "live",
    };
  } catch {
    return null;
  }
}

/**
 * Fetch video metadata without an API key, from the public watch page and
 * the oEmbed endpoint. Returns null when the video cannot be read.
 */
export async function fetchVideoMeta(videoId: string): Promise<VideoMeta | null> {
  const fromApi = await fetchVideoMetaFromDataApi(videoId);
  if (fromApi) return fromApi;
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  try {
    const res = await fetch(watchUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      // No Next.js data cache: watch pages are over the 2MB cache limit.
      cache: "no-store",
    });
    if (res.ok) {
      const html = await res.text();
      const player = parsePlayerResponse(html);
      const details = player?.videoDetails as
        | {
            title?: string;
            author?: string;
            lengthSeconds?: string;
            isLiveContent?: boolean;
          }
        | undefined;
      if (details?.title) {
        return {
          videoId,
          title: details.title,
          author: details.author ?? "Unknown creator",
          durationSeconds: Number(details.lengthSeconds ?? 0),
          thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          isLive: Boolean(details.isLiveContent),
        };
      }
    }
  } catch {
    // Fall through to oEmbed.
  }
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`,
      { next: { revalidate: 3600 } },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { title?: string; author_name?: string };
    if (!data.title) return null;
    return {
      videoId,
      title: data.title,
      author: data.author_name ?? "Unknown creator",
      durationSeconds: 0,
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      isLive: false,
    };
  } catch {
    return null;
  }
}

export function checkEligibility(meta: VideoMeta): string | null {
  if (meta.isLive) return "Live streams are not eligible. Use a recorded video.";
  if (!meta.durationSeconds) {
    return "Could not read this video length. Check the link and try again, or try a different video.";
  }
  if (meta.durationSeconds < RULES.minVideoSeconds) {
    return `This video is too short. Videos must be at least ${RULES.minVideoSeconds / 60} minutes long.`;
  }
  if (meta.durationSeconds > RULES.maxVideoSeconds) {
    return "This video is too long. Videos must be 6 hours or less.";
  }
  return null;
}

type SupadataSegment = {
  text?: string;
  offset?: number;
  duration?: number;
  lang?: string;
};

type SupadataResponse = {
  content?: SupadataSegment[];
  jobId?: string;
};

function normalizeSupadataSegments(
  content: SupadataSegment[] | undefined,
): TranscriptSegment[] | null {
  if (!Array.isArray(content) || content.length === 0) return null;
  const segments = content
    .map((s) => ({
      text: (s.text ?? "").replace(/\s+/g, " ").trim(),
      offset: Math.floor((s.offset ?? 0) / 1000),
      duration: Math.floor((s.duration ?? 0) / 1000),
    }))
    .filter((s) => s.text.length > 0);
  return segments.length > 0 ? segments : null;
}

/**
 * Hosted transcript source (Supadata). YouTube blocks caption requests
 * from Vercel/AWS datacenter IPs, so the local youtube-transcript
 * library works in dev but returns nothing in production. Supadata
 * fetches the captions on its own network and returns them over HTTPS.
 * Uses mode=native only: native captions cost 1 credit per transcript
 * on the free plan (100/month). The auto/generate fallback would
 * transcribe audio with AI at 2 credits per minute and burn the free
 * allowance on one long video, so it is never used here.
 * Returns null when the key is missing or Supadata fails, so the
 * caller can fall back to the local library.
 */
async function fetchTranscriptFromSupadata(
  videoId: string,
): Promise<TranscriptSegment[] | null> {
  const key = process.env.SUPADATA_API_KEY?.trim();
  if (!key) return null;
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  const headers = { "x-api-key": key };
  try {
    let res = await fetch(
      `https://api.supadata.ai/v1/transcript?url=${encodeURIComponent(watchUrl)}&lang=en&mode=native`,
      { headers, cache: "no-store" },
    );
    if (!res.ok) return null;
    let data = (await res.json()) as SupadataResponse;
    // Long videos may be processed async: poll the job until content
    // arrives. At most 10 polls, 2 seconds apart.
    for (let i = 0; i < 10 && data.jobId && !data.content; i++) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      res = await fetch(
        `https://api.supadata.ai/v1/transcript/${data.jobId}`,
        { headers, cache: "no-store" },
      );
      if (!res.ok) return null;
      data = (await res.json()) as SupadataResponse;
    }
    return normalizeSupadataSegments(data.content);
  } catch {
    return null;
  }
}

export async function fetchTranscript(
  videoId: string,
): Promise<TranscriptSegment[] | null> {
  const fromSupadata = await fetchTranscriptFromSupadata(videoId);
  if (fromSupadata) return fromSupadata;
  try {
    const raw = await YoutubeTranscript.fetchTranscript(videoId);
    if (!raw || raw.length === 0) return null;
    return raw.map((s) => ({
      text: s.text.replace(/\s+/g, " ").trim(),
      offset: Math.floor(s.offset / 1000),
      duration: Math.floor(s.duration / 1000),
    }));
  } catch {
    return null;
  }
}

export function transcriptToText(segments: TranscriptSegment[]): string {
  return segments.map((s) => `[${s.offset}] ${s.text}`).join(" ");
}
