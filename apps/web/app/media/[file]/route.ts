import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { isLocalDemo } from "@pulsedesk/core";
import { prisma } from "@pulsedesk/db";
import { getObject, storageConfigured } from "@pulsedesk/storage";
import { currentUser } from "@/lib/session";

const TYPES: Record<string, string> = {
  ".mp4": "video/mp4",
  ".jpg": "image/jpeg",
  ".vtt": "text/vtt",
};

export async function GET(_request: Request, context: { params: Promise<{ file: string }> }) {
  const { file } = await context.params;
  if (!/^[a-z0-9-]+\.(mp4|jpg|vtt)$/.test(file)) return new NextResponse("Not found", { status: 404 });
  const slug = file.replace(/\.(mp4|jpg|vtt)$/, "");
  const creative = await prisma.creative.findUnique({ where: { slug } });
  if (!creative) return new NextResponse("Not found", { status: 404 });
  if (creative.status !== "published") {
    const user = await currentUser();
    if (!user) return new NextResponse("Not found", { status: 404 });
  }

  if (storageConfigured()) {
    const stored = await getObject(file);
    if (stored) {
      return new NextResponse(new Uint8Array(stored.body), {
        headers: {
          "content-type": TYPES[path.extname(file)] ?? stored.contentType,
          "cache-control": creative.status === "published" ? "public, max-age=60" : "private, no-store",
        },
      });
    }
  }

  if (!isLocalDemo() && storageConfigured()) return new NextResponse("Not found", { status: 404 });

  const configured = process.env.MEDIA_ROOT ?? "../../data/media";
  const root = path.isAbsolute(configured) ? configured : path.resolve(process.cwd(), configured);
  try {
    const body = await readFile(path.join(root, file));
    return new NextResponse(new Uint8Array(body), {
      headers: {
        "content-type": TYPES[path.extname(file)] ?? "application/octet-stream",
        "cache-control": creative.status === "published" ? "public, max-age=60" : "private, no-store",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
