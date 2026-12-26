import Link from 'next/link';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { wa } from '@/lib/data';
// eslint-disable-next-line @next/next/no-img-element
export const Logo = ({ className = 'h-9' }: { className?: string }) => <img src="/logo-white.png" alt={BRAND} width={1344} height={396} className={`w-auto ${className}`} />;
export function Head({ kicker, title }: { kicker: string; title: React.ReactNode }) {
  return <div className="mb-8 sm:mb-12 md:mb-16"><p className="kicker mb-3 sm:mb-4">{kicker}</p><h2 className="font-display type-section">{title}</h2></div>;
}
export function Buttons({ msg = `Hi ${BRAND}, I would like to discuss a project.` }: { msg?: string }) {
  return <div className="flex w-full max-w-xl flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:gap-4">
    <Link href="/contact/" className="btn btn-acid w-full sm:w-auto">Start a Project <ArrowUpRight size={18} /></Link>
    <a href={wa(msg)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost w-full sm:w-auto"><MessageCircle size={18} /> WhatsApp Us</a></div>;
}
export function PageHero({ kicker, title, text, companion }: { kicker: string; title: React.ReactNode; text: string; companion?: string }) {
  return <section data-companion={companion} className="relative overflow-hidden pb-12 pt-28 sm:pb-16 sm:pt-36 md:pt-40"><div className="grid-bg absolute inset-0" />
    <div className="soft-light absolute -right-20 top-20 h-80 w-80" />
    <div className="wrap relative"><p className="kicker mb-5 sm:mb-6">{kicker}</p>
      <h1 className="font-display type-display">{title}</h1>
      <p className="mt-6 max-w-xl text-base leading-relaxed text-mute sm:mt-10 sm:text-lg md:text-xl">{text}</p></div></section>;
}
