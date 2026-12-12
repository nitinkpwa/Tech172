import { Check, Info } from 'lucide-react';
import { PACKAGES, wa } from '@/lib/data';
import { Head } from './ui';
export default function Packages() {
  return <section id="packages" className="wrap border-t border-line py-24">
    <Head kicker="Monthly retainers" title="Marketing packages" />
    <p className="mb-12 inline-flex items-center gap-2 border border-white/15 bg-white/[0.03] px-4 py-3 text-sm text-mute"><Info size={16} /> Advertising budget is excluded from all packages.</p>
    <div className="grid gap-4 lg:grid-cols-3">{PACKAGES.map(p => <div key={p.name} data-service={p.name} className={`relative flex flex-col border p-8 ${p.featured ? 'border-paper/35 bg-white/[0.03]' : 'border-line bg-coal/80'}`}>
      {p.featured && <span className="absolute right-6 top-6 bg-acid px-2 py-1 text-[0.65rem] font-medium uppercase tracking-[0.14em] text-ink">Most complete</span>}
      <h3 className="font-display pr-24 text-3xl">{p.name}</h3>
      <p className="mt-6 font-display text-4xl">₹{p.price}<span className="font-sans text-base font-normal text-mute"> / month</span></p>
      <p className="mt-2 text-xs text-mute">Monthly retainer. Ad budget not included.</p>
      <ul className="my-8 flex-1 space-y-3 text-sm">{p.items.map(i => <li key={i} className="flex gap-3"><Check size={16} className="mt-0.5 shrink-0 text-acid" />{i}</li>)}</ul>
      <a href={wa(`Hi TECH172, I'm interested in the ${p.name} package (₹${p.price}/month).`)} target="_blank" rel="noopener noreferrer" className={`btn justify-center ${p.featured ? 'btn-acid' : 'btn-ghost'}`}>Enquire on WhatsApp</a>
    </div>)}</div></section>;
}
