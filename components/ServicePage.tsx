import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import FaqList from '@/components/FaqList';
import JsonLd from '@/components/JsonLd';
import ServiceCta from '@/components/ServiceCta';
import TrackView from '@/components/TrackView';
import { Buttons, Head } from '@/components/ui';
import { crumbs, pageLd, serviceLd } from '@/lib/seo';
import { DIVISION_META, getService, type ServicePageData } from '@/lib/services';

function Hero({ s }: { s: ServicePageData }) {
  const div = DIVISION_META[s.division];
  const crumbsItems: [string, string][] = s.division === 'tech'
    ? [['Services', '/services/'], [s.name, s.path]]
    : [[div.name, div.href], [s.name, s.path]];

  const title = <>{s.h1}{s.h1Outline && <><br /><span className="outline-text">{s.h1Outline}</span></>}</>;

  if (s.layout === 'split') {
    return <section data-companion={div.companion} className="relative overflow-hidden pb-20 pt-36">
      <div className="grid-bg absolute inset-0" />
      <div className="wrap relative grid items-end gap-12 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <Breadcrumbs items={crumbsItems} />
          <p className="kicker mb-6">{s.kicker}</p>
          <h1 className="font-display type-display">{title}</h1>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-mute">{s.intro}</p>
          <div className="mt-10"><Buttons msg={s.waMessage} /></div>
        </div>
        <aside className="border border-line bg-coal/70 p-8">
          <p className="kicker mb-4">{div.name}</p>
          <p className="font-display text-3xl leading-tight">{s.name}</p>
          <p className="mt-4 text-sm leading-relaxed text-mute">{div.label}</p>
          <Link href={div.href} className="mt-8 inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-mute transition hover:text-paper">View division <ArrowUpRight size={14} /></Link>
        </aside>
      </div>
    </section>;
  }

  if (s.layout === 'index') {
    return <section data-companion={div.companion} className="relative overflow-hidden pb-20 pt-36">
      <div className="wrap relative">
        <Breadcrumbs items={crumbsItems} />
        <div className="grid gap-10 lg:grid-cols-[8rem_1fr]">
          <p className="font-display text-6xl text-paper/20 md:text-7xl">0{['tech', 'intelligence', 'creative'].indexOf(s.division) + 1}</p>
          <div>
            <p className="kicker mb-6">{s.kicker}</p>
            <h1 className="font-display type-display">{title}</h1>
            <p className="mt-8 max-w-2xl text-lg leading-relaxed text-mute">{s.intro}</p>
            <div className="mt-10"><Buttons msg={s.waMessage} /></div>
          </div>
        </div>
      </div>
    </section>;
  }

  if (s.layout === 'panel') {
    return <section data-companion={div.companion} className="relative overflow-hidden pb-16 pt-36">
      <div className="soft-light absolute -right-16 top-24 h-96 w-96" />
      <div className="wrap relative">
        <Breadcrumbs items={crumbsItems} />
        <div className="border border-line bg-coal/80 p-8 md:p-14">
          <p className="kicker mb-6">{s.kicker}</p>
          <h1 className="font-display type-display max-w-5xl">{title}</h1>
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-mute">{s.intro}</p>
          <div className="mt-10"><Buttons msg={s.waMessage} /></div>
        </div>
      </div>
    </section>;
  }

  if (s.layout === 'orbit') {
    return <section data-companion={div.companion} className="relative overflow-hidden pb-20 pt-36">
      <span aria-hidden className="pointer-events-none absolute -right-10 top-28 h-64 w-64 rounded-full border border-white/[0.08] md:h-80 md:w-80" />
      <span aria-hidden className="pointer-events-none absolute right-24 top-48 h-28 w-28 rounded-full border border-[#4AAA27]/25" />
      <div className="wrap relative">
        <Breadcrumbs items={crumbsItems} />
        <p className="kicker mb-6">{s.kicker}</p>
        <h1 className="font-display type-display max-w-5xl">{title}</h1>
        <p className="mt-8 max-w-2xl text-lg leading-relaxed text-mute">{s.intro}</p>
        <div className="mt-10"><Buttons msg={s.waMessage} /></div>
      </div>
    </section>;
  }

  return <section data-companion={div.companion} className="relative overflow-hidden pb-20 pt-36">
    <div className="grid-bg absolute inset-0" />
    <div className="soft-light absolute -left-20 top-32 h-96 w-96" />
    <div className="wrap relative">
      <Breadcrumbs items={crumbsItems} />
      <p className="kicker mb-6">{s.kicker}</p>
      <h1 className="font-display type-display">{title}</h1>
      <p className="mb-10 mt-10 max-w-2xl text-lg leading-relaxed text-mute md:text-xl">{s.intro}</p>
      <Buttons msg={s.waMessage} />
    </div>
  </section>;
}

function BlockGrid({ items, cols = 'md:grid-cols-2' }: { items: { title: string; text: string }[]; cols?: string }) {
  return <div className={`grid gap-px bg-line ${cols}`}>{items.map(item => <article key={item.title} className="bg-coal p-8">
    <h3 className="font-display text-2xl">{item.title}</h3>
    <p className="mt-3 text-sm leading-relaxed text-mute">{item.text}</p>
  </article>)}</div>;
}

export default function ServicePage({ s }: { s: ServicePageData }) {
  const div = DIVISION_META[s.division];
  const related = s.related.map(getService).filter(Boolean) as ServicePageData[];
  const crumbLd: [string, string][] = s.division === 'tech'
    ? [['Services', '/services/'], [s.name, s.path]]
    : [[div.name, div.href], [s.name, s.path]];
  const local = s.division !== 'intelligence';

  return <>
    <JsonLd data={[
      pageLd(s.seoTitle, s.path, s.seoDescription),
      serviceLd(s.name, s.path, s.seoDescription, s.serviceTypes, local),
      crumbs(...crumbLd),
    ]} />
    <TrackView name={s.name} category="Service" />
    <Hero s={s} />

    <section className="wrap border-t border-line py-20 md:py-24">
      <Head kicker="The work" title="What this service is for" />
      <p className="max-w-3xl text-lg leading-relaxed text-mute">{s.local}</p>
    </section>

    <section className="wrap border-t border-line py-20 md:py-24">
      <Head kicker="Problems" title="What usually goes wrong" />
      {s.division === 'creative'
        ? <div className="space-y-10">{s.problems.map((item, i) => <article key={item.title} className="grid gap-4 border-b border-line pb-10 md:grid-cols-[6rem_1fr]">
          <p className="font-display text-4xl text-paper/25">0{i + 1}</p>
          <div><h3 className="font-display text-3xl">{item.title}</h3><p className="mt-3 max-w-2xl text-mute">{item.text}</p></div>
        </article>)}</div>
        : <BlockGrid items={s.problems} cols="md:grid-cols-3" />}
    </section>

    <section className="wrap border-t border-line py-20 md:py-24">
      <Head kicker="Solutions" title="What we deliver" />
      {s.division === 'intelligence'
        ? <ol className="space-y-0">{s.solutions.map((item, i) => <li key={item.title} className="grid gap-4 border-b border-line py-8 md:grid-cols-[5rem_1fr_1.2fr]">
          <span className="kicker">0{i + 1}</span>
          <h3 className="font-display text-2xl">{item.title}</h3>
          <p className="text-sm leading-relaxed text-mute">{item.text}</p>
        </li>)}</ol>
        : <BlockGrid items={s.solutions} />}
    </section>

    <section className="wrap border-t border-line py-20 md:py-24">
      <Head kicker="Capabilities" title="Features that matter in practice" />
      <BlockGrid items={s.features} cols={s.layout === 'panel' ? 'md:grid-cols-2' : 'sm:grid-cols-2'} />
    </section>

    <section className="border-t border-line py-20 md:py-24">
      <div className="wrap">
        <Head kicker="Use cases" title="Where this work fits" />
        <div className="grid border-l border-t border-line sm:grid-cols-2">{s.industries.map(item => <article key={item.title} data-service={item.title} className="border-b border-r border-line p-8">
          <h3 className="font-display text-2xl">{item.title}</h3>
          <p className="mt-3 text-sm leading-relaxed text-mute">{item.text}</p>
        </article>)}</div>
      </div>
    </section>

    <section className="wrap border-t border-line py-20 md:py-24">
      <Head kicker="Process" title="How the work runs" />
      <ol className={`grid gap-px bg-line ${s.division === 'creative' ? 'md:grid-cols-2' : 'md:grid-cols-4'}`}>
        {s.process.map((item, i) => <li key={item.title} className="bg-coal p-8">
          <span className="kicker">Step {i + 1}</span>
          <h3 className="font-display mt-4 text-2xl">{item.title}</h3>
          <p className="mt-3 text-sm leading-relaxed text-mute">{item.text}</p>
        </li>)}
      </ol>
    </section>

    <section className="wrap border-t border-line py-20 md:py-24">
      <Head kicker="Why TECH172" title="Why this studio" />
      <BlockGrid items={s.why} cols="md:grid-cols-3" />
    </section>

    <section className="wrap border-t border-line py-20 md:py-24">
      <Head kicker="Work" title="Portfolio and proof" />
      <p className="max-w-2xl text-lg leading-relaxed text-mute">Public case studies are still being prepared. We do not publish invented clients, results or testimonials. You can review the current portfolio slots and ask the studio for relevant examples in conversation.</p>
      <Link href="/work/" className="btn btn-ghost mt-8">View work <ArrowUpRight size={16} /></Link>
    </section>

    <section className="wrap border-t border-line py-20 md:py-24">
      <Head kicker="Questions" title="Frequently asked questions" />
      <FaqList items={s.faqs} />
    </section>

    <section className="wrap border-t border-line py-20 md:py-24">
      <Head kicker="Related" title="Nearby services" />
      <div className="grid gap-4 md:grid-cols-2">{related.map(item => <Link key={item.path} href={item.path} data-service={item.name} className="group border border-line p-6 transition hover:border-paper/30">
        <p className="kicker">{DIVISION_META[item.division].name}</p>
        <h3 className="font-display mt-3 text-2xl">{item.name}</h3>
        <span className="mt-4 inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-mute transition group-hover:text-paper">Open page <ArrowUpRight size={14} /></span>
      </Link>)}</div>
    </section>

    <ServiceCta message={s.waMessage} heading="READY TO TALK" outline="ABOUT THIS WORK?" text={`Send a WhatsApp message about ${s.name}. The studio will reply from the verified TECH172 number.`} />
  </>;
}
