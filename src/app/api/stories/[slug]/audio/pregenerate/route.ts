// POST /api/stories/:slug/audio/pregenerate (Admin only) -> feature #8:
// "when admin generates AI audio for one chapter, silently generate the
// remaining chapters in the background — the first half right away, and the
// second half once the listener gets close to the end of what's already
// generated."
//
// This endpoint computes which chapters come after `afterChapter`, splits
// them into two halves, and fires the requested half off to audio-service's
// POST /audio/generate-batch (itself fire-and-forget on that side — see
// audio-service's AudioController). We don't await the generation here
// either: we just hand off the batch and return immediately.
import { withAuth } from "@/lib/guard";
import { sendJson, readJson } from "@/lib/http";
import { notFoundError } from "@/lib/errors";
import { validateData, pregenerateAudioSchema } from "@/lib/validation";
import { findBySlug } from "@/lib/mockStories";

const AUDIO_SERVICE_URL = process.env.NEXT_PUBLIC_AUDIO_SERVICE_URL ?? "http://localhost:3001";

export const POST = withAuth<{ slug: string }>(
  async (req, { params }) => {
    const truyen = findBySlug(decodeURIComponent(params.slug));
    if (!truyen) throw notFoundError("Story does not exist");

    const input = validateData(pregenerateAudioSchema, await readJson(req));
    const totalChapters = truyen.chapterCount;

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
        truyen.chapters?.[chapterNo - 1]?.content ??
        truyen.firstChapterContent ??
        `Đây là đoạn văn mẫu của truyện ${truyen.title}, chương ${chapterNo}.`;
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
  },
  { roles: ["ADMIN"] },
);
