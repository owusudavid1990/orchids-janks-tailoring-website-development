import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  HERO_AUTO_MS,
  HERO_SLIDE_COUNT,
  HERO_VIDEO_SLIDE,
  heroVideoProgress,
  heroVideoSafetyMs,
  isHeroVideoSlide,
  nextHeroSlide,
  shouldAdvanceOnVideoEnded,
  shouldPlayHeroVideo,
  shouldUseFixedSlideTimer,
} from "./hero-carousel.ts";

const playingVideo = {
  slide: HERO_VIDEO_SLIDE,
  reduceMotion: false,
  carouselPaused: false,
  videoPaused: false,
  videoFailed: false,
  autoplayBlocked: false,
};

describe("homepage hero carousel advance rules", () => {
  it("keeps the existing fixed timer on image slides 1 and 2", () => {
    assert.equal(HERO_AUTO_MS, 7000);
    assert.equal(HERO_SLIDE_COUNT, 3);
    assert.equal(
      shouldUseFixedSlideTimer({ ...playingVideo, slide: 0 }),
      true,
    );
    assert.equal(
      shouldUseFixedSlideTimer({ ...playingVideo, slide: 1 }),
      true,
    );
    assert.equal(nextHeroSlide(0), 1);
    assert.equal(nextHeroSlide(1), 2);
  });

  it("does not auto-advance slide 3 on the fixed timer while the video can play", () => {
    assert.equal(isHeroVideoSlide(2), true);
    assert.equal(shouldUseFixedSlideTimer(playingVideo), false);
    assert.equal(shouldPlayHeroVideo({ slide: 2, reduceMotion: false, videoPaused: false }), true);
  });

  it("advances from slide 3 to slide 1 only after the video ended event", () => {
    assert.equal(shouldUseFixedSlideTimer(playingVideo), false);
    assert.equal(shouldAdvanceOnVideoEnded({ slide: 2, reduceMotion: false }), true);
    assert.equal(nextHeroSlide(2), 0);
    assert.equal(shouldAdvanceOnVideoEnded({ slide: 0, reduceMotion: false }), false);
    assert.equal(shouldAdvanceOnVideoEnded({ slide: 1, reduceMotion: false }), false);
  });

  it("stays on slide 3 while the visitor has paused the video", () => {
    assert.equal(
      shouldUseFixedSlideTimer({ ...playingVideo, videoPaused: true }),
      false,
    );
    assert.equal(shouldPlayHeroVideo({ slide: 2, reduceMotion: false, videoPaused: true }), false);
  });

  it("falls back to the fixed timer if the video errors or autoplay is blocked", () => {
    assert.equal(
      shouldUseFixedSlideTimer({ ...playingVideo, videoFailed: true }),
      true,
    );
    assert.equal(
      shouldUseFixedSlideTimer({ ...playingVideo, autoplayBlocked: true }),
      true,
    );
  });

  it("does not auto-advance when reduced motion is on or the carousel is paused", () => {
    assert.equal(
      shouldUseFixedSlideTimer({ ...playingVideo, slide: 0, reduceMotion: true }),
      false,
    );
    assert.equal(
      shouldUseFixedSlideTimer({ ...playingVideo, slide: 1, carouselPaused: true }),
      false,
    );
    assert.equal(shouldAdvanceOnVideoEnded({ slide: 2, reduceMotion: true }), false);
    assert.equal(shouldPlayHeroVideo({ slide: 2, reduceMotion: true, videoPaused: false }), false);
  });

  it("keeps the 03 hairline in sync with currentTime / duration", () => {
    assert.equal(heroVideoProgress(0, 31.266667), 0);
    assert.equal(heroVideoProgress(15.6333335, 31.266667), 0.5);
    assert.equal(heroVideoProgress(31.266667, 31.266667), 1);
    assert.equal(heroVideoProgress(40, 31.266667), 1);
    assert.equal(heroVideoProgress(10, 0), 0);
    assert.equal(heroVideoProgress(Number.NaN, 31), 0);
  });

  it("gives ended a grace window past the real video duration", () => {
    assert.ok(heroVideoSafetyMs(31.266667) > 31267);
    assert.equal(heroVideoSafetyMs(31.266667), Math.ceil(31.266667 * 1000) + 4000);
  });
});

describe("homepage hero video markup", () => {
  it("plays slide 3 through without looping and advances on ended", () => {
    const source = fs.readFileSync(
      path.join(import.meta.dirname, "../components/HomeHero.tsx"),
      "utf8",
    );
    assert.match(source, /onEnded=\{/);
    assert.match(source, /shouldAdvanceOnVideoEnded/);
    assert.match(source, /shouldUseFixedSlideTimer/);
    assert.match(source, /heroVideoProgress/);
    assert.equal(/\bloop\b/.test(source), false);
    assert.match(source, /video\.currentTime = 0/);
  });
});
