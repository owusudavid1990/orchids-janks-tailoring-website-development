import type { Metadata } from "next";

export const SITE_URL = "https://jankstailoring.com";
export const SHOP_URL = "https://shop.jankstailoring.com";
export const BRAND = "JANKS Tailoring";
export const LOGO_URL = `${SITE_URL}/janks-logo.webp`;
export const OG_IMAGE = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
  alt: "JANKS Tailoring — bespoke menswear, London",
} as const;

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

export const OFFICIAL_PROFILES = [
  SHOP_URL,
  "https://www.instagram.com/official_janks.tailoring",
  "https://www.facebook.com/profile.php?id=100054995383463",
  "https://www.tiktok.com/@janks.tailoring",
  "https://www.youtube.com/@jankstailoring",
  "https://www.pinterest.com/JanksTailoring/",
] as const;

export const GOOGLE_REVIEWS_URL = "https://www.google.com/search?q=JANKS+Tailoring";

export const HOME_TITLE = "JANKS Tailoring | Made-to-Measure Suits London";
export const HOME_DESCRIPTION =
  "JANKS Tailoring makes bespoke and made-to-measure suits in London. Wedding suits, groom suits and corporate tailoring. We travel to you within London and surrounding areas, or arrange a meeting point, and we deliver every order across the UK.";

const MONTHS: Record<string, string> = {
  January: "01",
  February: "02",
  March: "03",
  April: "04",
  May: "05",
  June: "06",
  July: "07",
  August: "08",
  September: "09",
  October: "10",
  November: "11",
  December: "12",
};

export function absoluteUrl(path: string) {
  if (!path || path === "/") return SITE_URL;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function shopProductUrl(handle: string) {
  return `${SHOP_URL}/products/${handle}`;
}

export function articleDatePublished(date: string) {
  const match = date.trim().match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (!match) return undefined;
  const month = MONTHS[match[1]];
  if (!month) return undefined;
  return `${match[2]}-${month}-01`;
}

export function pageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
}: {
  title: string;
  description: string;
  path: string;
  absoluteTitle?: boolean;
}): Metadata {
  const url = absoluteUrl(path);
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: BRAND,
      title,
      description,
      url,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [OG_IMAGE.url],
    },
  };
}

export function organizationJsonLd() {
  return {
    "@type": ["Organization", "ProfessionalService"],
    "@id": ORGANIZATION_ID,
    name: BRAND,
    legalName: "JANKS TAILORING LTD",
    identifier: {
      "@type": "PropertyValue",
      name: "Companies House number",
      value: "16870658",
    },
    url: SITE_URL,
    logo: LOGO_URL,
    image: `${SITE_URL}/og-image.jpg`,
    slogan: "Confidence In Gentility",
    telephone: "+447565533096",
    email: "jankstailoring@gmail.com",
    description:
      "Private, appointment-only tailoring in London. Bespoke suits, made-to-measure garments and kaftans. Custom Shirt — £85, as an add-on to your suit. We travel to you within London and surrounding areas, or arrange a meeting point. Every order is delivered.",
    address: {
      "@type": "PostalAddress",
      name: "Registered office",
      streetAddress: "3rd Floor, 86–90 Paul Street",
      addressLocality: "London",
      postalCode: "EC2A 4NE",
      addressCountry: "GB",
    },
    areaServed: [
      { "@type": "City", name: "London" },
      { "@type": "AdministrativeArea", name: "London and surrounding areas" },
    ],
    publicAccess: false,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: "+44 7565 533096",
      email: "jankstailoring@gmail.com",
      areaServed: "GB",
      availableLanguage: ["English"],
    },
    sameAs: [...OFFICIAL_PROFILES],
  };
}

export function websiteJsonLd() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: BRAND,
    url: SITE_URL,
    inLanguage: "en-GB",
    publisher: { "@id": ORGANIZATION_ID },
  };
}

export function sitewideJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [organizationJsonLd(), websiteJsonLd()],
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function serviceJsonLd({
  name,
  description,
  path,
  serviceType,
}: {
  name: string;
  description: string;
  path: string;
  serviceType: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    description,
    serviceType,
    url: absoluteUrl(path),
    provider: { "@id": ORGANIZATION_ID },
    areaServed: [
      { "@type": "City", name: "London" },
      { "@type": "AdministrativeArea", name: "London and surrounding areas" },
    ],
    brand: { "@type": "Brand", name: BRAND },
  };
}

export function articleJsonLd({
  title,
  excerpt,
  slug,
  heroImage,
  category,
  author,
  date,
}: {
  title: string;
  excerpt: string;
  slug: string;
  heroImage: string;
  category: string;
  author: string;
  date: string;
}) {
  const url = absoluteUrl(`/style-guide/${slug}`);
  const datePublished = articleDatePublished(date);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description: excerpt,
    image: `${SITE_URL}${heroImage}`,
    articleSection: category,
    author: { "@type": "Person", name: author },
    publisher: {
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      name: BRAND,
      logo: { "@type": "ImageObject", url: LOGO_URL },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    ...(datePublished ? { datePublished } : {}),
  };
}
