import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "PromptToInvoice — AI-powered invoicing for freelancers",
    template: "%s · PromptToInvoice",
  },
  description:
    "Turn one sentence into a polished, tax-ready invoice. Stripe billing, public invoice links, PDF export, and email delivery — built for the US/EU market.",
  keywords: [
    "invoice generator",
    "AI invoice",
    "freelancer invoicing",
    "Stripe invoicing",
    "PDF invoice",
    "GST invoice",
    "VAT invoice",
  ],
  authors: [{ name: "PromptToInvoice" }],
  metadataBase: new URL("http://localhost:3000"),
  openGraph: {
    title: "PromptToInvoice — AI-powered invoicing for freelancers",
    description:
      "Turn one sentence into a polished, tax-ready invoice. Stripe billing, public links, PDF export, and email delivery.",
    url: "http://localhost:3000",
    siteName: "PromptToInvoice",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PromptToInvoice",
    description: "AI-powered invoicing for the US/EU market.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased bg-background text-foreground`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
