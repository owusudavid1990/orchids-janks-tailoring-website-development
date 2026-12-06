import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";

interface Params { params: Promise<{ path: string[] }> }

const ROOT = path.join(process.cwd(), "src/data/crm-images");
const TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

/** Style drawings stay off the public site. The request must already be an admin session. */
export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const parts = (await params).path;
  if (!parts?.length || parts.some((part) => part === "." || part === ".." || part.includes("\\"))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const file = path.resolve(ROOT, ...parts);
  if (!file.startsWith(ROOT + path.sep)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const type = TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream";
  const body = fs.readFileSync(file);
  return new NextResponse(body, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
