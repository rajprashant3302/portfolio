import type { Metadata, Viewport } from "next";
import { PageLoading } from "@/components/page-loading";
import "./admin.css";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
// The layout shrinks with the phone keyboard, so Save stays above it.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", interactiveWidget: "resizes-content" };
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="admin"><PageLoading />{children}</div>;
}
