import type { Metadata } from "next";
import { existsSync } from "node:fs";
import path from "node:path";
import HomeClient from "./HomeClient";
import { HOME_DESCRIPTION, HOME_TITLE, pageMetadata } from "@/lib/seo";

// The interactive homepage lives in HomeClient (a client component). This thin
// server wrapper exists so the homepage can export its own metadata and an
// explicit canonical URL, which a "use client" file cannot do.
export const metadata: Metadata = pageMetadata({
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  path: "/",
  absoluteTitle: true,
});

// Checked at build time: the hero video only renders if the file actually exists,
// so dropping public/hero-video.mp4 in and redeploying activates it without a 404 in between.
const HERO_VIDEO_URL = existsSync(path.join(process.cwd(), "public", "hero-video.mp4"))
  ? "/hero-video.mp4"
  : null;

export default function HomePage() {
  return <HomeClient heroVideo={HERO_VIDEO_URL} />;
}
