import type { Metadata } from "next";
import { DM_Sans, Geist, Geist_Mono, Inter, Lora, Manrope, Playfair_Display, Space_Grotesk } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/*
 * Packaging typefaces (FONT_FAMILIES in the catalog). All variable fonts,
 * self-hosted by next/font, exposed as CSS variables for the DOM previews and
 * the canvas artwork. Only Inter, the default, is preloaded; the others are
 * fetched when the artwork or the font menu asks for them.
 */
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], preload: false });
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"], preload: false });
const lora = Lora({ variable: "--font-lora", subsets: ["latin"], preload: false });
const playfair = Playfair_Display({ variable: "--font-playfair-display", subsets: ["latin"], preload: false });
const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"], preload: false });

const packagingFonts = [inter, manrope, dmSans, lora, playfair, spaceGrotesk].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  title: "BASK Product Lab",
  description: "Pharmaceutical packaging configurator. Concept visualization only.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${packagingFonts} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
