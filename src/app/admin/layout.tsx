import type { Metadata, Viewport } from "next";
import { AdminPwaProvider } from "@/components/admin/AdminPwa";
import { AdminThemeProvider } from "@/components/admin/AdminTheme";
import "./admin-theme.css";

export const viewport: Viewport = {
  themeColor: "#070707",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  applicationName: "JANKS Tailoring Admin",
  manifest: "/admin-manifest.webmanifest",
  robots: { index: false, follow: false },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "JANKS Admin",
    startupImage: [{ url: "/admin-icons/icon-512.png" }],
  },
  icons: {
    icon: [
      { url: "/admin-icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/admin-icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/admin-icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: "/admin-icons/icon-192.png",
  },
  other: {
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "black-translucent",
    "apple-mobile-web-app-title": "JANKS Admin",
    "application-name": "JANKS Admin",
    "msapplication-TileColor": "#070707",
    "msapplication-TileImage": "/admin-icons/icon-192.png",
  },
};

/** Shared chrome for every /admin route, including bookings and print views. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Chrome requires the manifest link in <head>. Next can stream metadata into the body in some renders. */}
      <link rel="manifest" href="/admin-manifest.webmanifest" />
      <AdminThemeProvider>
        <AdminPwaProvider>{children}</AdminPwaProvider>
      </AdminThemeProvider>
    </>
  );
}
