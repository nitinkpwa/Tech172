import { BRAND, LEGAL_NAME, divisionBrandName } from '@/lib/brand';
import { aboutPageLd, crumbs, meta } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import Link from 'next/link';
import CTA from '@/components/CTA';
import Reveal from '@/components/Reveal';
import { Head, PageHero } from '@/components/ui';
import { DIVISIONS, PILLARS } from '@/lib/data';

const aboutDesc = `${BRAND} is one ecosystem combining technology, digital marketing, AI, automation and creative production. Registered as ${LEGAL_NAME}.`;
export const metadata = meta('/about/', 'About Us', aboutDesc, false);

export default function About() {
  return <>
    <JsonLd data={[aboutPageLd(aboutDesc), crumbs(['About Us', '/about/'])]} />
    <PageHero companion="about" kicker={`About ${BRAND}`} title={<>ONE TEAM.<br /><span className="outline-text">ONE ECOSYSTEM.</span></>} text="We combine technology, digital marketing, artificial intelligence, automation and creative production so businesses can grow without managing five different vendors." />
    <section className="wrap grid gap-8 border-t border-line py-14 sm:gap-12 sm:py-20 md:py-24 lg:grid-cols-2"><Reveal><Head kicker="Our approach" title="Create. Market. Automate. Grow." /></Reveal>
      <div className="space-y-5 text-base leading-relaxed text-mute sm:space-y-6 sm:text-lg">
        <p>Growth breaks when the pieces don’t connect. A great video without distribution goes unseen. A busy ad campaign without follow-up wastes leads. A beautiful website without traffic sits quiet.</p>
        <p>{BRAND} is built so every piece feeds the next: creative that’s made for the channels, campaigns that feed automated lead flows, and technology that ties it together.</p>
        <p className="text-sm text-mute">Public brand: {BRAND}. Registered enterprise name: {LEGAL_NAME}.</p>
      </div></section>
    <section className="wrap border-t border-line py-14 sm:py-20 md:py-24"><Head kicker="What drives us" title="Four disciplines, working as one" />
      <div className="grid gap-px bg-line sm:grid-cols-2 md:grid-cols-4">{PILLARS.map(([t, x]) => <div key={t} className="bg-coal p-5 sm:p-8"><h3 className="font-display text-xl text-paper sm:text-2xl">{t}</h3><p className="mt-3 text-sm leading-relaxed text-mute">{x}</p></div>)}</div></section>
    <section className="wrap border-t border-line py-14 sm:py-20 md:py-24"><Head kicker="Our divisions" title="Explore the ecosystem" />
      {DIVISIONS.map(d => <Link key={d.key} href={d.href} className="group flex min-h-14 flex-wrap items-baseline justify-between gap-3 border-b border-line py-6 sm:gap-4 sm:py-8"><span className="font-display text-[clamp(1.55rem,6vw,3.15rem)] leading-tight transition group-hover:text-paper">{divisionBrandName(d.key as 'tech' | 'ai' | 'creative')}</span><span className="text-xs uppercase tracking-[0.14em] text-mute sm:text-sm">{d.label}</span></Link>)}</section>
    <CTA /></>;
}