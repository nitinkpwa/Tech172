'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NAV, wa } from '@/lib/data';
import { Logo } from './ui';
const norm = (s: string) => s.replace(/\/$/, '');
export default function Nav() {
  const p = usePathname(); const [open, setOpen] = useState(false); const [solid, setSolid] = useState(false);
  useEffect(() => setOpen(false), [p]);
  useEffect(() => { const f = () => setSolid(window.scrollY > 20); f(); window.addEventListener('scroll', f); return () => window.removeEventListener('scroll', f); }, []);
  return <header className={`fixed inset-x-0 top-0 z-50 transition ${solid || open ? 'border-b border-line bg-ink/85 backdrop-blur-xl' : ''}`}>
    <div className="wrap flex h-16 items-center justify-between">
      <Link href="/" aria-label="TECH172 home"><Logo /></Link>
      <nav className="hidden gap-8 text-[0.82rem] tracking-[0.06em] lg:flex">{NAV.map(([l, h]) => <Link key={h} href={h} className={`transition hover:text-paper ${norm(p) === norm(h) ? 'text-paper' : 'text-mute'}`}>{l}</Link>)}</nav>
      <a href={wa('Hi TECH172, I would like to discuss a project.')} target="_blank" rel="noopener noreferrer" className="btn btn-acid hidden !py-2.5 lg:inline-flex">Let&apos;s Talk</a>
      <button className="p-2 lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>{open ? <X /> : <Menu />}</button>
    </div>
    {open && <nav className="wrap flex h-[calc(100svh-4rem)] flex-col pb-8 pt-4 lg:hidden">
      <Link href="/" className={`border-b border-line py-3.5 text-2xl font-medium tracking-tight ${norm(p) === '' ? 'text-paper' : 'text-mute'}`}>Home</Link>
      {NAV.map(([l, h]) => <Link key={h} href={h} className={`border-b border-line py-3.5 text-2xl font-medium tracking-tight ${norm(p) === norm(h) ? 'text-paper' : 'text-mute'}`}>{l}</Link>)}
      <a href={wa('Hi TECH172!')} target="_blank" rel="noopener noreferrer" className="btn btn-acid mt-8 justify-center">Let&apos;s Talk on WhatsApp</a></nav>}
  </header>;
}
