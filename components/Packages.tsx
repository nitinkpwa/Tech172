import { Check, Info } from 'lucide-react';
import { PACKAGES, wa } from '@/lib/data';
import { Head } from './ui';
export default function Packages() {
  return <section id="packages" className="wrap border-t border-line py-24">
    <Head kicker="Monthly retainers" title="Marketing packages" />
    <p className="mb-12 inline-flex items-center gap-2 border border-acid/40 bg-acid/5 px-4 py-3 text-sm text-acid"><Info size={16} /> Advertising budget is excluded from all packages.</p>
    <div className="grid gap-4 lg:grid-cols-3">{PACKAGES.map(p => <div key={p.name} className={`relative flex flex-col border p-8 ${p.featured ? 'border-acid bg-acid/[.04]' : 'border-line bg-coal/50'}`}>
      {p.featured && <span className="absolute right-6 top-6 bg-acid px-2 py-1 text-xs font-bold text-ink">Most complete</span>}
      <h3 className="font-display text-2xl font-bold">{p.name}</h3>
      <p className="mt-6 font-display text-4xl font-bold">₹{p.price}<span className="text-base font-normal text-white/50"> / month</span></p>
      <p className="mt-2 text-xs text-white/50">Monthly retainer. Ad budget not included.</p>
      <ul className="my-8 flex-1 space-y-3 text-sm">{p.items.map(i => <li key={i} className="flex gap-3"><Check size={16} className="mt-0.5 shrink-0 text-acid" />{i}</li>)}</ul>
      <a href={wa(`Hi TECH172, I'm interested in the ${p.name} package (₹${p.price}/month).`)} target="_blank" rel="noopener noreferrer" className={`btn justify-center ${p.featured ? 'btn-acid' : 'btn-ghost'}`}>Enquire on WhatsApp</a>
    </div>)}</div></section>;
}
