'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { BRAND, BRAND_CREATIVE, BRAND_INTELLIGENCE } from '@/lib/brand';
import { NAV, wa } from '@/lib/data';
import { FOOTER_SERVICES } from '@/lib/services';
import { Logo } from './ui';

const norm = (s: string) => s.replace(/\/$/, '');

const MENU_GROUPS = [
  { title: BRAND, href: '/tech172/', items: FOOTER_SERVICES.tech },
  { title: BRAND_INTELLIGENCE, href: '/intelligence/', items: FOOTER_SERVICES.intelligence },
  { title: BRAND_CREATIVE, href: '/creative/', items: FOOTER_SERVICES.creative },
] as const;

export default function Nav() {
  const p = usePathname();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const panelId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { setOpen(false); setExpanded(null); }, [p]);

  useEffect(() => {
    const f = () => setSolid(window.scrollY > 20);
    f();
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('nav-open');
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.body.classList.remove('nav-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition ${solid || open ? 'border-b border-line bg-ink/85 backdrop-blur-xl' : ''}`}>
      <div className="wrap flex h-16 items-center justify-between gap-3" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <Link href="/" aria-label={`${BRAND} home`} className="relative z-[60] shrink-0">
          <Logo className="h-7 sm:h-8 lg:h-9" />
        </Link>
        <nav className="hidden gap-8 text-[0.82rem] tracking-[0.06em] lg:flex" aria-label="Primary">
          {NAV.map(([l, h]) => (
            <Link key={h} href={h} className={`transition hover:text-paper ${norm(p) === norm(h) ? 'text-paper' : 'text-mute'}`}>{l}</Link>
          ))}
        </nav>
        <a
          href={wa(`Hi ${BRAND}, I would like to discuss a project.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-acid !hidden !py-2.5 lg:!inline-flex"
        >
          Let&apos;s Talk
        </a>
        <button
          ref={closeRef}
          type="button"
          className="relative z-[60] grid h-11 w-11 place-items-center rounded-sm text-paper lg:hidden"
          onClick={() => setOpen(v => !v)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls={panelId}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className="fixed inset-0 z-50 bg-ink/95 backdrop-blur-xl lg:hidden"
        >
          <div className="flex h-[100svh] flex-col pt-16" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
            <nav className="wrap flex-1 overflow-y-auto overscroll-contain pb-8 pt-2" aria-label="Mobile">
              <Link href="/" className={`block border-b border-line py-4 text-[1.35rem] font-medium tracking-tight ${norm(p) === '' ? 'text-paper' : 'text-mute'}`}>Home</Link>
              <Link href="/services/" className={`block border-b border-line py-4 text-[1.35rem] font-medium tracking-tight ${norm(p) === '/services' ? 'text-paper' : 'text-mute'}`}>Services overview</Link>

              {MENU_GROUPS.map(group => {
                const isOpen = expanded === group.href;
                return (
                  <div key={group.href} className="border-b border-line">
                    <div className="flex items-stretch">
                      <Link href={group.href} className={`flex min-h-14 flex-1 items-center py-3 text-[1.2rem] font-medium tracking-tight sm:text-[1.35rem] ${norm(p).startsWith(norm(group.href)) ? 'text-paper' : 'text-mute'}`}>
                        {group.title}
                      </Link>
                      <button
                        type="button"
                        className="grid w-12 place-items-center text-mute"
                        aria-expanded={isOpen}
                        aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${group.title} services`}
                        onClick={() => setExpanded(isOpen ? null : group.href)}
                      >
                        <ChevronDown size={20} className={`transition ${isOpen ? 'rotate-180 text-paper' : ''}`} />
                      </button>
                    </div>
                    {isOpen && (
                      <ul className="space-y-1 pb-4 pl-1">
                        {group.items.map(item => (
                          <li key={item.href}>
                            <Link href={item.href} className="block py-2.5 text-sm leading-snug text-mute transition hover:text-paper">{item.label}</Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}

              {NAV.filter(([, h]) => !['/services/', '/tech172/', '/intelligence/', '/creative/'].includes(h)).map(([l, h]) => (
                <Link key={h} href={h} className={`block border-b border-line py-4 text-[1.35rem] font-medium tracking-tight ${norm(p) === norm(h) ? 'text-paper' : 'text-mute'}`}>{l}</Link>
              ))}

              <a
                href={wa(`Hi ${BRAND}!`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-acid mt-8 w-full justify-center"
              >
                Let&apos;s Talk on WhatsApp
              </a>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
