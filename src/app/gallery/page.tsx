import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { GalleryGrid } from "@/components/GalleryGrid";
import { getGalleryPhotos } from "@/lib/gallery";
import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Gallery of Bespoke Suits & Client Work | JANKS Tailoring",
  description: "A gallery of JANKS Tailoring's bespoke garments and client moments.",
  path: "/gallery",
});

export default function GalleryPage() {
  const { photos, categories } = getGalleryPhotos();

  return (
    <main className="min-h-screen bg-cream dark:bg-black">
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Gallery", path: "/gallery" }])} />
      <Navigation />

      {/* Hero */}
      <section className="pt-32 pb-16 lg:pt-40 lg:pb-20 bg-charcoal">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <span className="text-[11px] tracking-[0.3em] uppercase text-cream/70 block mb-4">Portfolio</span>
          <h1 className="font-cinzel text-4xl lg:text-6xl text-cream mb-6 leading-tight">
            Gallery
          </h1>
          <p className="text-cream/75 text-sm leading-relaxed max-w-2xl">
            A closer look at the garments we make, from the cloth to the occasions they were made for.
          </p>
        </div>
      </section>

      {/* Gallery */}
      <section className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <GalleryGrid photos={photos} categories={categories} />
        </div>
      </section>

      <Footer />
    </main>
  );
}
