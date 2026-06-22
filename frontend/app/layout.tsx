import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SafetyIntel — Zero-Harm Operations",
  description:
    "AI-powered industrial safety intelligence. Compound risk detection across multi-sensor fusion and permit-to-work data.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
