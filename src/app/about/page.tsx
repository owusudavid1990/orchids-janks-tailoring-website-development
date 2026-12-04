"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { ArrowRight } from "lucide-react";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-cream dark:bg-black">
      <Navigation />

      <section className="min-h-screen">
          <div className="px-6 lg:px-16 xl:px-24 py-20 lg:py-32 lg:pt-40 max-w-5xl mx-auto text-justify">
              <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}>

                <span className="text-[11px] tracking-[0.2em] uppercase text-charcoal/40 dark:text-white/40 block mb-4">
                  Our Story
                </span>
                <h1 className="font-cinzel text-4xl lg:text-5xl text-charcoal dark:text-white leading-[1.1] mb-8">
                  The Art of Tailoring
                </h1>

                {/* First image floated left */}
                <div className="float-left mr-6 mb-4 w-full sm:w-[45%] lg:w-[40%] relative overflow-hidden">
                  <Image
                src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/render/image/public/project-uploads/66a35657-54dd-40fc-bc1c-b2be802f78da/CC426A62-0ED1-4931-AABA-FA1F23442D3D-resized-1768952044593.jpeg?width=8000&height=8000&resize=contain"
                alt="Master tailor at work"
                width={600}
                height={750}
                className="object-cover w-full h-auto"
                priority />
                </div>

                <p className="text-charcoal/50 dark:text-white/50 leading-relaxed text-sm mb-6">
                  JANKS Tailoring is a private tailoring practice for people who want craftsmanship, precision, and attention to detail.
                </p>
                <p className="text-charcoal/50 dark:text-white/50 leading-relaxed text-sm mb-6">
                  Kwaku Nketiah Acheampong studied Fashion &amp; Textiles at Kumasi Technical University, where he learned garment construction, pattern making, and design.
                </p>
                <p className="text-charcoal/50 dark:text-white/50 leading-relaxed text-sm mb-6">
                  JANKS Tailoring makes bespoke and made-to-measure garments. Clients associate JANKS Tailoring with precision, careful service, and garments that feel personal. Every stitch is placed with purpose, skill, and pride.
                </p>
                <p className="text-charcoal/50 dark:text-white/50 leading-relaxed text-sm mb-6">
                  JANKS Tailoring earned a loyal clientele not only because of the craftsmanship, but because of Kwaku&apos;s approach. He took the time to understand each client&apos;s tastes, shape, and personality. For him, tailoring wasn&apos;t just about fabric, it was about creating confidence. Clients returned repeatedly, trusting him with their most important garments, knowing that every piece would be crafted with thoughtfulness and integrity.
                </p>

                {/* Clear float before next section */}
                <div className="clear-both" />

                {/* Second image floated right */}
                <div className="float-right ml-6 mb-4 w-full sm:w-[45%] lg:w-[40%] relative overflow-hidden">
                  <Image
                src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/render/image/public/project-uploads/66a35657-54dd-40fc-bc1c-b2be802f78da/IMG_3709-resized-1768953591227.jpeg?width=8000&height=8000&resize=contain"
                alt="Tailoring craftsmanship"
                width={600}
                height={750}
                className="object-cover w-full h-auto" />
                </div>

                <p className="text-charcoal/50 dark:text-white/50 leading-relaxed text-sm mb-6">
                  Faith in God remains central for Kwaku. He attributes his resilience, opportunities, creativity, and milestones to God&apos;s grace. Faith continues to guide his work.
                </p>
                <p className="text-charcoal/50 dark:text-white/50 leading-relaxed text-sm mb-6">
                  Kwaku migrated to the United Kingdom as a refugee in 2022 and despite considerable challenges associated with rebuilding his life in a new country, he remained committed to pursuing his long&#8209;held dreams. Navigating unfamiliar systems, adapting to cultural and social differences, and overcoming setbacks that would have discouraged many, he has consistently demonstrated remarkable determination and resilience. His journey reflects not only his personal strength but also his unwavering belief in his aspirations, which continue to motivate him as he strives for a brighter and more stable future.
                </p>
                <p className="text-charcoal/50 dark:text-white/50 leading-relaxed text-sm mb-6">
                  His journey in the United Kingdom took him to some of the most respected names in British tailoring, including Ozwald Boateng Studios and Anderson &amp; Sheppard on Savile Row. These experiences deepened his understanding of luxury menswear, enhanced his mastery of intricate tailoring techniques, and strengthened his commitment to excellence.
                </p>

                {/* Clear float before next section */}
                <div className="clear-both" />

                {/* Third and fourth images floated left */}
                <div className="float-left mr-6 mb-4 w-full sm:w-[45%] lg:w-[40%] space-y-4">
                  <div className="relative overflow-hidden aspect-square">
                    <Image
                  src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/render/image/public/project-uploads/66a35657-54dd-40fc-bc1c-b2be802f78da/IMG_2452-resized-1768955079152.jpeg?width=8000&height=8000&resize=contain"
                  alt="Tailored suit detail"
                  fill
                  className="object-cover" />
                  </div>

                </div>

                <p className="text-charcoal/50 dark:text-white/50 leading-relaxed text-sm mb-6">
                  These experiences, with his faith, determination, and commitment to excellence, shape JANKS Tailoring. The practice brings together Ghanaian artistry, British refinement, and a dedication to fit. Every garment tells a story. Every measurement is taken with intention. Every detail is considered.
                </p>
                <p className="text-charcoal/50 dark:text-white/50 leading-relaxed text-sm mb-6">
                  Today, JANKS Tailoring is more than a tailoring service. It is the embodiment of a journey shaped by craftsmanship, culture, and the belief that God guides every step. JANKS Tailoring continues to evolve, but its core belief remains unchanged:
                </p>
                <p className="text-charcoal/50 dark:text-white/50 leading-relaxed text-sm italic font-medium mb-6">
                  We are not merely crafting garments, we are creating Confidence In Gentility.
                </p>

                {/* Clear float */}
                <div className="clear-both" />
              </motion.div>

              <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-20 lg:mt-28 max-w-lg">

                <span className="text-[11px] tracking-[0.2em] uppercase text-charcoal/40 dark:text-white/40 block mb-4">
                  A Personal Journey
                </span>
                <h2 className="font-cinzel text-2xl lg:text-3xl text-charcoal dark:text-white leading-[1.15] mb-6 lg:!w-[862px] lg:!h-[34px]">
                  Where tradition meets innovation
                </h2>
                <p className="text-charcoal/50 dark:text-white/50 leading-relaxed text-sm mb-8 text-justify lg:!w-[895px] lg:!h-[220px]">With Ghanaian roots and a deep appreciation for both African heritage and contemporary fashion, my creative vision is shaped by the stories, textures, and symbolism embedded within my culture. I aim to fuse the richness of African history with modern design principles to create fashion that feels both innovative and meaningful. My goal is to develop pieces that honour traditional influences such as African craftsmanship, fabrics, and motifs while presenting them through a fresh, contemporary lens. By blending these two worlds, I hope to produce work that not only stands out aesthetically, but also celebrates identity, heritage, and the evolving narrative of African creativity in global fashion.

            </p>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-charcoal/5 dark:bg-white/5 overflow-hidden">
                    <Image
                  src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/render/image/public/project-uploads/66a35657-54dd-40fc-bc1c-b2be802f78da/IMG_0366-1768955864528.png?width=8000&height=8000&resize=contain"
                  alt="Kwaku Acheampong"
                  width={56}
                  height={56}
                  className="object-cover w-full h-full" />

                  </div>
                  <div>
                    <p className="font-cinzel text-charcoal dark:text-white text-sm">Kwaku Acheampong</p>
                    <p className="text-charcoal/40 dark:text-white/40 text-xs">Tailor</p>
                  </div>
                </div>
              </motion.div>

            <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-20 lg:mt-28 max-w-lg">

              <span className="text-[11px] tracking-[0.2em] uppercase text-charcoal/40 dark:text-white/40 block mb-4">
                Our Values
              </span>
              <h2 className="font-cinzel text-2xl lg:text-3xl text-charcoal dark:text-white mb-8">
                What guides us
              </h2>
              <div className="space-y-6">
                {[
              { title: "Craftsmanship", desc: "Every stitch is placed with intention, every detail considered." },
              { title: "Integrity", desc: "We use only the finest materials and transparent pricing." },
              { title: "Personalization", desc: "No two bodies are alike; no two suits should be either." },
              { title: "Legacy", desc: "We create garments meant to last generations, not seasons." }].
              map((value, index) =>
              <div key={value.title} className="flex gap-4">
                    <span className="text-charcoal/20 dark:text-white/20 text-sm">0{index + 1}</span>
                    <div>
                      <h3 className="font-cinzel text-base text-charcoal dark:text-white mb-1">{value.title}</h3>
                      <p className="text-charcoal/50 dark:text-white/50 text-sm leading-relaxed">{value.desc}</p>
                    </div>
                  </div>
              )}
              </div>
            </motion.div>

            <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-20 lg:mt-28 pt-12 border-t border-charcoal/10 dark:border-white/10 max-w-lg">

              <h2 className="font-cinzel text-xl text-charcoal dark:text-white mb-4">
                Begin Your Journey
              </h2>
              <p className="text-charcoal/50 dark:text-white/50 text-sm mb-6">
                Experience the JANKS difference. Book a consultation and discover 
                what bespoke tailoring truly means.
              </p>
              <Link
              href="/book"
              className="inline-flex items-center gap-3 text-[11px] tracking-[0.2em] uppercase text-cream bg-charcoal dark:text-charcoal dark:bg-white px-6 py-3 hover:opacity-90 transition-opacity">

                Book Consultation
                <ArrowRight size={14} />
              </Link>
            </motion.div>
          </div>
        </section>

      <Footer />
    </main>);

}