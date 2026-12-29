import type { Metadata } from "next";
import { Playfair_Display, Jost } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartContext";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  style: ["normal", "italic"],
  variable: "--font-serif",
});

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://abbeyshowoutfit.com"),
  title: {
    default: "Abbeyshowoutfit, Bespoke Fashion. Royal Craftsmanship.",
    template: "%s | Abbeyshowoutfit",
  },
  description:
    "Abbeyshow Outfit is a Nigerian ready-to-wear and bespoke fashion house established in 2011, signature print shirts, senator wear, custom agbada and bridal pieces. A fusion of African and Western style. God Is The Great Designer.",
  keywords: ["Abbeyshowoutfit", "Abbeyshow Outfit", "ready to wear Nigeria", "bespoke fashion Nigeria", "agbada", "senator wear", "signature shirts", "custom tailoring", "Ilesa fashion house", "Osun State tailor", "Ilesa bespoke showroom", "fashion designer Ilesa"],
  icons: {
    icon: [{ url: "/icon-256.png", type: "image/png" }],
    apple: [{ url: "/icon-256.png" }],
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    siteName: "Abbeyshowoutfit",
    title: "Abbeyshowoutfit — Bespoke Fashion. Royal Craftsmanship.",
    description: "Nigerian ready-to-wear and bespoke fashion house since 2011. Signature print shirts, senator wear, hand-embroidered agbada. Ilesa, Osun State.",
    images: [{ url: "/img/agbada-royal.jpg", width: 1200, height: 630 }],
  },
  robots: { index: true, follow: true },
};

export const viewport = {
  themeColor: "#0A0A0A",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${playfair.variable} ${jost.variable}`}>
      <body>
        <CartProvider>{children}</CartProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
