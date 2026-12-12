import type { Metadata } from 'next';
import { DM_Serif_Display, Manrope } from 'next/font/google';
import { MessageCircle } from 'lucide-react';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Starfield from '@/components/Starfield';
import SpaceCompanion from '@/components/SpaceCompanion';
import { wa } from '@/lib/data';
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

export const metadata: Metadata = {
  metadataBase: new URL('https://tech172.com'),
  title: { default: 'TECH172 | Create. Market. Automate. Grow.', template: '%s | TECH172' },
  description: 'TECH172 combines technology, digital marketing, AI automation and creative production in one growth ecosystem.',
  keywords: ['TECH172', 'digital marketing', 'website development', 'AI automation', 'WhatsApp automation', 'video production', 'Meta Ads', 'Google Ads', 'SEO'],
  openGraph: { title: 'TECH172', description: 'Technology, intelligence and creativity working together to move businesses forward.', url: 'https://tech172.com', siteName: 'TECH172', type: 'website' },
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
        <a href={wa('Hi TECH172!')} target="_blank" rel="noopener noreferrer" data-companion-avoid aria-label="Chat on WhatsApp" className="fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full border border-white/10 bg-acid text-ink transition hover:bg-transparent hover:text-paper"><MessageCircle /></a>
        <SpaceCompanion />
      </body>
    </html>
  );
}
