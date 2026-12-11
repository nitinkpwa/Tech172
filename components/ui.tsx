import Link from 'next/link';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { wa } from '@/lib/data';
// eslint-disable-next-line @next/next/no-img-element
export const Logo = ({ className = 'h-9' }: { className?: string }) => <img src="/logo-white.png" alt="TECH172" width={1344} height={396} className={`w-auto ${className}`} />;
export function Head({ kicker, title }: { kicker: string; title: React.ReactNode }) {
  return <div className="mb-12 md:mb-16"><p className="mb-4 text-sm text-acid">{kicker}</p><h2 className="font-display text-4xl font-bold leading-[.95] md:text-6xl">{title}</h2></div>;
}
export function Buttons({ msg = 'Hi TECH172, I would like to discuss a project.' }: { msg?: string }) {
  return <div className="flex flex-wrap gap-4">
    <Link href="/contact/" className="btn btn-acid">Start a Project <ArrowUpRight size={18} /></Link>
    <a href={wa(msg)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost"><MessageCircle size={18} /> WhatsApp Us</a></div>;
}
export function PageHero({ kicker, title, text }: { kicker: string; title: React.ReactNode; text: string }) {
  return <section className="relative overflow-hidden pb-16 pt-40"><div className="grid-bg absolute inset-0" />
    <div className="absolute -right-20 top-20 h-80 w-80 rounded-full bg-acid/15 blur-[110px]" />
    <div className="wrap relative"><p className="mb-6 text-sm text-acid">{kicker}</p>
      <h1 className="font-display text-[13vw] font-bold leading-[.85] md:text-[8.5vw]">{title}</h1>
      <p className="mt-10 max-w-xl text-lg text-white/60 md:text-xl">{text}</p></div></section>;
}
