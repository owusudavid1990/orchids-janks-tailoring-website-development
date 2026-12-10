import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";

interface Params { params: Promise<{ path: string[] }> }

const ROOT = path.join(process.cwd(), "src/data/crm-illustrations");

/** JANKS drawings for the order pages. Not listed on the public site. */
export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const parts = (await params).path;
  if (!parts?.length || parts.some((part) => part === "." || part === ".." || part.includes("\\") || part === "manifest.json")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const file = path.resolve(ROOT, ...parts);
  if (!file.startsWith(ROOT + path.sep) || path.extname(file).toLowerCase() !== ".svg") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return new NextResponse(fs.readFileSync(file), {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
