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
import { baoVeBangXacThuc } from "@/lib/guard";
import { traJson, docJson } from "@/lib/http";
import { loiKhongTimThay } from "@/lib/errors";
import { kiemTraDuLieu, pregenerateAudioSchema } from "@/lib/validation";
import { timTheoSlug } from "@/lib/mockStories";

const AUDIO_SERVICE_URL = process.env.NEXT_PUBLIC_AUDIO_SERVICE_URL ?? "http://localhost:3001";

export const POST = baoVeBangXacThuc<{ slug: string }>(
  async (req, { params }) => {
    const truyen = timTheoSlug(decodeURIComponent(params.slug));
    if (!truyen) throw loiKhongTimThay("Story does not exist");

    const input = kiemTraDuLieu(pregenerateAudioSchema, await docJson(req));
    const totalChapters = truyen.soChuong;

    // Every chapter after the one the admin just generated
    const remainingChapterNumbers: number[] = [];
    for (let n = input.afterChapter + 1; n <= totalChapters; n++) remainingChapterNumbers.push(n);

    const half = Math.ceil(remainingChapterNumbers.length / 2);
    const targetChapterNumbers =
      input.phase === "first" ? remainingChapterNumbers.slice(0, half) : remainingChapterNumbers.slice(half);

    if (targetChapterNumbers.length === 0) {
      return traJson({ queued: 0, chapters: [] });
    }

    const items = targetChapterNumbers.map((chapterNo) => {
      const chapterText =
        truyen.cacChuong?.[chapterNo - 1]?.noiDung ??
        truyen.noiDungChuongDau ??
        `Đây là đoạn văn mẫu của truyện ${truyen.tieuDe}, chương ${chapterNo}.`;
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

    return traJson({ queued: items.length, chapters: targetChapterNumbers });
  },
  { roles: ["ADMIN"] },
);
