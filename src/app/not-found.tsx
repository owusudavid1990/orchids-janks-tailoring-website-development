import Link from "next/link";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-cream">
      <Navigation />
      <section className="pt-40 pb-24 px-6 lg:px-12">
        <div className="max-w-2xl mx-auto text-center">
          <span className="text-[11px] tracking-[0.3em] uppercase text-gold block mb-4">Page not found</span>
          <h1 className="font-cinzel text-4xl lg:text-5xl text-charcoal mb-4">This page is not here</h1>
          <p className="text-charcoal/75 text-sm leading-relaxed mb-10">
            The link may be old, or the page may have moved. You can go home, book a consultation, or browse accessories.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center justify-center bg-charcoal text-cream text-[11px] tracking-[0.2em] uppercase px-7 py-3.5 hover:bg-gold hover:text-charcoal transition-colors"
            >
              Go to homepage
            </Link>
            <Link
              href="/book"
              className="inline-flex items-center justify-center border border-charcoal/20 text-charcoal text-[11px] tracking-[0.2em] uppercase px-7 py-3.5 hover:border-gold hover:text-gold transition-colors"
            >
              Book a consultation
            </Link>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
