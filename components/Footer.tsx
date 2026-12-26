'use client';
import Link from 'next/link';
import { BRAND, BRAND_CREATIVE, BRAND_INTELLIGENCE } from '@/lib/brand';
import { CONTACT, SOCIALS, WA } from '@/lib/data';
import { FOOTER_SERVICES } from '@/lib/services';
import { Logo } from './ui';

const columns = [
  { title: BRAND, href: '/tech172/', items: FOOTER_SERVICES.tech },
  { title: BRAND_INTELLIGENCE, href: '/intelligence/', items: FOOTER_SERVICES.intelligence },
  { title: BRAND_CREATIVE, href: '/creative/', items: FOOTER_SERVICES.creative },
];

const company = [
  ['Services overview', '/services/'],
  ['About', '/about/'],
  ['Contact', '/contact/'],
  ['Work / Portfolio', '/work/'],
  ['Privacy Policy', '/privacy/'],
] as const;

export default function Footer() {
  return <footer className="border-t border-line bg-ink/80 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-16 sm:pt-20">
    <div className="wrap grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(15rem,28%)_minmax(0,1fr)] lg:gap-16">
      <div>
        <Logo className="h-9 sm:h-10" />
        <p className="mt-6 max-w-sm text-sm leading-relaxed text-mute">Create. Market. Automate. Grow. One ecosystem for technology, marketing, AI and creative production.</p>
        <div className="mt-8 space-y-3 text-sm leading-relaxed text-mute">
          <p><a href={CONTACT.map} target="_blank" rel="noopener noreferrer" className="transition-colors duration-200 hover:text-paper">{CONTACT.address}</a></p>
          <p>Phone: <a href={CONTACT.tel} className="inline-flex min-h-11 items-center transition-colors duration-200 hover:text-paper">{CONTACT.phone}</a></p>
          <p>WhatsApp: <a href={WA} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center transition-colors duration-200 hover:text-paper">{CONTACT.whatsapp}</a></p>
        </div>
        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">{SOCIALS.map(([n, h]) => <a key={n} href={h} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-mute transition-colors duration-200 hover:text-paper">{n}</a>)}</div>
      </div>
      <nav className="grid grid-cols-1 gap-2 md:grid-cols-3 md:gap-8" aria-label="Services">
        {columns.map(col => (
          <div key={col.href} className="min-w-0">
            <div className="hidden md:block">
              <Link href={col.href} className="text-sm font-medium tracking-wide text-paper transition-colors hover:text-paper">{col.title}</Link>
              <ul className="mt-5 space-y-3 text-sm leading-relaxed text-mute">
                {col.items.map(s => <li key={s.href}><a href={s.href} className="transition-colors duration-200 hover:text-paper">{s.label}</a></li>)}
              </ul>
            </div>
            <details className="footer-acc group border-b border-line md:hidden">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 text-sm font-medium tracking-wide text-paper">
                <span>{col.title}</span>
                <span aria-hidden="true" className="text-mute transition group-open:rotate-45">+</span>
              </summary>
              <ul className="space-y-1 pb-4 text-sm leading-relaxed text-mute">
                <li><a href={col.href} className="inline-flex min-h-10 items-center py-1 text-paper/90 transition-colors duration-200 hover:text-paper">Division overview</a></li>
                {col.items.map(s => <li key={s.href}><a href={s.href} className="inline-flex min-h-10 items-center py-1 transition-colors duration-200 hover:text-paper">{s.label}</a></li>)}
              </ul>
            </details>
          </div>
        ))}
      </nav>
    </div>
    <div className="wrap mt-12 border-t border-line pt-8 lg:mt-20">
      <div className="flex flex-col items-start gap-5 text-sm text-mute lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <p className="shrink-0">© {new Date().getFullYear()} {BRAND}. All rights reserved.</p>
        <nav className="flex flex-col gap-1 lg:flex-row lg:flex-wrap lg:items-center lg:justify-center lg:gap-0" aria-label="Footer">
          {company.map(([l, h], i) => <span key={h} className="inline-flex items-center">
            {i > 0 && <span className="mx-3 hidden text-white/25 lg:inline" aria-hidden="true">|</span>}
            <a href={h} className="inline-flex min-h-10 items-center py-1 transition-colors duration-200 hover:text-paper">{l}</a>
          </span>)}
        </nav>
        <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="inline-flex min-h-10 shrink-0 items-center transition-colors duration-200 hover:text-paper">Back to top</a>
      </div>
    </div>
  </footer>;
}