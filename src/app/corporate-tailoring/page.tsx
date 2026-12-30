import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { JsonLd } from "@/components/JsonLd";
import { RelatedLinks } from "@/components/RelatedLinks";
import { ArrowRight } from "lucide-react";
import { breadcrumbJsonLd, pageMetadata, serviceJsonLd } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Corporate Tailoring in London | JANKS Tailoring",
  description:
    "Corporate tailoring in London. Bespoke suits from £1,200, made-to-measure from £650. Custom Shirt — £85, as an add-on to your suit. We travel to you within London and surrounding areas, or arrange a meeting point, and we deliver every order across the UK.",
  path: "/corporate-tailoring",
});

const offerings = [
  {
    title: "Bespoke suit",
    price: "From £1,200",
    body: "A pattern drafted for you alone. A structured shoulder and a clean line through the chest, cut close enough to look deliberate and generous enough to work a full day in. Multiple fittings. Allow 8–12 weeks.",
  },
  {
    title: "Made-to-measure",
    price: "From £650",
    body: "An existing block adjusted to your measurements. Much of the character of bespoke, at a lower cost and with fewer fittings. Allow four to six weeks.",
  },
  {
    title: "Custom Shirt",
    price: "£85, as an add-on to your suit",
    body: "Custom Shirt — £85, as an add-on to your suit. Available only with a Bespoke or Made-to-Measure suit order.",
  },
];

export default function CorporateTailoringPage() {
  return (
    <main className="min-h-screen bg-cream dark:bg-black">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Corporate tailoring", path: "/corporate-tailoring" },
        ])}
      />
      <JsonLd
        data={serviceJsonLd({
          name: "Corporate tailoring in London",
          description:
            "Corporate tailoring from JANKS Tailoring. Bespoke and made-to-measure suits for work, by appointment in London.",
          path: "/corporate-tailoring",
          serviceType: "Corporate tailoring",
        })}
      />
      <Navigation />

      <section className="relative min-h-[70vh] flex items-end overflow-hidden">
        <Image
          src="/service-confidence-hero.jpg"
          alt="A tailored jacket by JANKS Tailoring"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/30" />
        <div className="relative w-full max-w-7xl mx-auto px-6 lg:px-12 pb-16 lg:pb-24">
          <span className="text-[11px] tracking-[0.3em] uppercase text-gold block mb-5">Work</span>
          <h1 className="font-cinzel text-4xl lg:text-6xl text-cream leading-[1.05] mb-8 max-w-4xl">
            Corporate Tailoring in London
          </h1>
          <p className="text-cream/70 max-w-xl leading-relaxed text-lg">
            For the rooms where you are read before you speak. Quiet cloth, considered proportion, and a fit taken from you — not from a size chart. We travel to you within London and surrounding areas, or arrange a meeting point, and we deliver every order across the UK.
          </p>
        </div>
      </section>

      <section className="py-20 lg:py-28">
        <div className="max-w-5xl mx-auto px-6 lg:px-12">
          <div className="divide-y divide-charcoal/10 dark:divide-white/10 border-y border-charcoal/10 dark:border-white/10">
            {offerings.map((item) => (
              <div key={item.title} className="grid md:grid-cols-[1fr_auto] gap-6 md:gap-12 py-8 lg:py-10">
                <div className="max-w-xl">
                  <h2 className="font-cinzel text-2xl lg:text-3xl text-charcoal dark:text-white mb-3">{item.title}</h2>
                  <p className="text-charcoal/70 dark:text-white/60 text-sm leading-relaxed">{item.body}</p>
                </div>
                <p className="font-cinzel text-xl text-gold md:text-right md:max-w-xs">{item.price}</p>
              </div>
            ))}
          </div>
          <p className="text-charcoal/50 dark:text-white/40 text-sm leading-relaxed mt-8 max-w-2xl">
            A 70% deposit is taken before work begins, with the balance due before the garment is delivered. Measurements include posture and proportion. Every order is delivered. Free UK delivery on orders of £50 and over.
          </p>
          <p className="text-charcoal/70 dark:text-white/60 text-sm leading-relaxed mt-4 max-w-2xl">
            20% off wedding and corporate tailoring on your first purchase only. This discount does not combine with other offers.
          </p>
        </div>
      </section>

      <section className="py-20 lg:py-28 bg-charcoal text-cream">
        <div className="max-w-3xl mx-auto px-6 lg:px-12">
          <h2 className="font-cinzel text-3xl lg:text-5xl leading-[1.1] mb-6">Appointment only</h2>
          <p className="text-cream/70 text-sm leading-relaxed mb-6">
            Book a private consultation. We travel to you within London and surrounding areas, or arrange a meeting point, and we deliver every order across the UK. Nothing is committed at the conversation. If you have a date to work to, tell us then and we will be straight about whether the timing is enough. Made-to-measure: 4–6 weeks. Bespoke: 8–12 weeks.
          </p>
          <p className="text-cream/50 text-sm leading-relaxed">
            Registered office: 3rd Floor, 86–90 Paul Street, London EC2A 4NE. We travel to you within London and surrounding areas, or arrange a meeting point. Phone +44 7565 533096. Email jankstailoring@gmail.com.
          </p>
          <div className="mt-12 flex flex-col sm:flex-row gap-4">
            <Link
              href="/book"
              className="inline-flex items-center justify-center gap-3 bg-gold text-charcoal text-xs leading-snug px-8 py-4 hover:bg-cream transition-colors"
            >
              Book a consultation
              <ArrowRight size={14} />
            </Link>
            <Link
              href="/services"
              className="inline-flex items-center justify-center gap-3 border border-cream/20 text-cream text-xs leading-snug px-8 py-4 hover:border-gold hover:text-gold transition-colors"
            >
              All services
              <ArrowRight size={14} />
            </Link>
            <Link
              href="/wedding-suits"
              className="inline-flex items-center justify-center gap-3 border border-cream/20 text-cream text-xs leading-snug px-8 py-4 hover:border-gold hover:text-gold transition-colors"
            >
              Wedding suits
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      <RelatedLinks current="/corporate-tailoring" />
      <Footer />
    </main>
  );
}
