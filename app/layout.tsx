import type { Metadata } from 'next';
import { MessageCircle } from 'lucide-react';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import { wa } from '@/lib/data';
import './globals.css';
export const metadata: Metadata = {
  metadataBase: new URL('https://tech172.com'),
  title: { default: 'TECH172 | Create. Market. Automate. Grow.', template: '%s | TECH172' },
  description: 'TECH172 combines technology, digital marketing, AI automation and creative production in one growth ecosystem.',
  keywords: ['TECH172', 'digital marketing', 'website development', 'AI automation', 'WhatsApp automation', 'video production', 'Meta Ads', 'Google Ads', 'SEO'],
  openGraph: { title: 'TECH172', description: 'Technology, intelligence and creativity working together to move businesses forward.', url: 'https://tech172.com', siteName: 'TECH172', type: 'website' },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><head>
    <link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
    {/* eslint-disable-next-line @next/next/no-page-custom-font */}
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=Sora:wght@500;600;700&display=swap" rel="stylesheet" /></head>
    <body><Nav /><main>{children}</main><Footer />
      <a href={wa('Hi TECH172!')} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" className="fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-acid text-ink shadow-[0_0_40px_-6px_#ffffff] transition hover:scale-110"><MessageCircle /></a>
    </body></html>;
}
