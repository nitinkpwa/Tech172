'use client';
import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { wa } from '@/lib/data';
const ease = [.22, 1, .36, 1] as const;
const lines = [
  { text: 'WE BUILD', outline: false },
  { text: 'WHAT’S NEXT.', outline: true },
];
export default function Hero() {
  return <section data-companion="home" className="relative flex min-h-[100svh] items-end overflow-hidden pb-24 pt-28 sm:pb-28 sm:pt-32">
    <div className="hero-sky" aria-hidden="true">
      <div className="hero-stars" />
      <div className="hero-stars-dim" />
      <span className="hero-twinkle" style={{ top: '16%', left: '73%' }} />
      <span className="hero-twinkle hero-twinkle-b" style={{ top: '8%', left: '89%' }} />
      <span className="hero-twinkle hero-twinkle-c" style={{ top: '33%', left: '57%' }} />
      <span className="hero-arc hero-arc-a" />
      <span className="hero-arc hero-arc-b" />
      <span className="hero-planet hero-planet-a" />
      <span className="hero-planet hero-planet-b" />
    </div>
    <div className="wrap relative w-full">
      <div className="max-w-3xl">
        <p className="kicker mb-5 sm:mb-6 md:mb-8">Create. Market. Automate. Grow.</p>
        <h1 className="font-display type-hero-lines">{lines.map((line, i) =>
          <span key={line.text} className="block overflow-hidden"><motion.span className={`block py-[0.06em] ${line.outline ? 'hero-outline' : ''}`} initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ delay: .08 + i * .14, duration: .9, ease }}>{line.text}</motion.span></span>)}</h1>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .55, duration: .7 }}>
          <p className="mt-6 max-w-md text-base leading-relaxed text-mute sm:mt-8 sm:text-lg md:mt-10">Technology, intelligence and creativity working together to move businesses forward.</p>
          <div className="mt-7 flex w-full max-w-md flex-col gap-3 sm:mt-8 sm:max-w-none sm:flex-row sm:flex-wrap sm:gap-4">
            <a href="#ecosystem" className="btn btn-acid w-full sm:w-auto">Explore Our Universe <ArrowDown size={18} /></a>
            <a href={wa(`Hi ${BRAND}, I would like to discuss a project.`)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost w-full sm:w-auto">Let&apos;s Talk</a>
          </div>
        </motion.div>
      </div>
    </div>
  </section>;
}
