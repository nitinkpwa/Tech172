import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import FaqList from '@/components/FaqList';
import JsonLd from '@/components/JsonLd';
import ServiceCta from '@/components/ServiceCta';
import TrackView from '@/components/TrackView';
import { BRAND } from '@/lib/brand';
import { Buttons, Head } from '@/components/ui';
import { crumbs, pageLd, serviceLd } from '@/lib/seo';
import { DIVISION_META, getService, type ServicePageData } from '@/lib/services';
import { HANDSOFF_PATH } from '@/lib/handsoff';

function Hero({ s }: { s: ServicePageData }) {
  const div = DIVISION_META[s.division];
  const crumbsItems: [string, string][] = s.division === 'tech'
    ? [['Services', '/services/'], [s.name, s.path]]
    : [[div.name, div.href], [s.name, s.path]];

  const title = <>{s.h1}{s.h1Outline && <><br /><span className="outline-text">{s.h1Outline}</span></>}</>;

  if (s.layout === 'split') {
    return <section data-companion={div.companion} className="relative overflow-hidden pb-14 pt-28 sm:pb-20 sm:pt-36">
      <div className="grid-bg absolute inset-0" />
      <div className="wrap relative grid items-end gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-12">
        <div className="min-w-0">
          <Breadcrumbs items={crumbsItems} />
          <p className="kicker mb-5 sm:mb-6">{s.kicker}</p>
          <h1 className="font-display type-display">{title}</h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-mute sm:mt-8 sm:text-lg">{s.intro}</p>
          <div className="mt-8 sm:mt-10"><Buttons msg={s.waMessage} /></div>
        </div>
        <aside className="border border-line bg-coal/70 p-5 sm:p-8">
          <p className="kicker mb-4">{div.name}</p>
          <p className="font-display text-2xl leading-tight sm:text-3xl">{s.name}</p>
          <p className="mt-4 text-sm leading-relaxed text-mute">{div.label}</p>
          <Link href={div.href} className="mt-6 inline-flex min-h-11 items-center gap-2 text-xs uppercase tracking-[0.16em] text-mute transition hover:text-paper sm:mt-8">View division <ArrowUpRight size={14} /></Link>
        </aside>
      </div>
    </section>;
  }

  if (s.layout === 'index') {
    return <section data-companion={div.companion} className="relative overflow-hidden pb-14 pt-28 sm:pb-20 sm:pt-36">
      <div className="wrap relative">
        <Breadcrumbs items={crumbsItems} />
        <div className="grid gap-6 lg:grid-cols-[8rem_1fr] lg:gap-10">
          <p className="font-display text-5xl text-paper/20 sm:text-6xl md:text-7xl">0{['tech', 'intelligence', 'creative'].indexOf(s.division) + 1}</p>
          <div className="min-w-0">
            <p className="kicker mb-5 sm:mb-6">{s.kicker}</p>
            <h1 className="font-display type-display">{title}</h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-mute sm:mt-8 sm:text-lg">{s.intro}</p>
            <div className="mt-8 sm:mt-10"><Buttons msg={s.waMessage} /></div>
          </div>
        </div>
      </div>
    </section>;
  }

  if (s.layout === 'panel') {
    return <section data-companion={div.companion} className="relative overflow-hidden pb-12 pt-28 sm:pb-16 sm:pt-36">
      <div className="soft-light absolute -right-16 top-24 h-96 w-96" />
      <div className="wrap relative">
        <Breadcrumbs items={crumbsItems} />
        <div className="border border-line bg-coal/80 p-5 sm:p-8 md:p-14">
          <p className="kicker mb-5 sm:mb-6">{s.kicker}</p>
          <h1 className="font-display type-display max-w-5xl">{title}</h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-mute sm:mt-8 sm:text-lg">{s.intro}</p>
          <div className="mt-8 sm:mt-10"><Buttons msg={s.waMessage} /></div>
        </div>
      </div>
    </section>;
  }

  if (s.layout === 'orbit') {
    return <section data-companion={div.companion} className="relative overflow-hidden pb-14 pt-28 sm:pb-20 sm:pt-36">
      <span aria-hidden className="pointer-events-none absolute -right-10 top-28 h-48 w-48 rounded-full border border-white/[0.08] sm:h-64 sm:w-64 md:h-80 md:w-80" />
      <span aria-hidden className="pointer-events-none absolute right-10 top-40 h-20 w-20 rounded-full border border-[#4AAA27]/25 sm:right-24 sm:top-48 sm:h-28 sm:w-28" />
      <div className="wrap relative min-w-0">
        <Breadcrumbs items={crumbsItems} />
        <p className="kicker mb-5 sm:mb-6">{s.kicker}</p>
        <h1 className="font-display type-display max-w-5xl">{title}</h1>
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-mute sm:mt-8 sm:text-lg">{s.intro}</p>
        <div className="mt-8 sm:mt-10"><Buttons msg={s.waMessage} /></div>
      </div>
    </section>;
  }

  return <section data-companion={div.companion} className="relative overflow-hidden pb-14 pt-28 sm:pb-20 sm:pt-36">
    <div className="grid-bg absolute inset-0" />
    <div className="soft-light absolute -left-20 top-32 h-96 w-96" />
    <div className="wrap relative min-w-0">
      <Breadcrumbs items={crumbsItems} />
      <p className="kicker mb-5 sm:mb-6">{s.kicker}</p>
      <h1 className="font-display type-display">{title}</h1>
      <p className="mb-8 mt-6 max-w-2xl text-base leading-relaxed text-mute sm:mb-10 sm:mt-10 sm:text-lg md:text-xl">{s.intro}</p>
      <Buttons msg={s.waMessage} />
    </div>
  </section>;
}

function BlockGrid({ items, cols = 'md:grid-cols-2' }: { items: { title: string; text: string }[]; cols?: string }) {
  return <div className={`grid gap-px bg-line ${cols}`}>{items.map(item => <article key={item.title} className="bg-coal p-5 sm:p-8">
    <h3 className="font-display text-xl sm:text-2xl">{item.title}</h3>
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

    <section className="wrap border-t border-line py-14 sm:py-20 md:py-24">
      <Head kicker="The work" title="What this service is for" />
      <p className="max-w-3xl text-base leading-relaxed text-mute sm:text-lg">{s.local}</p>
    </section>

    <section className="wrap border-t border-line py-14 sm:py-20 md:py-24">
      <Head kicker="Problems" title="What usually goes wrong" />
      {s.division === 'creative'
        ? <div className="space-y-8 sm:space-y-10">{s.problems.map((item, i) => <article key={item.title} className="grid gap-3 border-b border-line pb-8 sm:gap-4 sm:pb-10 md:grid-cols-[6rem_1fr]">
          <p className="font-display text-3xl text-paper/25 sm:text-4xl">0{i + 1}</p>
          <div className="min-w-0"><h3 className="font-display text-2xl sm:text-3xl">{item.title}</h3><p className="mt-3 max-w-2xl text-sm leading-relaxed text-mute sm:text-base">{item.text}</p></div>
        </article>)}</div>
        : <BlockGrid items={s.problems} cols="md:grid-cols-3" />}
    </section>

    <section className="wrap border-t border-line py-14 sm:py-20 md:py-24">
      <Head kicker="Solutions" title="What we deliver" />
      {s.division === 'intelligence'
        ? <ol className="space-y-0">{s.solutions.map((item, i) => <li key={item.title} className="grid gap-3 border-b border-line py-6 sm:gap-4 sm:py-8 md:grid-cols-[5rem_1fr_1.2fr]">
          <span className="kicker">0{i + 1}</span>
          <h3 className="font-display text-xl sm:text-2xl">{item.title}</h3>
          <p className="text-sm leading-relaxed text-mute">{item.text}</p>
        </li>)}</ol>
        : <BlockGrid items={s.solutions} />}
    </section>

    <section className="wrap border-t border-line py-14 sm:py-20 md:py-24">
      <Head kicker="Capabilities" title="Features that matter in practice" />
      <BlockGrid items={s.features} cols={s.layout === 'panel' ? 'md:grid-cols-2' : 'sm:grid-cols-2'} />
    </section>

    <section className="border-t border-line py-14 sm:py-20 md:py-24">
      <div className="wrap">
        <Head kicker="Use cases" title="Where this work fits" />
        <div className="grid border-l border-t border-line sm:grid-cols-2">{s.industries.map(item => <article key={item.title} data-service={item.title} className="border-b border-r border-line p-5 sm:p-8">
          <h3 className="font-display text-xl sm:text-2xl">{item.title}</h3>
          <p className="mt-3 text-sm leading-relaxed text-mute">{item.text}</p>
        </article>)}</div>
      </div>
    </section>

    <section className="wrap border-t border-line py-14 sm:py-20 md:py-24">
      <Head kicker="Process" title="How the work runs" />
      <ol className={`grid gap-px bg-line ${s.division === 'creative' ? 'md:grid-cols-2' : 'sm:grid-cols-2 md:grid-cols-4'}`}>
        {s.process.map((item, i) => <li key={item.title} className="bg-coal p-5 sm:p-8">
          <span className="kicker">Step {i + 1}</span>
          <h3 className="font-display mt-3 text-xl sm:mt-4 sm:text-2xl">{item.title}</h3>
          <p className="mt-3 text-sm leading-relaxed text-mute">{item.text}</p>
        </li>)}
      </ol>
    </section>

    <section className="wrap border-t border-line py-14 sm:py-20 md:py-24">
      <Head kicker={`Why ${BRAND}`} title="Why this studio" />
      <BlockGrid items={s.why} cols="md:grid-cols-3" />
    </section>

    {s.division === 'intelligence' && <section className="wrap border-t border-line py-14 sm:py-20">
      <div className="grid gap-6 border border-line p-5 sm:p-8 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="kicker mb-3">HandsOff.ai</p>
          <h2 className="font-display text-2xl sm:text-3xl">The WhatsApp AI CRM behind this work</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-mute">Inbox, scoring, reminders and the AI Agent live in HandsOff.ai, the product Tech 172 Intelligence implements for WhatsApp lead operations.</p>
        </div>
        <Link href={HANDSOFF_PATH} className="btn btn-ghost w-full md:w-auto">View HandsOff.ai <ArrowUpRight size={16} /></Link>
      </div>
    </section>}

    <section className="wrap border-t border-line py-14 sm:py-20 md:py-24">
      <Head kicker="Questions" title="Frequently asked questions" />
      <FaqList items={s.faqs} />
    </section>

    <section className="wrap border-t border-line py-14 sm:py-20 md:py-24">
      <Head kicker="Related" title="Nearby services" />
      <div className="grid gap-4 md:grid-cols-2">{related.map(item => <Link key={item.path} href={item.path} data-service={item.name} className="group border border-line p-5 transition hover:border-paper/30 sm:p-6">
        <p className="kicker">{DIVISION_META[item.division].name}</p>
        <h3 className="font-display mt-3 text-xl sm:text-2xl">{item.name}</h3>
        <span className="mt-4 inline-flex min-h-11 items-center gap-2 text-xs uppercase tracking-[0.16em] text-mute transition group-hover:text-paper">Open page <ArrowUpRight size={14} /></span>
      </Link>)}</div>
    </section>

    <ServiceCta message={s.waMessage} heading="READY TO TALK" outline="ABOUT THIS WORK?" text={`Send a WhatsApp message about ${s.name}. The studio will reply from the verified ${BRAND} number.`} />
  </>;
}
