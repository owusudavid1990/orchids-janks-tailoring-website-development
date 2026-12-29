import Link from "next/link";

const LINKS = [
  { href: "/services", label: "Services" },
  { href: "/wedding-suits", label: "Wedding suits" },
  { href: "/corporate-tailoring", label: "Corporate tailoring" },
  { href: "/fit-guide", label: "Fit guide" },
  { href: "/style-guide", label: "Style Academy" },
  { href: "/book", label: "Book a consultation" },
] as const;

export function RelatedLinks({
  current,
  dark = false,
}: {
  current: string;
  dark?: boolean;
}) {
  const items = LINKS.filter((link) => link.href !== current);
  const muted = dark ? "text-cream/45" : "text-charcoal/45 dark:text-white/45";
  const hover = dark ? "hover:text-cream" : "hover:text-charcoal dark:hover:text-white";

  return (
    <nav
      aria-label="Related pages"
      className={`max-w-7xl mx-auto px-6 lg:px-12 py-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-[11px] tracking-[0.18em] uppercase ${muted}`}
    >
      <span className={dark ? "text-cream/30" : "text-charcoal/30 dark:text-white/30"}>Also see</span>
      {items.map((link) => (
        <Link key={link.href} href={link.href} className={`${hover} transition-colors`}>
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
