import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BRAND,
  GOOGLE_REVIEWS_URL,
  HOME_TITLE,
  OFFICIAL_PROFILES,
  ORGANIZATION_ID,
  SHOP_URL,
  SITE_URL,
  articleDatePublished,
  articleJsonLd,
  breadcrumbJsonLd,
  organizationJsonLd,
  pageMetadata,
  serviceJsonLd,
  shopProductUrl,
  sitewideJsonLd,
  websiteJsonLd,
} from "./seo.ts";

describe("SEO identity", () => {
  it("starts the homepage title with the brand name", () => {
    assert.equal(HOME_TITLE.startsWith("JANKS Tailoring"), true);
    assert.equal(BRAND, "JANKS Tailoring");
  });

  it("lists the shop and every official profile in sameAs", () => {
    const sameAs = organizationJsonLd().sameAs;
    for (const url of OFFICIAL_PROFILES) {
      assert.equal(sameAs.includes(url), true, url);
    }
    assert.equal(sameAs.includes(SHOP_URL), true);
    assert.equal(sameAs.includes("https://www.youtube.com/@jankstailoring"), true);
  });

  it("uses a no-walk-in professional service, not a clothing store", () => {
    const org = organizationJsonLd();
    assert.deepEqual(org["@type"], ["Organization", "ProfessionalService"]);
    assert.equal(org.publicAccess, false);
    assert.equal(org.address.streetAddress, "3rd Floor, 86–90 Paul Street");
    assert.equal(org.slogan, "Confidence In Gentility");
    assert.equal(org.contactPoint.telephone, "+44 7565 533096");
    assert.equal(org.logo, "https://jankstailoring.com/janks-logo.webp");
    assert.deepEqual(org.areaServed, [
      { "@type": "City", name: "London" },
      { "@type": "AdministrativeArea", name: "London and surrounding areas" },
    ]);
  });

  it("connects the website publisher to the organization id", () => {
    assert.equal(websiteJsonLd().publisher["@id"], ORGANIZATION_ID);
    const graph = sitewideJsonLd()["@graph"];
    assert.equal(graph.length, 2);
  });

  it("points Google review search at JANKS Tailoring", () => {
    assert.equal(GOOGLE_REVIEWS_URL, "https://www.google.com/search?q=JANKS+Tailoring");
    assert.equal(GOOGLE_REVIEWS_URL.includes("JANKs"), false);
  });
});

describe("page helpers", () => {
  it("builds unique canonical and social tags", () => {
    const meta = pageMetadata({
      title: "Wedding Suits for the Groom | JANKS Tailoring",
      description: "Groom suits.",
      path: "/wedding-suits",
    });
    assert.equal(meta.alternates?.canonical, `${SITE_URL}/wedding-suits`);
    assert.equal(meta.openGraph?.url, `${SITE_URL}/wedding-suits`);
    assert.equal(meta.openGraph?.title, "Wedding Suits for the Groom | JANKS Tailoring");
  });

  it("canonicalises shop duplicates to the matching shop product URL", () => {
    assert.equal(
      shopProductUrl("navy-blue-yellow-stripe-tie"),
      "https://shop.jankstailoring.com/products/navy-blue-yellow-stripe-tie",
    );
  });

  it("parses article months and emits Article plus breadcrumbs", () => {
    assert.equal(articleDatePublished("April 2025"), "2025-04-01");
    const article = articleJsonLd({
      title: "Behind the Pattern",
      excerpt: "How a suit is made.",
      slug: "behind-the-pattern-bespoke-suit",
      heroImage: "/suits-collection.webp",
      category: "The Making",
      author: "Kwaku Acheampong",
      date: "April 2025",
    });
    assert.equal(article["@type"], "Article");
    assert.equal(article.datePublished, "2025-04-01");
    const crumbs = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Wedding suits", path: "/wedding-suits" },
    ]);
    assert.equal(crumbs.itemListElement[1].item, `${SITE_URL}/wedding-suits`);
    const service = serviceJsonLd({
      name: "Wedding suits",
      description: "Groom suits",
      path: "/wedding-suits",
      serviceType: "Wedding suits",
    });
    assert.equal(service.provider["@id"], ORGANIZATION_ID);
    assert.deepEqual(service.areaServed, [
      { "@type": "City", name: "London" },
      { "@type": "AdministrativeArea", name: "London and surrounding areas" },
    ]);
  });
});
