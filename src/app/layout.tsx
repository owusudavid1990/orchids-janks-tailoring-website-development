import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Cinzel, Libre_Franklin, Outfit } from "next/font/google";
import "./globals.css";
import { VisualEditsLoader } from "@/components/VisualEditsLoader";
import { CartProvider } from "@/lib/cart-context";
import { AuthProvider } from "@/lib/auth-context";
import { SearchProvider } from "@/components/SearchModal";
import { DeferredWidgets } from "@/components/DeferredWidgets";
import { ShopifyCartProvider } from "@/lib/shopify-cart-context";
import { PWAInstallBanner } from "@/components/PWAInstallBanner";
import { MetaPixel } from "@/components/MetaPixel";
import { ADMIN_THEME_BOOTSTRAP } from "@/lib/admin-theme";
import { JsonLd } from "@/components/JsonLd";
import {
  BRAND,
  HOME_DESCRIPTION,
  HOME_TITLE,
  OG_IMAGE,
  SITE_URL,
  sitewideJsonLd,
} from "@/lib/seo";

// Self-hosted (no request to fonts.googleapis.com, so nothing blocks first paint and
// no visitor IPs are sent to Google). Same two typefaces the site already used;
// variable fonts, so every weight the CSS asks for is available.
const libreFranklin = Libre_Franklin({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-libre-loaded",
});
const outfit = Outfit({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-outfit-loaded",
});
// Cinzel is the display face. It was named in CSS but never loaded, so headings
// fell back to Times New Roman. next/font self-hosts it; no request to Google at runtime.
const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-cinzel-loaded",
});

export const viewport: Viewport = {
  themeColor: "#1a1a1a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: BRAND,
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    url: SITE_URL,
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [OG_IMAGE.url],
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "JANKS",
    startupImage: [
      { url: "/icons/icon-512.png" },
    ],
  },
  icons: {
    icon: [
      { url: "/icons/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/icon-180.png", sizes: "180x180", type: "image/png" },
      { url: "/icons/icon-152.png", sizes: "152x152", type: "image/png" },
      { url: "/icons/icon-144.png", sizes: "144x144", type: "image/png" },
    ],
    shortcut: "/icons/icon-192.png",
  },
  other: {
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "black-translucent",
    "apple-mobile-web-app-title": "JANKS",
    "application-name": "JANKS",
    "msapplication-TileColor": "#1a1a1a",
    "msapplication-TileImage": "/icons/icon-144.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-GB" className={`${libreFranklin.variable} ${outfit.variable} ${cinzel.variable}`} suppressHydrationWarning>
      <head>
        {/* Admin theme only. The script returns at once on public routes. */}
        <script dangerouslySetInnerHTML={{ __html: ADMIN_THEME_BOOTSTRAP }} />
      </head>
      <body className="antialiased">
        {/* Business identity structured data */}
        {/* Plain <script> tags (not next/script) so the structured data is present in the
            server-rendered HTML that crawlers and validators read, not injected after load. */}
        <JsonLd data={sitewideJsonLd()} />
        {/* Google tag (gtag.js). GT-T5JXSJML is the connected tag shared with
            the Shopify shop; it sends hits to GA4 G-HFWSNXJXKH and Ads
            AW-18336841812. Configure only this ID so page views are not counted twice. */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=GT-T5JXSJML"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'GT-T5JXSJML');
          `}
        </Script>
        {/* Meta Pixel (Facebook & Instagram ads) */}
        <MetaPixel />
        <AuthProvider>
          <ShopifyCartProvider>
          <CartProvider>
            <SearchProvider>
              {children}
              <DeferredWidgets />
              <PWAInstallBanner />
              <VisualEditsLoader />
            </SearchProvider>
          </CartProvider>
          </ShopifyCartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
