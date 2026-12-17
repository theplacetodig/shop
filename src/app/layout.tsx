import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "TPTD · Back-office",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full bg-neutral-50 text-neutral-900">
        <Suspense fallback={<p className="p-6 text-sm text-neutral-500">Chargement…</p>}>{children}</Suspense>
      </body>
    </html>
  );
}
