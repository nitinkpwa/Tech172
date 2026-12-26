import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Hero from '@/components/Hero';
import CTA from '@/components/CTA';
import Reveal from '@/components/Reveal';
import { ServiceTabs, WorkGrid } from '@/components/Interactive';
import { Head } from '@/components/ui';
import { BRAND, divisionBrandName } from '@/lib/brand';
import { DIVISIONS, INDUSTRIES, PILLARS } from '@/lib/data';

const worlds: Record<string, { name: string; place: string }> = {
  tech: { name: 'Technology & Digital Marketing', place: '-left-16 -top-16 h-44 w-44' },
  ai: { name: 'AI, Automation & Smart Systems', place: '-right-20 top-10 h-52 w-52' },
  creative: { name: 'Visual Production, Design & Content', place: '-bottom-16 left-8 h-40 w-40' },
};
export default function Home() {
  return <>
    <Hero />
    <section id="ecosystem" className="relative scroll-mt-16 overflow-hidden py-16 sm:py-24 md:py-40">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <span className="absolute left-1/2 top-24 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full border border-white/[0.06] md:h-[42rem] md:w-[42rem]" />
        <span className="absolute -left-24 bottom-8 h-56 w-56 rounded-full border border-white/[0.05]" />
        <span className="absolute right-[8%] top-[14%] h-2.5 w-2.5 rounded-full bg-paper/25" />
      </div>
      <div className="wrap relative">
        <p className="kicker mb-5">The {BRAND} universe</p>
        <h2 className="font-display type-universe max-w-5xl">One Universe.<br />Three Worlds.<br />Infinite Possibilities.</h2>
        <div className="mt-12 grid gap-4 sm:mt-16 md:mt-24 md:grid-cols-3">{DIVISIONS.map(d => <Link key={d.key} href={d.href} data-service={d.label} className="group relative flex min-h-[18rem] flex-col justify-end overflow-hidden border border-line bg-coal/80 p-6 transition hover:border-paper/30 sm:min-h-[22rem] sm:p-8 md:min-h-[26rem]">
          <span aria-hidden className={`pointer-events-none absolute rounded-full border border-white/[0.08] ${worlds[d.key].place}`} />
          <div className="relative min-w-0"><p className="kicker">{worlds[d.key].name}</p>
            <h3 className="font-display mt-3 text-[clamp(1.65rem,3vw,2.5rem)] leading-tight">{divisionBrandName(d.key as 'tech' | 'ai' | 'creative')}</h3>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-mute">{d.intro}</p>
            <span className="mt-6 inline-flex min-h-11 items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-mute transition group-hover:text-paper">Explore division <ArrowUpRight size={16} className="transition group-hover:rotate-45" /></span></div></Link>)}</div>
      </div>
    </section>
    <section data-companion="tech" className="wrap border-t border-line py-14 sm:py-20 md:py-32"><Head kicker="What we do" title="Everything your growth needs, under one roof." /><ServiceTabs /></section>
    <section data-companion="work" className="wrap border-t border-line py-14 sm:py-20 md:py-32"><div className="mb-8 flex flex-col gap-4 sm:mb-0 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-6"><Head kicker="Our work" title="Selected projects" /><Link href="/work/" className="btn btn-ghost w-full sm:mb-12 sm:w-auto">View all work</Link></div><WorkGrid /></section>
    <section data-companion="industries" className="border-t border-line py-20 sm:py-24 md:py-32"><div className="wrap"><Head kicker="Industries" title="Who we work with" />
      <div className="grid border-l border-t border-line sm:grid-cols-2 lg:grid-cols-4">{INDUSTRIES.map(i => <div key={i} data-service={i} className="group border-b border-r border-line p-5 transition hover:bg-acid sm:p-8"><p className="font-display text-[clamp(1.25rem,2.4vw,1.7rem)] leading-tight transition group-hover:text-ink">{i}</p></div>)}</div></div></section>
    <section data-companion="about" className="relative overflow-hidden border-t border-line py-14 sm:py-20 md:py-32"><div className="soft-light absolute -left-20 bottom-0 h-96 w-96" />
      <div className="wrap relative grid gap-10 sm:gap-16 lg:grid-cols-2"><Reveal><p className="kicker mb-4">Why {BRAND}</p><h2 className="font-display type-section">MORE THAN AN AGENCY. <span className="outline-text">A COMPLETE GROWTH ECOSYSTEM.</span></h2>
        <p className="mt-6 max-w-lg text-base leading-relaxed text-mute sm:mt-8 sm:text-lg">Most businesses juggle a web developer, an ad agency, a video team and a CRM vendor who never talk to each other. We bring them into one team: the reel we shoot runs in the campaign we manage, every lead lands in an automated WhatsApp flow, and the website converts the click.</p></Reveal>
        <div className="grid gap-px self-end bg-line sm:grid-cols-2">{PILLARS.map(([t, x]) => <div key={t} className="bg-coal p-5 sm:p-8"><h3 className="font-display text-xl text-paper sm:text-2xl">{t}</h3><p className="mt-3 text-sm leading-relaxed text-mute">{x}</p></div>)}</div></div></section>
    <div data-companion="contact"><CTA /></div></>;
}
