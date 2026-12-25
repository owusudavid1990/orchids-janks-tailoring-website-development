"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { ArrowRight } from "lucide-react";

const values = [
  { title: "Craftsmanship", desc: "Every stitch is placed with care, and every detail is considered." },
  { title: "Integrity", desc: "We use fine materials and explain the price before work begins." },
  { title: "Personal fit", desc: "No two bodies are alike, so no two suits should be either." },
  { title: "Lasting clothes", desc: "We make garments meant to last for years, not one season." },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-cream">
      <Navigation />

      <section className="relative min-h-[50vh] flex items-end overflow-hidden">
        <Image
          src="/site/about-tailor-at-work.webp"
          alt="Master tailor at work"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/30" />
        <div className="relative w-full max-w-7xl mx-auto px-6 lg:px-12 pb-16 lg:pb-20 pt-32">
          <span className="text-[11px] tracking-[0.3em] uppercase text-gold block mb-4">Our Story</span>
          <h1 className="font-cinzel text-4xl lg:text-6xl text-cream leading-[1.05] max-w-3xl">
            The tailor behind JANKS
          </h1>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 grid lg:grid-cols-2 gap-12 lg:gap-16 items-start">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-5 text-charcoal/75 text-sm leading-relaxed"
          >
            <p>
              JANKS Tailoring is a private tailoring practice for people who want careful work, a precise fit, and clothes that feel personal.
            </p>
            <p>
              Kwaku Nketiah Acheampong studied Fashion and Textiles at Kumasi Technical University, where he learned garment construction, pattern making, and design.
            </p>
            <p>
              He takes time to understand each client&apos;s taste, shape, and personality. For him, tailoring is about fit and confidence, not only cloth.
            </p>
            <p>
              Faith in God remains central for Kwaku. He attributes his resilience, opportunities, creativity, and milestones to God&apos;s grace.
            </p>
            <p>
              Kwaku moved to the United Kingdom as a refugee in 2022. He rebuilt his life in a new country and kept working toward the craft he had trained for.
            </p>
            <p>
              In the UK he worked with respected names in British tailoring, including Ozwald Boateng Studios and Anderson &amp; Sheppard on Savile Row. That work deepened his understanding of luxury menswear and fine tailoring technique.
            </p>
            <p>
              JANKS Tailoring brings together Ghanaian artistry, British refinement, and a focus on fit. Every measurement is taken with care. Every detail is considered.
            </p>
            <p className="italic text-charcoal">
              We are not merely making garments. We are creating Confidence In Gentility.
            </p>
          </motion.div>

          <div className="grid grid-cols-2 gap-4">
            <div className="relative aspect-[3/4] overflow-hidden">
              <Image
                src="/site/about-craftsmanship.webp"
                alt="Tailoring craftsmanship"
                fill
                sizes="(max-width: 1024px) 50vw, 25vw"
                className="object-cover"
              />
            </div>
            <div className="relative aspect-[3/4] overflow-hidden mt-8">
              <Image
                src="/site/about-suit-detail.webp"
                alt="Tailored suit detail"
                fill
                sizes="(max-width: 1024px) 50vw, 25vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24 bg-white">
        <div className="max-w-3xl mx-auto px-6 lg:px-12">
          <span className="text-[11px] tracking-[0.2em] uppercase text-charcoal/60 block mb-4">
            A personal view
          </span>
          <h2 className="font-cinzel text-2xl lg:text-3xl text-charcoal leading-tight mb-6">
            Heritage and modern dress
          </h2>
          <p className="text-charcoal/75 text-sm leading-relaxed mb-8">
            Kwaku&apos;s work is shaped by Ghanaian heritage and contemporary fashion. He wants clothes that honour craft, cloth, and identity, while still feeling current and easy to wear.
          </p>
          <div className="flex items-center gap-4">
            <div className="relative w-14 h-14 overflow-hidden bg-charcoal/5">
              <Image
                src="/site/kwaku-acheampong.webp"
                alt="Kwaku Acheampong"
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
            <div>
              <p className="font-cinzel text-charcoal text-sm">Kwaku Acheampong</p>
              <p className="text-charcoal/60 text-xs">Tailor</p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="max-w-3xl mx-auto px-6 lg:px-12">
          <span className="text-[11px] tracking-[0.2em] uppercase text-charcoal/60 block mb-4">
            Our values
          </span>
          <h2 className="font-cinzel text-2xl lg:text-3xl text-charcoal mb-8">
            What guides us
          </h2>
          <div className="space-y-6">
            {values.map((value, index) => (
              <div key={value.title} className="flex gap-4">
                <span className="text-charcoal/40 text-sm">0{index + 1}</span>
                <div>
                  <h3 className="font-cinzel text-base text-charcoal mb-1">{value.title}</h3>
                  <p className="text-charcoal/75 text-sm leading-relaxed">{value.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-20 bg-charcoal text-cream">
        <div className="max-w-3xl mx-auto px-6 lg:px-12 text-center">
          <h2 className="font-cinzel text-3xl text-cream mb-4">Book a consultation</h2>
          <p className="text-cream/75 text-sm mb-8">
            Start with a conversation. We travel to you or arrange a meeting point.
          </p>
          <Link
            href="/book"
            className="inline-flex items-center gap-3 text-[11px] tracking-[0.2em] uppercase text-charcoal bg-gold px-6 py-3 hover:bg-cream transition-colors"
          >
            Book a consultation
            <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      <Footer />
    </main>
  );
}
