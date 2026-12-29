import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const TYPES: Record<string, string> = {
  ".mp4": "video/mp4",
  ".jpg": "image/jpeg",
  ".vtt": "text/vtt",
};

export async function GET(_request: Request, context: { params: Promise<{ file: string }> }) {
  const { file } = await context.params;
  if (!/^[a-z0-9-]+\.(mp4|jpg|vtt)$/.test(file)) return new NextResponse("Not found", { status: 404 });
  const configured = process.env.MEDIA_ROOT ?? "../../data/media";
  const root = path.isAbsolute(configured) ? configured : path.resolve(process.cwd(), configured);
  try {
    const body = await readFile(path.join(root, file));
    return new NextResponse(body, {
      headers: {
        "content-type": TYPES[path.extname(file)] ?? "application/octet-stream",
        "cache-control": "public, max-age=60",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
