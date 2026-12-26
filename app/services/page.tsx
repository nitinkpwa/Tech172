import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import JsonLd from '@/components/JsonLd';
import ServiceCta from '@/components/ServiceCta';
import { Head } from '@/components/ui';
import { crumbs, meta, pageLd } from '@/lib/seo';
import { CREATIVE_SERVICES, DIVISION_META, INTELLIGENCE_SERVICES, TECH_SERVICES } from '@/lib/services';
import { HANDSOFF_PATH } from '@/lib/handsoff';

export const metadata = meta('/services/', 'Services | Tech 172', 'Browse Tech 172 services across technology and marketing, AI automation, and video, photo and audio production.', true);

const groups = [
  { key: 'tech' as const, services: TECH_SERVICES, intro: 'Websites, stores, search and paid campaigns for businesses that need enquiries, not just activity.' },
  { key: 'intelligence' as const, services: INTELLIGENCE_SERVICES, intro: 'WhatsApp, AI replies, qualification and CRM work that keep a lead moving after the first message.' },
  { key: 'creative' as const, services: CREATIVE_SERVICES, intro: 'Video, photography, reels, editing, design and sound for brands that need to be seen clearly.' },
];

export default function ServicesDirectory() {
  return <>
    <JsonLd data={[pageLd('Tech 172 Services', '/services/', 'A directory of Tech 172 technology, intelligence and creative services.'), crumbs(['Services', '/services/'])]} />
    <section className="relative overflow-hidden pb-12 pt-28 sm:pb-16 sm:pt-36">
      <div className="grid-bg absolute inset-0" />
      <div className="wrap relative min-w-0">
        <Breadcrumbs items={[['Services', '/services/']]} />
        <p className="kicker mb-5 sm:mb-6">Service directory</p>
        <h1 className="font-display type-display">EVERY SERVICE,<br /><span className="outline-text">ONE STUDIO.</span></h1>
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-mute sm:mt-10 sm:text-lg">Tech 172 is organised as three divisions. Use this directory to open a dedicated page for the work you need, or start from a division overview.</p>
      </div>
    </section>
    {groups.map(group => {
      const div = DIVISION_META[group.key];
      return <section key={group.key} className="wrap border-t border-line py-14 sm:py-20">
        <div className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-6">
          <Head kicker={div.label} title={div.name} />
          <Link href={div.href} className="btn btn-ghost w-full sm:mb-12 sm:w-auto">Division overview <ArrowUpRight size={16} /></Link>
        </div>
        <p className="mb-8 max-w-2xl text-sm leading-relaxed text-mute sm:mb-10 sm:text-base">{group.intro}</p>
        <div className="grid gap-4 md:grid-cols-2">{group.key === 'intelligence' && <Link href={HANDSOFF_PATH} data-service="HandsOff.ai" className="group border border-line p-5 transition hover:border-paper/30 sm:p-6 md:col-span-2">
          <p className="kicker">Product</p>
          <h2 className="font-display mt-3 text-xl sm:text-2xl md:text-3xl">HandsOff.ai</h2>
          <p className="mt-3 text-sm leading-relaxed text-mute">WhatsApp AI CRM that captures leads, scores buying intent, automates follow-ups and shows the team who to call next.</p>
          <span className="mt-5 inline-flex min-h-11 items-center gap-2 text-xs uppercase tracking-[0.16em] text-mute transition group-hover:text-paper">Open product <ArrowUpRight size={14} /></span>
        </Link>}
        {group.services.map(s => <Link key={s.path} href={s.path} data-service={s.name} className="group border border-line p-5 transition hover:border-paper/30 sm:p-6">
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl">{s.navLabel}</h2>
          <p className="mt-3 text-sm leading-relaxed text-mute">{s.intro}</p>
          <span className="mt-5 inline-flex min-h-11 items-center gap-2 text-xs uppercase tracking-[0.16em] text-mute transition group-hover:text-paper">Open service <ArrowUpRight size={14} /></span>
        </Link>)}</div>
      </section>;
    })}
    <ServiceCta message="Hi Tech 172, I would like to know more about your services." heading="NOT SURE" outline="WHERE TO START?" />
  </>;
}
