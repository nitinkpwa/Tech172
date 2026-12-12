import Link from 'next/link';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { wa } from '@/lib/data';
// eslint-disable-next-line @next/next/no-img-element
export const Logo = ({ className = 'h-9' }: { className?: string }) => <img src="/logo-white.png" alt="TECH172" width={1344} height={396} className={`w-auto ${className}`} />;
export function Head({ kicker, title }: { kicker: string; title: React.ReactNode }) {
  return <div className="mb-12 md:mb-16"><p className="kicker mb-4">{kicker}</p><h2 className="font-display type-section">{title}</h2></div>;
}
export function Buttons({ msg = 'Hi TECH172, I would like to discuss a project.' }: { msg?: string }) {
  return <div className="flex flex-wrap gap-4">
    <Link href="/contact/" className="btn btn-acid">Start a Project <ArrowUpRight size={18} /></Link>
    <a href={wa(msg)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost"><MessageCircle size={18} /> WhatsApp Us</a></div>;
}
export function PageHero({ kicker, title, text, companion }: { kicker: string; title: React.ReactNode; text: string; companion?: string }) {
  return <section data-companion={companion} className="relative overflow-hidden pb-16 pt-40"><div className="grid-bg absolute inset-0" />
    <div className="soft-light absolute -right-20 top-20 h-80 w-80" />
    <div className="wrap relative"><p className="kicker mb-6">{kicker}</p>
      <h1 className="font-display type-display">{title}</h1>
      <p className="mt-10 max-w-xl text-lg leading-relaxed text-mute md:text-xl">{text}</p></div></section>;
}
