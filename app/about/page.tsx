import { crumbs, meta } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import Link from 'next/link';
import CTA from '@/components/CTA';
import Reveal from '@/components/Reveal';
import { Head, PageHero } from '@/components/ui';
import { DIVISIONS, PILLARS } from '@/lib/data';
export const metadata = meta('/about/', 'About Us', 'TECH172 is one ecosystem combining technology, digital marketing, AI, automation and creative production.', false);
export default function About() {
  return <><JsonLd data={crumbs(['About Us', '/about/'])} /><PageHero companion="about" kicker="About TECH172" title={<>ONE TEAM.<br /><span className="outline-text">ONE ECOSYSTEM.</span></>} text="We combine technology, digital marketing, artificial intelligence, automation and creative production so businesses can grow without managing five different vendors." />
    <section className="wrap grid gap-12 border-t border-line py-24 lg:grid-cols-2"><Reveal><Head kicker="Our approach" title="Create. Market. Automate. Grow." /></Reveal>
      <div className="space-y-6 text-lg leading-relaxed text-mute"><p>Growth breaks when the pieces don’t connect. A great video without distribution goes unseen. A busy ad campaign without follow-up wastes leads. A beautiful website without traffic sits quiet.</p><p>TECH172 is built so every piece feeds the next: creative that’s made for the channels, campaigns that feed automated lead flows, and technology that ties it together.</p></div></section>
    <section className="wrap border-t border-line py-24"><Head kicker="What drives us" title="Four disciplines, working as one" />
      <div className="grid gap-px bg-line md:grid-cols-4">{PILLARS.map(([t, x]) => <div key={t} className="bg-coal p-8"><h3 className="font-display text-2xl text-paper">{t}</h3><p className="mt-3 text-sm leading-relaxed text-mute">{x}</p></div>)}</div></section>
    <section className="wrap border-t border-line py-24"><Head kicker="Our divisions" title="Explore the ecosystem" />
      {DIVISIONS.map(d => <Link key={d.key} href={d.href} className="group flex flex-wrap items-baseline justify-between gap-4 border-b border-line py-8"><span className="font-display text-[clamp(1.85rem,4.5vw,3.15rem)] leading-tight transition group-hover:text-paper">TECH172 {d.sub}</span><span className="text-sm uppercase tracking-[0.14em] text-mute">{d.label}</span></Link>)}</section>
    <CTA /></>;
}
