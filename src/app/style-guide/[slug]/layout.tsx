import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { articles } from "@/lib/style-guide-articles";
import {
  BRAND,
  OG_IMAGE,
  SITE_URL,
  articleJsonLd,
  breadcrumbJsonLd,
} from "@/lib/seo";

const OG_IMAGE_PATH = OG_IMAGE.url;

interface Props {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}

// Prerender the known articles as static HTML; anything else is a clean 404.
export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}
export const dynamicParams = false;

function clip(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:\s—-]+$/, "") + "…";
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = articles.find((a) => a.slug === slug);
  if (!article) return { title: `Article not found | ${BRAND}` };

  // Keep titles inside the ~65 character window Google displays.
  const withBrand = `${article.title} | ${BRAND}`;
  const title = withBrand.length <= 65 ? withBrand : article.title;
  const description = clip(article.excerpt, 158);
  const url = `${SITE_URL}/style-guide/${article.slug}`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      siteName: BRAND,
      title: article.title,
      description,
      url,
      authors: [article.author],
      images: [{ url: OG_IMAGE_PATH, width: 1200, height: 630, alt: article.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description,
      images: [OG_IMAGE_PATH],
    },
  };
}

export default async function ArticleLayout({ children, params }: Props) {
  const { slug } = await params;
  const article = articles.find((a) => a.slug === slug);

  if (!article) return children;

  return (
    <>
      <JsonLd data={articleJsonLd(article)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Style Academy", path: "/style-guide" },
          { name: article.title, path: `/style-guide/${article.slug}` },
        ])}
      />
      {children}
    </>
  );
}
