import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Hero from '@/components/Hero';
import CTA from '@/components/CTA';
import Reveal from '@/components/Reveal';
import { ServiceTabs, WorkGrid } from '@/components/Interactive';
import { Head } from '@/components/ui';
import { DIVISIONS, INDUSTRIES, PILLARS } from '@/lib/data';
const visual: Record<string, React.ReactNode> = {
  tech: <div className="grid-bg absolute inset-0 opacity-80" />,
  ai: <div className="absolute inset-0 grid place-items-center">{[1, 2, 3].map(i => <span key={i} className="absolute animate-ping rounded-full border border-acid/30" style={{ width: i * 80, height: i * 80, animationDuration: `${2 + i}s` }} />)}</div>,
  creative: <div className="absolute inset-6 border border-white/10"><span className="absolute left-3 top-3 h-2 w-2 animate-pulse rounded-full bg-white" /><span className="absolute right-3 top-2 text-[10px] text-white/40">REC 4K</span></div>,
};
export default function Home() {
  const all = DIVISIONS.flatMap(d => d.services);
  return <>
    <Hero />
    <div className="overflow-hidden border-y border-line py-5"><div className="marquee font-display text-2xl font-bold text-white/25 md:text-4xl">{[...all, ...all].map((s, i) => <span key={i} className="px-6">{s} <span className="text-acid">/</span></span>)}</div></div>
    <section id="ecosystem" className="wrap scroll-mt-16 py-24 md:py-32"><Head kicker="The TECH172 ecosystem" title={<>Three divisions.<br />One growth engine.</>} />
      <div className="grid gap-4 md:grid-cols-3">{DIVISIONS.map(d => <Link key={d.key} href={d.href} className="group relative flex min-h-[26rem] flex-col justify-end overflow-hidden border border-line bg-coal/60 p-8 transition hover:border-acid">
        {visual[d.key]}<div className="relative"><p className="text-sm text-acid">{d.label}</p>
          <h3 className="font-display mt-3 text-3xl font-bold leading-none">TECH172{d.sub && <><br />{d.sub}</>}</h3>
          <p className="mt-4 max-w-xs text-sm text-white/55">{d.intro}</p>
          <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold transition group-hover:text-acid">Explore division <ArrowUpRight size={16} className="transition group-hover:rotate-45" /></span></div></Link>)}</div></section>
    <section className="wrap border-t border-line py-24 md:py-32"><Head kicker="What we do" title="Everything your growth needs, under one roof." /><ServiceTabs /></section>
    <section className="wrap border-t border-line py-24 md:py-32"><div className="flex flex-wrap items-end justify-between gap-6"><Head kicker="Our work" title="Selected projects" /><Link href="/work/" className="btn btn-ghost mb-12">View all work</Link></div><WorkGrid /></section>
    <section className="border-t border-line py-24 md:py-32"><div className="wrap"><Head kicker="Industries" title="Who we work with" />
      <div className="grid border-l border-t border-line sm:grid-cols-2 lg:grid-cols-4">{INDUSTRIES.map(i => <div key={i} className="group border-b border-r border-line p-8 transition hover:bg-acid"><p className="font-display text-xl font-bold transition group-hover:text-ink md:text-2xl">{i}</p></div>)}</div></div></section>
    <section className="relative overflow-hidden border-t border-line py-24 md:py-32"><div className="absolute -left-20 bottom-0 h-96 w-96 rounded-full bg-acid/10 blur-[120px]" />
      <div className="wrap relative grid gap-16 lg:grid-cols-2"><Reveal><p className="mb-4 text-sm text-acid">Why TECH172</p><h2 className="font-display text-4xl font-bold leading-[.95] md:text-6xl">MORE THAN AN AGENCY. <span className="outline-text">A COMPLETE GROWTH ECOSYSTEM.</span></h2>
        <p className="mt-8 max-w-lg text-lg text-white/60">Most businesses juggle a web developer, an ad agency, a video team and a CRM vendor who never talk to each other. We bring them into one team: the reel we shoot runs in the campaign we manage, every lead lands in an automated WhatsApp flow, and the website converts the click.</p></Reveal>
        <div className="grid gap-px self-end bg-line sm:grid-cols-2">{PILLARS.map(([t, x]) => <div key={t} className="bg-ink p-8"><h3 className="font-display text-xl font-bold text-acid">{t}</h3><p className="mt-3 text-sm text-white/55">{x}</p></div>)}</div></div></section>
    <CTA /></>;
}
