'use client';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ImageIcon, Play } from 'lucide-react';
import Link from 'next/link';
import { DIVISIONS, WORK } from '@/lib/data';
import { SERVICE_HREFS } from '@/lib/services';
export function ServiceList({ items }: { items: string[] }) {
  return <ul>{items.map((s, i) => {
    const href = SERVICE_HREFS[s];
    const label = <span className="min-w-0 font-display text-[clamp(1.4rem,2.8vw,2.45rem)] leading-tight text-paper/90 transition duration-300 group-hover:text-paper">{s}</span>;
    return <motion.li key={s} initial={{ opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * .04 }}
      data-service={s} className="group flex items-baseline gap-6 border-b border-line py-4 md:py-5">
      {href ? <Link href={href} className="min-w-0">{label}</Link> : label}
    </motion.li>;
  })}</ul>;
}
export function ServiceTabs() {
  const [a, setA] = useState(0);
  return <div><div className="mb-8 flex flex-wrap gap-2 sm:mb-10" role="tablist">{DIVISIONS.map((d, i) =>
    <button key={d.key} role="tab" aria-selected={i === a} data-service={d.label} onClick={() => setA(i)} className={`min-h-11 border px-3 py-2 text-[0.62rem] uppercase tracking-[0.12em] transition sm:px-4 sm:text-[0.68rem] sm:tracking-[0.14em] ${i === a ? 'border-acid bg-acid text-ink' : 'border-line text-mute hover:text-paper'}`}>{d.label}</button>)}</div>
    <AnimatePresence mode="wait"><motion.div key={a} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><ServiceList items={DIVISIONS[a].services} /></motion.div></AnimatePresence></div>;
}
const spans = ['md:col-span-4', 'md:col-span-2', 'md:col-span-2', 'md:col-span-4', 'md:col-span-3', 'md:col-span-3'];
export function WorkGrid({ filter = false }: { filter?: boolean }) {
  const [f, setF] = useState('All'); const cats = ['All', ...DIVISIONS.map(d => d.label)];
  const items = WORK.filter(w => f === 'All' || w.div === f);
  return <>{filter && <div className="mb-10 flex flex-wrap gap-2">{cats.map(c => <button key={c} onClick={() => setF(c)} className={`border px-4 py-2 text-[0.68rem] uppercase tracking-[0.14em] transition ${c === f ? 'border-acid bg-acid text-ink' : 'border-line text-mute hover:text-paper'}`}>{c}</button>)}</div>}
    <div className="grid gap-4 md:grid-cols-6">{items.map((w, i) => <motion.article layout key={w.t} data-service={w.t} className={`group relative h-72 overflow-hidden border border-line md:h-96 ${spans[i % 6]}`}>
      <div className="absolute inset-0 transition duration-700 group-hover:scale-105" style={{ background: w.bg }} /><div className="grid-bg absolute inset-0 opacity-50" />
      <div className="absolute inset-0 grid place-items-center"><span className="grid h-16 w-16 place-items-center rounded-full border border-white/20 text-paper/70 transition group-hover:border-paper group-hover:text-paper">{w.video ? <Play size={22} /> : <ImageIcon size={22} />}</span></div>
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink to-transparent p-6"><p className="text-xs uppercase tracking-[0.14em] text-mute">{w.div}</p>
        <h3 className="font-display text-2xl">{w.t}</h3><p className="mt-1 text-xs text-paper/80 opacity-0 transition group-hover:opacity-100">Case study coming soon</p></div>
    </motion.article>)}</div></>;
}
