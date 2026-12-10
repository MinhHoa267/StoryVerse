// POST /api/community/upload-image (multipart/form-data, field "file") -> feature #12.
// Saves the image to public/uploads/posts/ and returns its public URL, which
// the client then includes as `imageUrl` when creating the post. The post
// itself still needs admin approval before the image is shown publicly —
// that's enforced by createPostSchema/posts.createPost (status starts "pending").
//
// Note: this stores files on local disk, which works for a single server /
// demo deployment. A multi-instance production deployment would need object
// storage (e.g. the same Cloudflare R2 pattern already used by audio-service).
import { randomUUID } from "node:crypto";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { baoVeBangXacThuc } from "@/lib/guard";
import { traJson } from "@/lib/http";
import { loiYeuCauSai } from "@/lib/errors";

const ALLOWED_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const POST = baoVeBangXacThuc(async (req) => {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw loiYeuCauSai("MISSING_FILE", "No file was uploaded");

  const ext = ALLOWED_TYPES[file.type];
  if (!ext) throw loiYeuCauSai("UNSUPPORTED_TYPE", "Only PNG, JPEG, WEBP or GIF images are allowed");
  if (file.size > MAX_SIZE_BYTES) throw loiYeuCauSai("FILE_TOO_LARGE", "Image must be 5MB or smaller");

  const fileName = `${randomUUID()}.${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads", "posts");
  await fs.mkdir(dir, { recursive: true });
  const bytes = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(path.join(dir, fileName), bytes);

  return traJson({ imageUrl: `/uploads/posts/${fileName}` }, 201);
});
