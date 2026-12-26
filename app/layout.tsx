import type { Metadata } from 'next';
import { DM_Serif_Display, Manrope } from 'next/font/google';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Starfield from '@/components/Starfield';
import SpaceCompanion from '@/components/SpaceCompanion';
import WhatsAppButton from '@/components/WhatsAppButton';
import Tracking from '@/components/Tracking';
import JsonLd from '@/components/JsonLd';
import { BRAND, BRAND_ALT, BRAND_TAGLINE } from '@/lib/brand';
import { SITE, meta, siteLd } from '@/lib/seo';
import './globals.css';

const display = DM_Serif_Display({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-display',
  display: 'swap',
});
const sans = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

const DESC = `${BRAND} combines technology, digital marketing, AI automation and creative production in one growth ecosystem.`;
export const metadata: Metadata = {
  ...meta('/', `${BRAND} | ${BRAND_TAGLINE}`, DESC, true),
  metadataBase: new URL(SITE),
  title: { default: `${BRAND} | ${BRAND_TAGLINE}`, template: `%s | ${BRAND}` },
  keywords: [BRAND, BRAND_ALT, 'digital marketing', 'website development', 'AI automation', 'WhatsApp automation', 'video production', 'Meta Ads', 'Google Ads', 'SEO'],
  robots: { index: true, follow: true },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body>
        <div className="cosmos" aria-hidden="true">
          <Starfield />
          <span className="orbit orbit-a" />
          <span className="orbit orbit-b" />
          <span className="planet planet-a" />
          <span className="planet planet-b" />
          <span className="planet planet-c" />
        </div>
        <Nav />
        <main>{children}</main>
        <Footer />
        <WhatsAppButton />
        <SpaceCompanion />
        <JsonLd data={siteLd} />
        <Tracking />
      </body>
    </html>
  );
}
