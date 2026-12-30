"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { ArrowRight } from "lucide-react";

const categories = [
  {
    title: "Suits",
    description: "Bespoke and made-to-measure suits",
    image: "/suits-collection.webp",
    hoverImage: "/hero-suit-1.webp",
    shopifyLink: "/services",
    internal: true,
  },
  {
    title: "Shirts",
    description: "Custom Shirt — £85, as an add-on to your suit",
    image: "/hero-suit-3.webp",
    hoverImage: "/hero-suit-4.jpeg",
    shopifyLink: "/services",
    internal: true,
  },
  {
    title: "Trousers",
    description: "Bespoke and made-to-measure trousers",
    image: "/trousers-collection.jpeg",
    hoverImage: "/hero-suit-4.jpeg",
    shopifyLink: "/services",
    internal: true,
  },
  {
    title: "Neck Ties",
    description: "Ties, ready to ship",
    image: "/necktie-collection.webp",
    hoverImage: "/hero-suit-1.webp",
    shopifyLink: "/category/ties",
    internal: true,
  },
  {
    title: "Cufflinks",
    description: "Dress cufflinks",
    image: "/cufflink-collection.webp",
    hoverImage: "/hero-suit-1.webp",
    shopifyLink: "/category/cufflinks",
    internal: true,
  },
  {
    title: "Pocket Squares",
    description: "Ready to ship",
    image: "/pocket-square-collection.webp",
    hoverImage: "/pocket-square-collection.jpeg",
    shopifyLink: "/category/pocket-squares",
    internal: true,
  },
  {
    title: "Shirt Studs",
    description: "Ready to ship from the shop",
    image: "/shirt-studs-collection.jpg",
    hoverImage: "/shirt-studs-collection.jpg",
    shopifyLink: "https://shop.jankstailoring.com/collections/shirt-studs",
    internal: false,
  },
];

export default function CategoryPage() {
  return (
    <main className="min-h-screen bg-cream dark:bg-black">
      <Navigation />

      <section className="relative pt-32 pb-16 bg-charcoal overflow-hidden min-h-[280px]">
        <Image src="/site/category-hero.webp" alt="" fill sizes="100vw" className="object-cover opacity-40" />
        <div className="absolute inset-0 bg-charcoal/55" />
        <div className="relative max-w-7xl mx-auto px-6 lg:px-12">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <span className="text-[11px] tracking-[0.2em] uppercase text-gold font-semibold">
              The Collection
            </span>
            <h1 className="font-cinzel text-5xl lg:text-7xl text-white mt-4 leading-[1.05] drop-shadow-lg">
              Accessories and made-to-order clothes
            </h1>
            <p className="text-white mt-6 max-w-lg leading-relaxed drop-shadow-md">
              Ties, cufflinks, pocket squares and shirt studs are ready to ship. Suits and trousers are made to order. Custom Shirt — £85, as an add-on to your suit. Free UK delivery on orders of £50 and over.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-24 lg:py-32 bg-cream">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <h2 className="sr-only">Categories</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((category, index) => {
              const soon = (category as any).comingSoon;
              return (
                <motion.div
                  key={category.title}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  className={`group ${soon ? "cursor-default" : "cursor-pointer"} ${
                    category.title === "Shirt Studs" ? "lg:col-start-2" : ""
                  }`}
                >
                  <div className="relative aspect-[4/5] overflow-hidden bg-charcoal">
                    {/* Real link so search engines can follow it; covers the whole card. */}
                    {!soon && category.internal && (
                      <Link
                        href={category.shopifyLink}
                        aria-label={`View ${category.title}`}
                        className="absolute inset-0 z-20"
                      />
                    )}
                    {!soon && !category.internal && (
                      <a
                        href={category.shopifyLink}
                        aria-label={`View ${category.title}`}
                        className="absolute inset-0 z-20"
                      />
                    )}
                    <Image
                      src={category.image}
                      alt={category.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className={`object-cover transition-all duration-700 ${soon ? "brightness-50" : "group-hover:scale-105 group-hover:opacity-0"}`}
                    />
                    {!soon && (
                      <Image
                        src={category.hoverImage}
                        alt={`${category.title} alternate`}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-all duration-700 opacity-0 scale-105 group-hover:opacity-100 group-hover:scale-100"
                      />
                    )}
                    <div className={`absolute inset-0 ${soon ? "bg-charcoal/60" : "bg-charcoal/40 group-hover:bg-charcoal/20 transition-colors duration-500"}`} />

                    {soon ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                        <span className="text-[10px] tracking-[0.35em] uppercase text-gold border border-gold/40 px-4 py-1.5 mb-4">Coming Soon</span>
                        <h3 className="font-cinzel text-2xl text-white drop-shadow-md">{category.title}</h3>
                        <p className="text-white/50 text-sm mt-2 leading-relaxed max-w-[200px]">{category.description}</p>
                      </div>
                    ) : (
                      <div className="absolute inset-0 flex flex-col justify-end p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-cinzel text-2xl text-white group-hover:text-gold transition-colors duration-300 drop-shadow-md">
                              {category.title}
                            </h3>
                            <p className="text-white/90 text-sm mt-2 leading-relaxed drop-shadow-sm">
                              {category.description}
                            </p>
                          </div>
                          <ArrowRight className="text-white/80 group-hover:text-gold transition-colors duration-300" size={20} />
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

        </div>
      </section>

      <Footer />
    </main>
  );
}
