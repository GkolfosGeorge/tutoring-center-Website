import type { Metadata } from "next";
import { Inter, Alegreya } from "next/font/google";
import "./globals.css";
import Providers from "@/components/layout/Providers";
import SiteChrome from "@/components/layout/SiteChrome";
import { SITE_NAME } from "@/lib/siteConfig";

const inter = Inter({ subsets: ["latin", "greek"] });
// Alegreya is one of the few classic-serif Google Fonts with a Greek subset —
// used as the display font, since headings are in Greek.
const displayFont = Alegreya({
  subsets: ["latin", "greek"],
  variable: "--font-playfair",
});

export const metadata: Metadata = {
  title: SITE_NAME,
  description: "Επένδυση στη γνώση, επιτυχία στο μέλλον.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="el" className={`h-full scroll-smooth ${displayFont.variable}`}>
      <body className={`${inter.className} min-h-full flex flex-col antialiased`}>
        <Providers>
          <SiteChrome>{children}</SiteChrome>
        </Providers>
      </body>
    </html>
  );
}
