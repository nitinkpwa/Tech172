'use client';
import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { wa } from '@/lib/data';
const words = ['WE', 'BUILD', 'WHAT’S', 'NEXT.'];
const ease = [.22, 1, .36, 1] as const;
export default function Hero() {
  return <section className="relative flex min-h-[100svh] items-end overflow-hidden pb-16 pt-32">
    <div className="grid-bg absolute inset-0" />
    <motion.div aria-hidden className="absolute -right-48 top-8 h-[38rem] w-[38rem] rounded-full border border-acid/25" animate={{ rotate: 360 }} transition={{ duration: 50, repeat: Infinity, ease: 'linear' }}>
      <span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-acid shadow-[0_0_24px_#ffffff]" /></motion.div>
    <div aria-hidden className="absolute -right-10 top-40 h-96 w-96 rounded-full bg-acid/15 blur-[110px]" />
    <div className="wrap relative w-full">
      <p className="mb-8 text-sm text-white/50">Create. Market. Automate. Grow.</p>
      <h1 className="font-display text-[16vw] font-bold leading-[.85] md:text-[10.5vw]">{words.map((w, i) =>
        <span key={w} className="mr-[.2em] inline-block overflow-hidden align-bottom"><motion.span className={`inline-block ${i > 1 ? 'outline-text' : ''}`} initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ delay: .1 + i * .12, duration: .9, ease }}>{w}</motion.span></span>)}</h1>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .8, duration: .7 }} className="mt-10 grid items-end gap-8 md:grid-cols-[1fr_auto]">
        <p className="max-w-md text-lg text-white/60">Technology, intelligence and creativity working together to move businesses forward.</p>
        <div className="flex flex-wrap gap-4"><a href="#ecosystem" className="btn btn-acid">Explore Our Universe <ArrowDown size={18} /></a>
          <a href={wa('Hi TECH172, I would like to discuss a project.')} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">Let&apos;s Talk</a></div></motion.div>
    </div></section>;
}
