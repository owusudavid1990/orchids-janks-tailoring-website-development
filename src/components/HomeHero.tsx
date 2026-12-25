"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Pause, Play } from "lucide-react";

const AUTO_MS = 7000;
const SLIDE_COUNT = 3;
const SLIDE_LABELS = [
  "Show eveningwear look",
  "Show formal look",
  "Show tailoring in motion",
] as const;

export function HomeHero() {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [videoPaused, setVideoPaused] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const goTo = useCallback((index: number) => {
    setSlide((index + SLIDE_COUNT) % SLIDE_COUNT);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") goTo(slide + 1);
      if (event.key === "ArrowLeft") goTo(slide - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, slide]);

  useEffect(() => {
    if (reduceMotion || paused) return;
    const timer = window.setTimeout(() => goTo(slide + 1), AUTO_MS);
    return () => window.clearTimeout(timer);
  }, [goTo, paused, reduceMotion, slide]);

  useEffect(() => {
    if (slide !== 2) {
      setVideoPaused(false);
      setVideoPlaying(false);
    }
  }, [slide]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (slide !== 2 || reduceMotion || videoPaused) {
      video.pause();
      setVideoPlaying(false);
      return;
    }
    const play = video.play();
    if (play) {
      play.then(() => setVideoPlaying(true)).catch(() => {
        setVideoPaused(true);
        setVideoPlaying(false);
      });
    }
  }, [reduceMotion, slide, videoPaused]);

  const toggleVideo = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      setVideoPaused(false);
      video.play().then(() => setVideoPlaying(true)).catch(() => {
        setVideoPaused(true);
        setVideoPlaying(false);
      });
    } else {
      video.pause();
      setVideoPaused(true);
      setVideoPlaying(false);
    }
  };

  return (
    <section
      className="relative w-full overflow-hidden bg-[#0B241A] pt-20 xl:pt-28"
      aria-roledescription="carousel"
      aria-label="JANKS Tailoring hero"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={(event) => {
        touchStartX.current = event.changedTouches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (touchStartX.current == null) return;
        const delta = event.changedTouches[0].clientX - touchStartX.current;
        if (delta > 40) goTo(slide - 1);
        if (delta < -40) goTo(slide + 1);
        touchStartX.current = null;
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        {slide === 0 ? (
          <motion.div
            key="emerald"
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.8, ease: "easeInOut" }}
            className="relative w-full aspect-[2880/1640]"
          >
            <h1 className="sr-only">JANKS Tailoring. Dress for the most wonderful day of the year.</h1>
            <Image
              src="/site/hero-emerald-2027.webp"
              alt="The Christmas Edit: burgundy velvet dinner jacket on a wooden mannequin"
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
            {/* Sits under the baked-in subtitle, clear of the writings and the mannequin. */}
            <Link
              href="/book"
              className="absolute left-[5.5%] bottom-[7%] z-10 hidden sm:inline-flex items-center gap-3 bg-[#F7F1E4] text-[#0B241A] text-[11px] tracking-[0.22em] uppercase px-6 py-3.5 hover:bg-[#C6A15B] transition-colors duration-300"
            >
              Book a consultation
              <ArrowRight size={13} />
            </Link>
          </motion.div>
        ) : slide === 1 ? (
          <motion.div
            key="ivory"
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.8, ease: "easeInOut" }}
            className="grid w-full lg:grid-cols-2 lg:min-h-[calc(100svh-7rem)]"
          >
            <div className="relative order-1 lg:order-2 aspect-[4/5] lg:aspect-auto lg:min-h-[calc(100svh-7rem)]">
              <Image
                src="/site/hero-ivory-tuxedo-2027.webp"
                alt="Gentleman in an ivory tuxedo jacket and black bow tie on a white staircase"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-[50%_82%]"
              />
            </div>
            <div className="relative order-2 lg:order-1 flex items-center overflow-hidden px-6 sm:px-10 lg:px-16 py-12 lg:py-20">
              <Image
                src="/site/hero-sewing-needle.webp"
                alt=""
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-[22%_62%] lg:object-[18%_58%]"
              />
              <div
                className="absolute inset-0 bg-[linear-gradient(100deg,rgba(11,36,26,0.82)_0%,rgba(11,36,26,0.76)_46%,rgba(11,36,26,0.72)_100%)]"
                aria-hidden
              />
              <div className="relative z-10 max-w-md">
                <p className="text-[11px] tracking-[0.28em] uppercase text-[#C6A15B] mb-5">JANKS Tailoring</p>
                <h1 className="font-cinzel text-4xl lg:text-5xl text-[#F7F1E4] leading-[1.08]">
                  Made for the moments ahead.
                </h1>
                <p className="text-[#F7F1E4]/80 text-sm mt-5 leading-relaxed">
                  Private made-to-measure tailoring in London.
                </p>
                <Link
                  href="/book"
                  className="mt-8 inline-flex items-center gap-3 bg-[#F7F1E4] text-[#0B241A] text-[11px] tracking-[0.22em] uppercase px-6 py-3.5 hover:bg-[#C6A15B] transition-colors duration-300"
                >
                  Book a consultation
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="motion"
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.8, ease: "easeInOut" }}
            className="grid w-full lg:grid-cols-2 lg:min-h-[calc(100svh-7rem)]"
          >
            <div className="relative order-1 lg:order-2 aspect-[4/5] max-h-[65vh] lg:max-h-none lg:aspect-auto lg:min-h-[calc(100svh-7rem)] bg-[#0B241A]">
              <video
                ref={videoRef}
                className="absolute inset-0 h-full w-full object-cover object-center"
                poster="/site/hero-video-2027-poster.webp"
                autoPlay={!reduceMotion && !videoPaused}
                muted
                loop
                playsInline
                preload="metadata"
                aria-label="JANKS Tailoring garments in motion"
                onPlay={() => setVideoPlaying(true)}
                onPause={() => setVideoPlaying(false)}
                onCanPlay={(event) => {
                  if (reduceMotion || videoPaused) return;
                  event.currentTarget.play().catch(() => {
                    setVideoPaused(true);
                    setVideoPlaying(false);
                  });
                }}
              >
                <source src="/site/hero-video-2027.mp4" type="video/mp4" />
              </video>
              <button
                type="button"
                onClick={toggleVideo}
                className="absolute right-3 bottom-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-[#F7F1E4]/25 bg-[#0B241A]/45 text-[#F7F1E4]/80 backdrop-blur-sm transition-colors hover:bg-[#0B241A]/70 hover:text-[#F7F1E4]"
                aria-label={videoPlaying ? "Pause video" : "Play video"}
              >
                {videoPlaying ? <Pause size={13} /> : <Play size={13} />}
              </button>
            </div>
            <div className="relative order-2 lg:order-1 flex items-center overflow-hidden px-6 sm:px-10 lg:px-16 py-12 lg:py-20">
              <Image
                src="/site/hero-sewing-needle.webp"
                alt=""
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-[22%_62%] lg:object-[18%_58%]"
              />
              <div
                className="absolute inset-0 bg-[linear-gradient(100deg,rgba(11,36,26,0.82)_0%,rgba(11,36,26,0.76)_46%,rgba(11,36,26,0.72)_100%)]"
                aria-hidden
              />
              <div className="relative z-10 max-w-md">
                <p className="text-[11px] tracking-[0.28em] uppercase text-[#C6A15B] mb-5">JANKS Tailoring</p>
                <h1 className="font-cinzel text-4xl lg:text-5xl text-[#F7F1E4] leading-[1.08]">
                  Tailoring in motion.
                </h1>
                <p className="text-[#F7F1E4]/80 text-sm mt-5 leading-relaxed">
                  A closer look at the cloth, the cut, and the finish.
                </p>
                <Link
                  href="/book"
                  className="mt-8 inline-flex items-center gap-3 bg-[#F7F1E4] text-[#0B241A] text-[11px] tracking-[0.22em] uppercase px-6 py-3.5 hover:bg-[#C6A15B] transition-colors duration-300"
                >
                  Book a consultation
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {slide === 0 && (
        <div className="sm:hidden px-5 pt-4 pb-2">
          <Link
            href="/book"
            className="inline-flex items-center gap-3 bg-[#F7F1E4] text-[#0B241A] text-[11px] tracking-[0.22em] uppercase px-5 py-3 hover:bg-[#C6A15B] transition-colors duration-300"
          >
            Book a consultation
            <ArrowRight size={13} />
          </Link>
        </div>
      )}

      <div className="flex justify-center items-center gap-4 py-3 sm:absolute sm:left-1/2 sm:bottom-4 sm:z-20 sm:-translate-x-1/2 sm:py-0">
        {SLIDE_LABELS.map((label, index) => (
          <button
            key={label}
            type="button"
            onClick={() => goTo(index)}
            aria-label={label}
            aria-current={slide === index}
            className="group flex items-center gap-2"
          >
            <span className={`text-[10px] tracking-[0.18em] ${slide === index ? "text-[#C6A15B]" : "text-[#F7F1E4]/55"}`}>
              0{index + 1}
            </span>
            <span className={`block h-px transition-all duration-500 ${slide === index ? "w-10 bg-[#C6A15B]" : "w-6 bg-[#F7F1E4]/35 group-hover:bg-[#F7F1E4]/70"}`} />
          </button>
        ))}
      </div>
    </section>
  );
}
