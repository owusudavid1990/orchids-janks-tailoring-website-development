import type { NextConfig } from "next";
import path from "node:path";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  // Keep the admin worker and manifest off the storefront precache so updates
  // are not served stale from the site-wide service worker.
  publicExcludes: ["!noprecache/**/*", "!admin-sw.js", "!admin-manifest.webmanifest", "!site/hero-video-2027.mp4"],
  skipWaiting: true,
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: true,
  // Admin reads, including the mailbox, must not be replaced by a cached
  // response. The default API rule gives up after 10 seconds and serves the
  // previous payload, which is what jumped the Mail tab back to earlier emails.
  extendDefaultRuntimeCaching: true,
  workboxOptions: {
    disableDevLogs: true,
    // Admin HTML must stay live. The storefront worker should not substitute a
    // cached fallback document for CRM, invoice, or booking pages.
    navigateFallbackDenylist: [/^\/admin(?:\/|$)/, /^\/api\/admin(?:\/|$)/],
    runtimeCaching: [
      {
        urlPattern: ({ sameOrigin, url }: { sameOrigin: boolean; url: URL }) =>
          sameOrigin && url.pathname.startsWith("/api/admin"),
        handler: "NetworkOnly",
        method: "GET",
        options: {
          cacheName: "admin-api",
        },
      },
      {
        urlPattern: ({ sameOrigin, url }: { sameOrigin: boolean; url: URL }) =>
          sameOrigin && (
            url.pathname === "/admin" ||
            url.pathname.startsWith("/admin/") ||
            url.pathname === "/admin-sw.js" ||
            url.pathname === "/admin-manifest.webmanifest" ||
            url.pathname.startsWith("/admin-icons/")
          ),
        handler: "NetworkOnly",
        method: "GET",
      },
    ],
  },
});

const LOADER = path.resolve(__dirname, 'src/visual-edits/component-tagger-loader.js');

const nextConfig: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    // Optimised images are re-generated at most once a month instead of every minute.
    minimumCacheTTL: 2678400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: '**',
      },
    ],
  },
  // The five large PNG photos were converted to WebP (2026-09). Keep the old URLs
  // alive with permanent redirects for any bookmarks, external pages or cached
  // social previews that still point at them.
  async redirects() {
    return [
      ...["necktie-collection", "pocket-square-collection", "suits-collection", "hero-suit-1", "service-heritage-hero"].map(
        (name) => ({ source: `/${name}.png`, destination: `/${name}.webp`, permanent: true })
      ),
      // Merchant Center and old links expect /cart. The shop cart is the checkout page.
      { source: "/cart", destination: "/checkout", permanent: false },
      { source: "/wedding", destination: "/wedding-suits", permanent: true },
      // Shopify renamed this handle. Keep the old product URL.
      {
        source: "/products/navy-blue-yellow-stripe-silk-tie",
        destination: "/products/navy-blue-yellow-stripe-tie",
        statusCode: 301,
      },
      // Old collection index. Accessories live on the category page.
      { source: "/collections", destination: "/category", statusCode: 301 },
    ];
  },
  async headers() {
    return [
      {
        source: "/admin-sw.js",
        headers: [
          { key: "Service-Worker-Allowed", value: "/admin" },
          { key: "Cache-Control", value: "no-cache" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
      {
        source: "/admin-manifest.webmanifest",
        headers: [
          { key: "Content-Type", value: "application/manifest+json" },
          { key: "Cache-Control", value: "no-cache" },
        ],
      },
      {
        // Applies to every page on the site
        source: "/:path*",
        headers: [
          // Stop the site being embedded in someone else's page (clickjacking)
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // Stop browsers guessing file types (MIME sniffing attacks)
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Don't leak the full URL to other sites when visitors click away
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Deny access to hardware/APIs the site doesn't use
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
          },
          // Force HTTPS for 2 years, including subdomains
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
  // The CRM reads factory templates and style drawings from disk. They are not
  // imported as modules, so the server bundle has to be told to keep them.
  outputFileTracingIncludes: {
    "/api/admin/crm/clients/[id]/orders/[orderId]/excel": ["./src/data/crm/templates/**/*"],
    "/api/admin/crm/import": ["./src/data/crm/templates/**/*"],
    "/api/admin/crm/catalogue/[...path]": ["./src/data/crm-images/**/*"],
    "/api/admin/crm/illustrations/[...path]": ["./src/data/crm-webp/**/*"],
    "/api/admin/crm/clients/[id]/orders/[orderId]/agreement": ["./src/data/admin-documents/**/*"],
    "/api/admin/crm/clients/[id]/orders/[orderId]/invoice": ["./src/data/admin-documents/fonts/**/*", "./public/email/janks-signature-logo.png"],
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  turbopack: {
    rules: {
      "*.{jsx,tsx}": {
        loaders: [LOADER]
      }
    }
  }
};

export default withPWA(nextConfig);
