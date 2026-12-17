import { Division } from '@/lib/data';
import { ServiceList } from './Interactive';
import { Buttons, Head } from './ui';
import CTA from './CTA';
import JsonLd from './JsonLd';
import TrackView from './TrackView';
import { crumbs, serviceLd } from '@/lib/seo';
const steps = [['Discover', 'We learn your business, customers and goals.'], ['Plan', 'We map the strategy, channels and deliverables.'], ['Build', 'We design, produce and launch.'], ['Grow', 'We measure, refine and scale what works.']];
export default function DivisionPage({ d, children }: { d: Division; children?: React.ReactNode }) {
  const zone = d.key === 'ai' ? 'intelligence' : d.key;
  const name = d.sub ? `TECH172 ${d.sub[0] + d.sub.slice(1).toLowerCase()}` : 'TECH172';
  return <>
    <JsonLd data={[serviceLd(`${name}: ${d.label}`, d.href, d.intro, d.services), crumbs([`${name}`, d.href])]} />
    <TrackView name={`${name}: ${d.label}`} category="Service" />
    <section data-companion={zone} className="relative overflow-hidden pb-20 pt-40"><div className="grid-bg absolute inset-0" />
      <div className="soft-light absolute -left-20 top-32 h-96 w-96" />
      <div className="wrap relative"><p className="kicker mb-6">{d.label}</p>
        <h1 className="font-display type-display">TECH172{d.sub && <><br /><span className="outline-text">{d.sub}</span></>}</h1>
        <p className="mb-10 mt-10 max-w-xl text-lg leading-relaxed text-mute md:text-xl">{d.intro}</p><Buttons msg={`Hi TECH172, I'd like to know more about ${d.label}.`} /></div></section>
    <section data-companion={zone} className="wrap py-20"><Head kicker="What we do" title={d.verb} /><ServiceList items={d.services} /></section>
    {children}
    <section className="wrap border-t border-line py-24"><Head kicker="How we work" title="From brief to growth" />
      <ol className="grid gap-px bg-line md:grid-cols-4">{steps.map(([t, x], i) => <li key={t} className="bg-coal p-8"><span className="kicker">Step {i + 1}</span><h3 className="font-display mt-4 text-2xl">{t}</h3><p className="mt-3 text-sm leading-relaxed text-mute">{x}</p></li>)}</ol></section>
    <CTA /></>;
}
