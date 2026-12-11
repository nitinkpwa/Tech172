import Link from 'next/link';
import { CONTACT, DIVISIONS, NAV, SOCIALS, WA } from '@/lib/data';
import { Logo } from './ui';
export default function Footer() {
  return <footer className="border-t border-line bg-coal/40 pt-20 pb-28">
    <div className="wrap grid gap-12 md:grid-cols-2 lg:grid-cols-5">
      <div className="lg:col-span-2"><Logo className="h-14" /><p className="mt-4 max-w-xs text-sm text-white/50">Create. Market. Automate. Grow. One ecosystem for technology, marketing, AI and creative production.</p>
        <div className="mt-6 flex flex-wrap gap-4 text-sm">{SOCIALS.map(([n, h]) => <a key={n} href={h} target="_blank" rel="noopener noreferrer" className="text-white/60 hover:text-acid">{n}</a>)}</div></div>
      {DIVISIONS.map(d => <div key={d.key}><Link href={d.href} className="font-display text-sm font-bold hover:text-acid">TECH172 {d.sub}</Link>
        <ul className="mt-4 space-y-2 text-sm text-white/50">{d.services.slice(0, 5).map(s => <li key={s}><Link href={d.href} className="hover:text-white">{s}</Link></li>)}</ul></div>)}
    </div>
    <div className="wrap mt-16 grid gap-6 border-t border-line pt-8 text-sm text-white/50 md:grid-cols-3">
      <div className="space-y-1"><a href={CONTACT.tel} className="block hover:text-white">Call {CONTACT.phone}</a><a href={WA} target="_blank" rel="noopener noreferrer" className="block hover:text-white">WhatsApp {CONTACT.whatsapp}</a><a href={CONTACT.map} target="_blank" rel="noopener noreferrer" className="block hover:text-white">{CONTACT.address}</a></div>
      <nav className="flex flex-wrap gap-4">{NAV.map(([l, h]) => <Link key={h} href={h} className="hover:text-white">{l}</Link>)}</nav>
      <p className="md:text-right">© {new Date().getFullYear()} TECH172. All rights reserved.</p></div>
  </footer>;
}
