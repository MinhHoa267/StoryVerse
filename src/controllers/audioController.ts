// Controller layer for /api/stories/:slug/audio/pregenerate (feature #8,
// Admin only): kicks off background AI-audio generation for upcoming chapters.
import { sendJson, readJson } from "@/lib/http";
import { notFoundError } from "@/lib/errors";
import { validateData, pregenerateAudioSchema } from "@/lib/validation";
import { findBySlug } from "@/lib/mockStories";
import type { RouteArgs } from "@/lib/guard";

const AUDIO_SERVICE_URL = process.env.NEXT_PUBLIC_AUDIO_SERVICE_URL ?? "http://localhost:3001";

// POST /api/stories/:slug/audio/pregenerate
export async function pregenerateAudioController(req: Request, { params }: RouteArgs<{ slug: string }>) {
  const story = findBySlug(decodeURIComponent(params.slug));
  if (!story) throw notFoundError("Story does not exist");

  const input = validateData(pregenerateAudioSchema, await readJson(req));
  const totalChapters = story.chapterCount;

  // Every chapter after the one the admin just generated
  const remainingChapterNumbers: number[] = [];
  for (let n = input.afterChapter + 1; n <= totalChapters; n++) remainingChapterNumbers.push(n);

  const half = Math.ceil(remainingChapterNumbers.length / 2);
  const targetChapterNumbers =
    input.phase === "first" ? remainingChapterNumbers.slice(0, half) : remainingChapterNumbers.slice(half);

  if (targetChapterNumbers.length === 0) {
    return sendJson({ queued: 0, chapters: [] });
  }

  const items = targetChapterNumbers.map((chapterNo) => {
    const chapterText =
      story.chapters?.[chapterNo - 1]?.content ??
      story.firstChapterContent ??
      `Đây là đoạn văn mẫu của truyện ${story.title}, chương ${chapterNo}.`;
    return { text: chapterText, voiceId: input.voiceId };
  });

  // Fire-and-forget: don't let a slow/unreachable audio-service block this response
  fetch(`${AUDIO_SERVICE_URL}/audio/generate-batch`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  }).catch((e) => {
    console.error("[pregenerate] failed to reach audio-service:", e);
  });

  return sendJson({ queued: items.length, chapters: targetChapterNumbers });
}
