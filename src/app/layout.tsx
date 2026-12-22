import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MarketMate AI — AI-Powered Digital Marketing Audit Platform",
  description:
    "Audit your restaurant, cafe, or local business website for SEO, speed, mobile-friendliness, and get simple AI action plans in English and Telugu.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans min-h-screen antialiased">{children}</body>
    </html>
  );
}
