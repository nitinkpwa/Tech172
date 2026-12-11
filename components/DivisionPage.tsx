import { Division } from '@/lib/data';
import { ServiceList } from './Interactive';
import { Buttons, Head } from './ui';
import CTA from './CTA';
const steps = [['Discover', 'We learn your business, customers and goals.'], ['Plan', 'We map the strategy, channels and deliverables.'], ['Build', 'We design, produce and launch.'], ['Grow', 'We measure, refine and scale what works.']];
export default function DivisionPage({ d, children }: { d: Division; children?: React.ReactNode }) {
  return <>
    <section className="relative overflow-hidden pb-20 pt-40"><div className="grid-bg absolute inset-0" />
      <div className="absolute -left-20 top-32 h-96 w-96 rounded-full bg-acid/15 blur-[120px]" />
      <div className="wrap relative"><p className="mb-6 text-sm text-acid">{d.label}</p>
        <h1 className="font-display text-[15vw] font-bold leading-[.85] md:text-[10vw]">TECH172{d.sub && <><br /><span className="outline-text">{d.sub}</span></>}</h1>
        <p className="mb-10 mt-10 max-w-xl text-lg text-white/60 md:text-xl">{d.intro}</p><Buttons msg={`Hi TECH172, I'd like to know more about ${d.label}.`} /></div></section>
    <section className="wrap py-20"><Head kicker="What we do" title={d.verb} /><ServiceList items={d.services} /></section>
    {children}
    <section className="wrap border-t border-line py-24"><Head kicker="How we work" title="From brief to growth" />
      <ol className="grid gap-px bg-line md:grid-cols-4">{steps.map(([t, x], i) => <li key={t} className="bg-ink p-8"><span className="text-sm text-acid">Step {i + 1}</span><h3 className="font-display mt-4 text-2xl font-bold">{t}</h3><p className="mt-3 text-sm text-white/55">{x}</p></li>)}</ol></section>
    <CTA /></>;
}
