import { AdminThemeProvider } from "@/components/admin/AdminTheme";
import "./admin-theme.css";

/** Shared chrome for every /admin route, including bookings and print views. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminThemeProvider>{children}</AdminThemeProvider>;
}
