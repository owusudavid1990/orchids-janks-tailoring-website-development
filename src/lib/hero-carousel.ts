/** Homepage hero carousel timing. Image slides keep the fixed timer; the film slide waits for the video. */

export const HERO_AUTO_MS = 7000;
export const HERO_SLIDE_COUNT = 4;
export const HERO_VIDEO_SLIDE = 3;
/** Known length of public/site/hero-video-2027.mp4, used until metadata reports duration. */
export const HERO_VIDEO_DURATION_MS = 31267;
export const HERO_VIDEO_ENDED_GRACE_MS = 4000;

export type HeroCarouselTimerInput = {
  slide: number;
  reduceMotion: boolean;
  carouselPaused: boolean;
  videoPaused: boolean;
  videoFailed: boolean;
  autoplayBlocked: boolean;
};

export function nextHeroSlide(slide: number): number {
  return (slide + 1) % HERO_SLIDE_COUNT;
}

export function isHeroVideoSlide(slide: number): boolean {
  return slide === HERO_VIDEO_SLIDE;
}

/**
 * Slides 1–3 auto-advance on the existing fixed timer.
 * Slide 4 does not, unless playback cannot finish (error or blocked autoplay).
 * A visitor pause on the video keeps the carousel on slide 4.
 */
export function shouldUseFixedSlideTimer(input: HeroCarouselTimerInput): boolean {
  if (input.reduceMotion || input.carouselPaused) return false;
  if (!isHeroVideoSlide(input.slide)) return true;
  if (input.videoPaused) return false;
  return input.videoFailed || input.autoplayBlocked;
}

export function shouldPlayHeroVideo(input: {
  slide: number;
  reduceMotion: boolean;
  videoPaused: boolean;
}): boolean {
  return isHeroVideoSlide(input.slide) && !input.reduceMotion && !input.videoPaused;
}

export function shouldAdvanceOnVideoEnded(input: {
  slide: number;
  reduceMotion: boolean;
}): boolean {
  return isHeroVideoSlide(input.slide) && !input.reduceMotion;
}

export function heroVideoProgress(currentTime: number, duration: number): number {
  if (!Number.isFinite(currentTime) || !Number.isFinite(duration) || duration <= 0) {
    return 0;
  }
  if (currentTime <= 0) return 0;
  return Math.min(1, currentTime / duration);
}

export function heroVideoSafetyMs(durationSeconds: number | null | undefined): number {
  const durationMs =
    typeof durationSeconds === "number" && Number.isFinite(durationSeconds) && durationSeconds > 0
      ? durationSeconds * 1000
      : HERO_VIDEO_DURATION_MS;
  return Math.ceil(durationMs) + HERO_VIDEO_ENDED_GRACE_MS;
}
