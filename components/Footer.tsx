'use client';
import Link from 'next/link';
import { CONTACT, SOCIALS, WA } from '@/lib/data';
import { FOOTER_SERVICES } from '@/lib/services';
import { Logo } from './ui';

const columns = [
  { title: 'TECH172', href: '/tech172/', items: FOOTER_SERVICES.tech },
  { title: 'TECH172 INTELLIGENCE', href: '/intelligence/', items: FOOTER_SERVICES.intelligence },
  { title: 'TECH172 CREATIVE', href: '/creative/', items: FOOTER_SERVICES.creative },
];

const company = [
  ['Services overview', '/services/'],
  ['About', '/about/'],
  ['Contact', '/contact/'],
  ['Work / Portfolio', '/work/'],
  ['Privacy Policy', '/privacy/'],
] as const;

export default function Footer() {
  return <footer className="border-t border-line bg-ink/80 pt-20 pb-32">
    <div className="wrap grid grid-cols-1 items-start gap-16 lg:grid-cols-[minmax(15rem,28%)_minmax(0,1fr)] lg:gap-16">
      <div>
        <Logo className="h-10" />
        <p className="mt-6 max-w-sm text-sm leading-relaxed text-mute">Create. Market. Automate. Grow. One ecosystem for technology, marketing, AI and creative production.</p>
        <div className="mt-8 space-y-3 text-sm leading-relaxed text-mute">
          <p><a href={CONTACT.map} target="_blank" rel="noopener noreferrer" className="transition-colors duration-200 hover:text-paper">{CONTACT.address}</a></p>
          <p>Phone: <a href={CONTACT.tel} className="transition-colors duration-200 hover:text-paper">{CONTACT.phone}</a></p>
          <p>WhatsApp: <a href={WA} target="_blank" rel="noopener noreferrer" className="transition-colors duration-200 hover:text-paper">{CONTACT.whatsapp}</a></p>
        </div>
        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">{SOCIALS.map(([n, h]) => <a key={n} href={h} target="_blank" rel="noopener noreferrer" className="text-mute transition-colors duration-200 hover:text-paper">{n}</a>)}</div>
      </div>
      <nav className="grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-8" aria-label="Services">
        {columns.map(col => <div key={col.href} className="min-w-0">
          <Link href={col.href} className="text-sm font-medium tracking-wide text-paper">{col.title}</Link>
          <ul className="mt-5 space-y-3 text-sm leading-relaxed text-mute">{col.items.map(s => <li key={s.href}><a href={s.href} className="transition-colors duration-200 hover:text-paper">{s.label}</a></li>)}</ul>
        </div>)}
      </nav>
    </div>
    <div className="wrap mt-16 border-t border-line pt-8 lg:mt-20">
      <div className="flex flex-col items-start gap-5 text-sm text-mute lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <p className="shrink-0">© {new Date().getFullYear()} TECH172. All rights reserved.</p>
        <nav className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-center" aria-label="Footer">
          {company.map(([l, h], i) => <span key={h} className="inline-flex items-center">
            {i > 0 && <span className="mx-3 hidden text-white/25 lg:inline" aria-hidden="true">|</span>}
            <a href={h} className="transition-colors duration-200 hover:text-paper">{l}</a>
          </span>)}
        </nav>
        <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="shrink-0 transition-colors duration-200 hover:text-paper">Back to top</a>
      </div>
    </div>
  </footer>;
}
