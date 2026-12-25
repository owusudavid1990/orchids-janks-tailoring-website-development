"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

const LOOKS = [
  {
    id: "evening",
    index: "01",
    label: "New Year Eveningwear",
    src: "/site/hero-emerald-2027.webp",
    alt: "Burgundy velvet dinner jacket on a wooden mannequin against an emerald backdrop",
  },
  {
    id: "formal",
    index: "02",
    label: "2027 Weddings & Formal",
    src: "/site/hero-ivory-tuxedo-2027.webp",
    alt: "Gentleman in an ivory tuxedo jacket and black bow tie on a white staircase",
  },
] as const;

const OCCASIONS = [
  {
    id: "evening",
    label: "Evening & Black Tie",
    look: 0,
    note: "Evening and black-tie commissions usually take 4–6 weeks, with a private fitting in London.",
  },
  {
    id: "weddings",
    label: "2027 Weddings",
    look: 1,
    note: "Wedding suits for 2027 are made to measure and delivered. Allow 4–6 weeks.",
  },
  {
    id: "wardrobe",
    label: "New Year Wardrobe",
    look: 0,
    note: "Start 2027 with a suit, shirt, or full wardrobe cut for you. We travel to you or arrange a meeting point.",
  },
] as const;

const AUTO_MS = 8000;

export function HomeHero() {
  const [reduceMotion, setReduceMotion] = useState(false);
  const [lookIndex, setLookIndex] = useState(0);
  const [occasionId, setOccasionId] = useState<(typeof OCCASIONS)[number]["id"]>("evening");
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const look = LOOKS[lookIndex];
  const occasion = OCCASIONS.find((item) => item.id === occasionId) ?? OCCASIONS[0];

  const goToLook = useCallback((index: number, nextOccasion?: (typeof OCCASIONS)[number]["id"]) => {
    const safe = (index + LOOKS.length) % LOOKS.length;
    setLookIndex(safe);
    setProgress(0);
    if (nextOccasion) {
      setOccasionId(nextOccasion);
      return;
    }
    const matching = OCCASIONS.find((item) => item.look === safe);
    if (matching) setOccasionId(matching.id);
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
      if (event.key === "ArrowRight") goToLook(lookIndex + 1);
      if (event.key === "ArrowLeft") goToLook(lookIndex - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goToLook, lookIndex]);

  useEffect(() => {
    if (reduceMotion || paused) return;
    const started = Date.now();
    const timer = window.setInterval(() => {
      const next = Math.min(1, (Date.now() - started) / AUTO_MS);
      setProgress(next);
      if (next >= 1) goToLook(lookIndex + 1);
    }, 50);
    return () => window.clearInterval(timer);
  }, [goToLook, lookIndex, paused, reduceMotion]);

  return (
    <section
      className="relative bg-[#0b2a20] text-cream"
      aria-roledescription="carousel"
      aria-label="JANKS Tailoring hero"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(event) => {
        touchStartX.current = event.changedTouches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (touchStartX.current == null) return;
        const delta = event.changedTouches[0].clientX - touchStartX.current;
        if (delta > 40) goToLook(lookIndex - 1);
        if (delta < -40) goToLook(lookIndex + 1);
        touchStartX.current = null;
      }}
    >
      <div className="pt-20 xl:pt-28">
        <div className="relative h-[58svh] min-h-[320px] sm:h-[62svh] lg:h-[68svh]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={look.id}
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.65, ease: "easeInOut" }}
              className="absolute inset-0"
            >
              <Image
                src={look.src}
                alt={look.alt}
                fill
                priority
                sizes="100vw"
                className="object-contain object-center"
              />
            </motion.div>
          </AnimatePresence>

          {look.id === "evening" ? (
            <h1 className="sr-only">JANKS Tailoring. New Year 2027 eveningwear.</h1>
          ) : (
            <div className="absolute inset-y-0 left-0 z-10 hidden lg:flex items-center px-12 pointer-events-none">
              <div className="max-w-md bg-black/45 backdrop-blur-[2px] p-6 pointer-events-auto">
                <p className="text-[11px] tracking-[0.3em] uppercase text-gold mb-3">New Year 2027</p>
                <h1 className="font-cinzel text-5xl text-cream leading-[1.05]">
                  Dress for the weddings and evenings ahead
                </h1>
                <p className="text-cream/90 text-sm mt-3 leading-relaxed">
                  Ivory eveningwear, made for you. Book a private consultation and we will talk through cloth, fit, and timing.
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => goToLook(lookIndex - 1)}
            aria-label="Previous look"
            className="absolute left-2 lg:left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 border border-cream/25 bg-black/30 text-cream hover:bg-black/55 transition-colors"
          >
            <ChevronLeft size={18} className="mx-auto" />
          </button>
          <button
            type="button"
            onClick={() => goToLook(lookIndex + 1)}
            aria-label="Next look"
            className="absolute right-2 lg:right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 border border-cream/25 bg-black/30 text-cream hover:bg-black/55 transition-colors"
          >
            <ChevronRight size={18} className="mx-auto" />
          </button>
        </div>
      </div>

      {look.id === "formal" && (
        <div className="lg:hidden px-4 sm:px-6 pt-4">
          <p className="text-[11px] tracking-[0.3em] uppercase text-gold mb-2">New Year 2027</p>
          <h1 className="font-cinzel text-3xl text-cream leading-[1.05]">
            Dress for the weddings and evenings ahead
          </h1>
          <p className="text-cream/90 text-sm mt-3 leading-relaxed">
            Ivory eveningwear, made for you. Book a private consultation and we will talk through cloth, fit, and timing.
          </p>
        </div>
      )}

      <div className="border-t border-cream/10 bg-[#0b2a20]">
        <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-12 py-4 lg:py-5 pb-20 sm:pb-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-8">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Hero looks">
              {LOOKS.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={index === lookIndex}
                  onClick={() => goToLook(index)}
                  className={`px-3 py-2 text-[10px] sm:text-[11px] tracking-[0.16em] uppercase border transition-colors ${
                    index === lookIndex
                      ? "border-gold text-gold"
                      : "border-cream/20 text-cream/70 hover:border-cream/50 hover:text-cream"
                  }`}
                >
                  {item.index} · {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2" aria-label="2027 occasion quick selector">
              {OCCASIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goToLook(item.look, item.id)}
                  className={`px-3 py-2 text-[10px] tracking-[0.14em] uppercase transition-colors ${
                    occasionId === item.id ? "bg-gold text-charcoal" : "bg-cream/10 text-cream/80 hover:bg-cream/20"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <Link
              href={`/book?occasion=${occasion.id}`}
              className="inline-flex items-center justify-center gap-3 bg-cream text-charcoal text-[11px] tracking-[0.22em] uppercase px-6 py-3 hover:bg-gold transition-colors lg:ml-auto"
            >
              Book a consultation
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <p className="text-cream/80 text-sm leading-relaxed flex-1">{occasion.note}</p>
            <div className="flex items-center gap-3 min-w-[160px]" aria-hidden>
              <span className="text-[10px] tracking-[0.2em] uppercase text-cream/50">
                {look.index} / 02
              </span>
              <div className="flex-1 h-px bg-cream/20 overflow-hidden">
                <div
                  className="h-full bg-gold transition-[width] duration-75"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
