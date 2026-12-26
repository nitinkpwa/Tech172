import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { BRAND, divisionBrandFromServiceKey } from '@/lib/brand';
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
  const name = divisionBrandFromServiceKey(divisionKey);
  const outlineSub = d.sub === 'INTELLIGENCE' ? 'Intelligence' : d.sub === 'CREATIVE' ? 'Creative' : '';
  const pages = servicesByDivision(divisionKey);
  const others = (Object.keys(DIVISION_META) as DivisionKey[]).filter(k => k !== divisionKey);

  return <>
    <JsonLd data={[
      pageLd(`${name} | ${d.label}`, d.href, d.intro),
      serviceLd(`${name}: ${d.label}`, d.href, d.intro, d.services),
      crumbs([`${name}`, d.href]),
    ]} />
    <TrackView name={`${name}: ${d.label}`} category="Service" />
    <section data-companion={zone} className="relative overflow-hidden pb-14 pt-28 sm:pb-20 sm:pt-36 md:pt-40"><div className="grid-bg absolute inset-0" />
      <div className="soft-light absolute -left-20 top-32 h-96 w-96" />
      <div className="wrap relative min-w-0">
        <Breadcrumbs items={[[name, d.href]]} />
        <p className="kicker mb-5 sm:mb-6">{d.label}</p>
        <h1 className="font-display type-display">{BRAND}{outlineSub && <><br /><span className="outline-text">{outlineSub}</span></>}</h1>
        <p className="mb-8 mt-6 max-w-xl text-base leading-relaxed text-mute sm:mb-10 sm:mt-10 sm:text-lg md:text-xl">{d.intro}</p>
        <Buttons msg={`Hi ${BRAND}, I'd like to know more about ${d.label}.`} />
      </div>
    </section>
    <section data-companion={zone} className="wrap py-14 sm:py-20">
      <Head kicker="What we do" title={d.verb} />
      <p className="mb-8 max-w-2xl text-sm leading-relaxed text-mute sm:mb-10 sm:text-base">Each service below has its own page, with the problems it solves, the deliverables and a WhatsApp enquiry written for that work.</p>
      <div className="grid gap-4 md:grid-cols-2">{pages.map(s => <Link key={s.path} href={s.path} data-service={s.name} className="group border border-line p-5 transition hover:border-paper/30 sm:p-6">
        <h2 className="font-display text-xl sm:text-2xl md:text-3xl">{s.navLabel}</h2>
        <p className="mt-3 text-sm leading-relaxed text-mute">{s.intro}</p>
        <span className="mt-5 inline-flex min-h-11 items-center gap-2 text-xs uppercase tracking-[0.16em] text-mute transition group-hover:text-paper">Open service <ArrowUpRight size={14} /></span>
      </Link>)}</div>
      {extras[d.key] && <div className="mt-10 sm:mt-12">
        <p className="kicker mb-4">Also available in this division</p>
        <ul className="flex flex-wrap gap-2 sm:gap-3">{extras[d.key].map(item => <li key={item} data-service={item} className="border border-line px-3 py-2 text-sm text-mute sm:px-4">{item}</li>)}</ul>
      </div>}
    </section>
    {children}
    <section className="wrap border-t border-line py-14 sm:py-20 md:py-24"><Head kicker="How we work" title="From brief to growth" />
      <ol className="grid gap-px bg-line md:grid-cols-4">{steps.map(([t, x], i) => <li key={t} className="bg-coal p-5 sm:p-8"><span className="kicker">Step {i + 1}</span><h3 className="font-display mt-4 text-xl sm:text-2xl">{t}</h3><p className="mt-3 text-sm leading-relaxed text-mute">{x}</p></li>)}</ol></section>
    <section className="wrap border-t border-line py-14 sm:py-20">
      <Head kicker="The ecosystem" title={`Other ${BRAND} divisions`} />
      <div className="grid gap-4 md:grid-cols-2">{others.map(k => <Link key={k} href={DIVISION_META[k].href} className="group border border-line p-5 transition hover:border-paper/30 sm:p-8">
        <p className="kicker">{DIVISION_META[k].label}</p>
        <h3 className="font-display mt-3 text-2xl sm:text-3xl">{DIVISION_META[k].name}</h3>
        <span className="mt-5 inline-flex min-h-11 items-center gap-2 text-xs uppercase tracking-[0.16em] text-mute transition group-hover:text-paper">Explore <ArrowUpRight size={14} /></span>
      </Link>)}</div>
      <p className="mt-8"><Link href="/services/" className="inline-flex min-h-11 items-center text-sm uppercase tracking-[0.16em] text-mute transition hover:text-paper">Open the full service directory</Link></p>
    </section>
    <ServiceCta message={`Hi ${BRAND}, I'd like to know more about ${d.label}.`} /></>;
}
