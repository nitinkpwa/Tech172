import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Division } from '@/lib/data';
import { Buttons, Head } from './ui';
import ServiceCta from './ServiceCta';
import JsonLd from './JsonLd';
import TrackView from './TrackView';
import Breadcrumbs from './Breadcrumbs';
import { crumbs, pageLd, serviceLd } from '@/lib/seo';
import { DIVISION_META, servicesByDivision, type DivisionKey } from '@/lib/services';

const steps = [['Discover', 'We learn your business, customers and goals.'], ['Plan', 'We map the strategy, channels and deliverables.'], ['Build', 'We design, produce and launch.'], ['Grow', 'We measure, refine and scale what works.']];

const extras: Record<string, string[]> = {
  tech: ['Digital Strategy'],
  ai: ['Lead Management', 'Automated Follow-ups', 'Custom AI Solutions', 'Business Intelligence'],
  creative: ['Motion Graphics', 'Typography Animation', 'Sound Effects & Sound Design', 'Colour Grading', 'Creative Campaigns'],
};

export default function DivisionPage({ d, children }: { d: Division; children?: React.ReactNode }) {
  const zone = d.key === 'ai' ? 'intelligence' : d.key;
  const divisionKey: DivisionKey = d.key === 'ai' ? 'intelligence' : d.key === 'creative' ? 'creative' : 'tech';
  const name = d.sub ? `TECH172 ${d.sub[0] + d.sub.slice(1).toLowerCase()}` : 'TECH172';
  const pages = servicesByDivision(divisionKey);
  const others = (Object.keys(DIVISION_META) as DivisionKey[]).filter(k => k !== divisionKey);

  return <>
    <JsonLd data={[
      pageLd(`${name} | ${d.label}`, d.href, d.intro),
      serviceLd(`${name}: ${d.label}`, d.href, d.intro, d.services),
      crumbs([`${name}`, d.href]),
    ]} />
    <TrackView name={`${name}: ${d.label}`} category="Service" />
    <section data-companion={zone} className="relative overflow-hidden pb-20 pt-40"><div className="grid-bg absolute inset-0" />
      <div className="soft-light absolute -left-20 top-32 h-96 w-96" />
      <div className="wrap relative">
        <Breadcrumbs items={[[name, d.href]]} />
        <p className="kicker mb-6">{d.label}</p>
        <h1 className="font-display type-display">TECH172{d.sub && <><br /><span className="outline-text">{d.sub}</span></>}</h1>
        <p className="mb-10 mt-10 max-w-xl text-lg leading-relaxed text-mute md:text-xl">{d.intro}</p>
        <Buttons msg={`Hi TECH172, I'd like to know more about ${d.label}.`} />
      </div>
    </section>
    <section data-companion={zone} className="wrap py-20">
      <Head kicker="What we do" title={d.verb} />
      <p className="mb-10 max-w-2xl text-mute">Each service below has its own page, with the problems it solves, the deliverables and a WhatsApp enquiry written for that work.</p>
      <div className="grid gap-4 md:grid-cols-2">{pages.map(s => <Link key={s.path} href={s.path} data-service={s.name} className="group border border-line p-6 transition hover:border-paper/30">
        <h2 className="font-display text-2xl md:text-3xl">{s.navLabel}</h2>
        <p className="mt-3 text-sm leading-relaxed text-mute">{s.intro}</p>
        <span className="mt-5 inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-mute transition group-hover:text-paper">Open service <ArrowUpRight size={14} /></span>
      </Link>)}</div>
      {extras[d.key] && <div className="mt-12">
        <p className="kicker mb-4">Also available in this division</p>
        <ul className="flex flex-wrap gap-3">{extras[d.key].map(item => <li key={item} data-service={item} className="border border-line px-4 py-2 text-sm text-mute">{item}</li>)}</ul>
      </div>}
    </section>
    {children}
    <section className="wrap border-t border-line py-24"><Head kicker="How we work" title="From brief to growth" />
      <ol className="grid gap-px bg-line md:grid-cols-4">{steps.map(([t, x], i) => <li key={t} className="bg-coal p-8"><span className="kicker">Step {i + 1}</span><h3 className="font-display mt-4 text-2xl">{t}</h3><p className="mt-3 text-sm leading-relaxed text-mute">{x}</p></li>)}</ol></section>
    <section className="wrap border-t border-line py-20">
      <Head kicker="The ecosystem" title="Other TECH172 divisions" />
      <div className="grid gap-4 md:grid-cols-2">{others.map(k => <Link key={k} href={DIVISION_META[k].href} className="group border border-line p-8 transition hover:border-paper/30">
        <p className="kicker">{DIVISION_META[k].label}</p>
        <h3 className="font-display mt-3 text-3xl">{DIVISION_META[k].name}</h3>
        <span className="mt-5 inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-mute transition group-hover:text-paper">Explore <ArrowUpRight size={14} /></span>
      </Link>)}</div>
      <p className="mt-8"><Link href="/services/" className="text-sm uppercase tracking-[0.16em] text-mute transition hover:text-paper">Open the full service directory</Link></p>
    </section>
    <ServiceCta message={`Hi TECH172, I'd like to know more about ${d.label}.`} /></>;
}
