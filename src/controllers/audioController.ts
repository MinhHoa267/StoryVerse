// Controller layer for /api/stories/:slug/audio/* :
//  - pregenerate (feature #8, Admin only): kicks off background AI-audio
//    generation for upcoming chapters.
//  - notify-ready (user-requested): the /listen page polls the (free)
//    audio-service /audio/check endpoint client-side and detects, by itself,
//    the moment a chapter's background-generated audio flips from
//    "generating" to "ready" — there is no server-side job queue in this demo
//    project to push that event, so the browser tells the server once it
//    notices, and the server turns that into a normal bell notification
//    (reusing the same notifications table/UI as everything else).
import { sendJson, readJson } from "@/lib/http";
import { notFoundError } from "@/lib/errors";
import { validateData, pregenerateAudioSchema, audioReadyNotifySchema } from "@/lib/validation";
import { findBySlug } from "@/lib/mockStories";
import { createNotification } from "@/lib/repositories/notifications";
import type { RouteArgs } from "@/lib/guard";

const AUDIO_SERVICE_URL = process.env.NEXT_PUBLIC_AUDIO_SERVICE_URL ?? "http://localhost:3001";

// POST /api/stories/:slug/audio/pregenerate
export async function pregenerateAudioController(req: Request, { params }: RouteArgs<{ slug: string }>) {
  const story = findBySlug(decodeURIComponent(params.slug));
  if (!story) throw notFoundError("Truyện không tồn tại");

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

// POST /api/stories/:slug/audio/notify-ready
export async function notifyAudioReadyController(req: Request, { params, auth }: RouteArgs<{ slug: string }>) {
  const story = findBySlug(decodeURIComponent(params.slug));
  if (!story) throw notFoundError("Truyện không tồn tại");

  const input = validateData(audioReadyNotifySchema, await readJson(req));

  await createNotification(
    auth.user.id,
    "audio_ready",
    `Audio chương ${input.chapterNo} của "${story.title}" đã tạo xong, nghe ngay!`,
    `/listen/${story.slug}?chapter=${input.chapterNo}`,
  );

  return sendJson({ ok: true });
}
