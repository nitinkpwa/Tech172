'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Download, MessageCircle } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import { Head } from '@/components/ui';
import { BRAND_INTELLIGENCE } from '@/lib/brand';
import { wa } from '@/lib/data';
import {
  HANDSOFF_DASHBOARD_ACCESS_MESSAGE,
  HANDSOFF_DEMO_MESSAGE,
  HANDSOFF_GUIDE,
  HANDSOFF_INDUSTRIES,
  HANDSOFF_MODULES,
  HANDSOFF_ONBOARDING,
  HANDSOFF_PATH,
  HANDSOFF_SCORE,
  HANDSOFF_STACK,
  HANDSOFF_STAGES,
  HANDSOFF_STEPS,
} from '@/lib/handsoff';

export default function HandsOffLanding() {
  const [active, setActive] = useState(0);
  const module = HANDSOFF_MODULES[active];

  return <>
    <section data-companion="handsoff" className="relative overflow-hidden pb-16 pt-28 sm:pb-20 sm:pt-36 md:pt-40">
      <div className="grid-bg absolute inset-0" />
      <div className="soft-light absolute -right-16 top-16 h-80 w-80" />
      <div className="wrap relative grid items-end gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div className="min-w-0">
          <Breadcrumbs items={[[BRAND_INTELLIGENCE, '/intelligence/'], ['HandsOff.ai', HANDSOFF_PATH]]} />
          <p className="kicker mb-5">A {BRAND_INTELLIGENCE} product</p>
          <p className="mb-4 text-sm tracking-[0.18em] text-mute">HandsOff.ai · WhatsApp AI CRM</p>
          <h1 className="font-display type-display">Your WhatsApp Leads.<br /><span className="outline-text">On Autopilot.</span></h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-mute sm:mt-8 sm:text-lg">HandsOff.ai captures every WhatsApp lead, understands buying intent with AI, automates follow-ups and helps your sales team focus on the opportunities that matter.</p>
          <div className="mt-8 flex w-full max-w-xl flex-col gap-3 sm:mt-10 sm:flex-row sm:flex-wrap">
            <a href={wa(HANDSOFF_DEMO_MESSAGE)} target="_blank" rel="noopener noreferrer" className="btn btn-acid w-full sm:w-auto"><MessageCircle size={18} /> Book a Demo</a>
            <a href="#features" className="btn btn-ghost w-full sm:w-auto">Explore Features</a>
            <a href={wa(HANDSOFF_DASHBOARD_ACCESS_MESSAGE)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost w-full sm:w-auto"><MessageCircle size={18} /> Request Dashboard Access</a>
          </div>
        </div>
        <figure className="overflow-hidden border border-line bg-coal/70">
          <img src="/handsoff/inbox.png" alt="HandsOff.ai Inbox dashboard with campaign analytics and lead pipeline" width={824} height={400} className="h-auto w-full" />
        </figure>
      </div>
    </section>

    <section className="wrap border-t border-line py-14 sm:py-20 md:py-24">
      <Head kicker="How it works" title="One lead, four steps." />
      <ol className="grid gap-px bg-line md:grid-cols-4">{HANDSOFF_STEPS.map(step => <li key={step.title} className="bg-coal p-5 sm:p-8">
        <span className="kicker">Step {step.n}</span>
        <h3 className="font-display mt-4 text-2xl">{step.title}</h3>
        <p className="mt-3 text-sm leading-relaxed text-mute">{step.text}</p>
      </li>)}</ol>
    </section>

    <section id="features" className="wrap scroll-mt-24 border-t border-line py-14 sm:py-20 md:py-24">
      <Head kicker="Nine modules" title="The workspace your team actually opens." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{HANDSOFF_MODULES.map((item, i) =>
        <button key={item.id} type="button" onClick={() => setActive(i)} aria-pressed={i === active} className={`border p-5 text-left transition sm:p-6 ${i === active ? 'border-paper bg-paper text-ink' : 'border-line text-paper hover:border-paper/30'}`}>
          <p className={`text-[0.65rem] uppercase tracking-[0.16em] ${i === active ? 'text-ink/60' : 'text-mute'}`}>Module {i + 1} of 9</p>
          <h3 className="font-display mt-3 text-2xl">{item.name}</h3>
          <p className={`mt-2 text-sm ${i === active ? 'text-ink/70' : 'text-mute'}`}>{item.short}</p>
        </button>)}</div>
      <div className="mt-8 grid gap-8 border border-line bg-coal/60 p-5 sm:p-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div>
          <p className="kicker mb-3">{module.name}</p>
          <h3 className="font-display text-3xl">{module.short}</h3>
          <p className="mt-4 text-sm leading-relaxed text-mute sm:text-base">{module.text}</p>
        </div>
        {module.shot
          ? <img src={module.shot} alt={module.alt} width={824} height={400} className="h-auto w-full border border-line" />
          : <div className="border border-line bg-ink/60 p-5 text-sm leading-relaxed text-mute">
              <p className="kicker mb-3">Website embed</p>
              <p>Paste the HandsOff.ai chat bubble before the closing body tag. Visitor messages arrive in the same Inbox.</p>
              <pre className="mt-4 overflow-x-auto text-xs text-paper/80">{`<script>
  window.T172Config = { phone: "91XXXXXXXXXX", message: "Hi!", brand: "HandsOff.ai" };
</script>
<script src="https://engine.tech172.workers.dev/widget.js" async></script>`}</pre>
            </div>}
      </div>
    </section>

    <section className="wrap border-t border-line py-14 sm:py-20 md:py-24">
      <Head kicker="AI lead qualification" title="A score your team can act on." />
      <div className="grid gap-8 lg:grid-cols-[1fr_0.9fr] lg:items-start">
        <div className="grid gap-px bg-line sm:grid-cols-2">{HANDSOFF_SCORE.map(item => <article key={item.label} className="bg-coal p-5 sm:p-7">
          <p className="kicker">{item.weight}</p>
          <h3 className="font-display mt-3 text-2xl">{item.label}</h3>
          <p className="mt-3 text-sm leading-relaxed text-mute">{item.text}</p>
        </article>)}</div>
        <img src="/handsoff/scoring.png" alt="HandsOff.ai lead scoring thresholds and custom scoring prompt" width={452} height={420} className="h-auto w-full border border-line" />
      </div>
      <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{HANDSOFF_STAGES.map(stage => <article key={stage.name} className="border border-line p-5">
        <h3 className="font-display text-xl">{stage.name}</h3>
        <p className="mt-2 text-sm leading-relaxed text-mute">{stage.text}</p>
      </article>)}</div>
    </section>

    <section className="wrap border-t border-line py-14 sm:py-20">
      <Head kicker="Conversation view" title="The chat, the score and the next action." />
      <img src="/handsoff/chat.png" alt="HandsOff.ai chat view with AI summary, lead score and reply box" width={824} height={400} className="h-auto w-full border border-line" />
    </section>

    <section className="wrap border-t border-line py-14 sm:py-20 md:py-24">
      <Head kicker="Industry applications" title="Built for teams that sell on WhatsApp." />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{HANDSOFF_INDUSTRIES.map(item => <article key={item.name} className="border border-line p-5 sm:p-6">
        <h3 className="font-display text-2xl">{item.name}</h3>
        <p className="mt-3 text-sm leading-relaxed text-mute">{item.text}</p>
      </article>)}</div>
    </section>

    <section className="wrap border-t border-line py-14 sm:py-20">
      <Head kicker="Technology" title="The stack named in the product guide." />
      <div className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">{HANDSOFF_STACK.map(item => <article key={item.label} className="bg-coal p-5 sm:p-7">
        <p className="kicker">{item.label}</p>
        <h3 className="font-display mt-3 text-2xl">{item.text}</h3>
      </article>)}</div>
    </section>

    <section className="wrap border-t border-line py-14 sm:py-20 md:py-24">
      <Head kicker="Getting started" title="Go live in three steps." />
      <ol className="grid gap-px bg-line md:grid-cols-3">{HANDSOFF_ONBOARDING.map(step => <li key={step.n} className="bg-coal p-5 sm:p-8">
        <span className="kicker">Step {step.n}</span>
        <h3 className="font-display mt-4 text-2xl">{step.title}</h3>
        <p className="mt-3 text-sm leading-relaxed text-mute">{step.text}</p>
      </li>)}</ol>
    </section>

    <section className="wrap border-t border-line py-14 sm:py-20">
      <div className="grid gap-8 border border-line bg-coal/70 p-6 sm:p-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
        <div>
          <p className="kicker mb-4">User guide</p>
          <h2 className="font-display type-section">Download the HandsOff.ai user guide.</h2>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-mute sm:text-base">The guide covers the nine modules, lead scoring, daily routine and the three steps to go live.</p>
        </div>
        <a href={HANDSOFF_GUIDE} download="HandsOff-User-Guide.pdf" className="btn btn-acid w-full lg:w-auto"><Download size={18} /> Download User Guide</a>
      </div>
    </section>

    <section className="relative overflow-hidden border-t border-line py-20 sm:py-28">
      <div className="grid-bg absolute inset-0" />
      <div className="wrap relative flex flex-col items-center text-center">
        <p className="kicker mb-5">HandsOff.ai</p>
        <h2 className="font-display type-display mb-8">Let AI handle the follow-ups.<br /><span className="outline-text">You handle the business.</span></h2>
        <div className="flex w-full max-w-md flex-col gap-3 sm:w-auto sm:max-w-none sm:flex-row">
          <a href={wa(HANDSOFF_DEMO_MESSAGE)} target="_blank" rel="noopener noreferrer" className="btn btn-acid w-full sm:w-auto"><MessageCircle size={18} /> Book a Demo</a>
          <Link href="/contact/" className="btn btn-ghost w-full sm:w-auto">Talk to Our Team <ArrowUpRight size={16} /></Link>
        </div>
      </div>
    </section>
  </>;
}
