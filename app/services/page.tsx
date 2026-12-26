import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import JsonLd from '@/components/JsonLd';
import ServiceCta from '@/components/ServiceCta';
import { Head } from '@/components/ui';
import { crumbs, meta, pageLd } from '@/lib/seo';
import { CREATIVE_SERVICES, DIVISION_META, INTELLIGENCE_SERVICES, TECH_SERVICES } from '@/lib/services';

export const metadata = meta('/services/', 'Services | TECH172', 'Browse TECH172 services across technology and marketing, AI automation, and video, photo and audio production.', true);

const groups = [
  { key: 'tech' as const, services: TECH_SERVICES, intro: 'Websites, stores, search and paid campaigns for businesses that need enquiries, not just activity.' },
  { key: 'intelligence' as const, services: INTELLIGENCE_SERVICES, intro: 'WhatsApp, AI replies, qualification and CRM work that keep a lead moving after the first message.' },
  { key: 'creative' as const, services: CREATIVE_SERVICES, intro: 'Video, photography, reels, editing, design and sound for brands that need to be seen clearly.' },
];

export default function ServicesDirectory() {
  return <>
    <JsonLd data={[pageLd('TECH172 Services', '/services/', 'A directory of TECH172 technology, intelligence and creative services.'), crumbs(['Services', '/services/'])]} />
    <section className="relative overflow-hidden pb-16 pt-36">
      <div className="grid-bg absolute inset-0" />
      <div className="wrap relative">
        <Breadcrumbs items={[['Services', '/services/']]} />
        <p className="kicker mb-6">Service directory</p>
        <h1 className="font-display type-display">EVERY SERVICE,<br /><span className="outline-text">ONE STUDIO.</span></h1>
        <p className="mt-10 max-w-2xl text-lg leading-relaxed text-mute">TECH172 is organised as three divisions. Use this directory to open a dedicated page for the work you need, or start from a division overview.</p>
      </div>
    </section>
    {groups.map(group => {
      const div = DIVISION_META[group.key];
      return <section key={group.key} className="wrap border-t border-line py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <Head kicker={div.label} title={div.name} />
          <Link href={div.href} className="btn btn-ghost mb-12">Division overview <ArrowUpRight size={16} /></Link>
        </div>
        <p className="mb-10 max-w-2xl text-mute">{group.intro}</p>
        <div className="grid gap-4 md:grid-cols-2">{group.services.map(s => <Link key={s.path} href={s.path} data-service={s.name} className="group border border-line p-6 transition hover:border-paper/30">
          <h2 className="font-display text-2xl md:text-3xl">{s.navLabel}</h2>
          <p className="mt-3 text-sm leading-relaxed text-mute">{s.intro}</p>
          <span className="mt-5 inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-mute transition group-hover:text-paper">Open service <ArrowUpRight size={14} /></span>
        </Link>)}</div>
      </section>;
    })}
    <ServiceCta message="Hi TECH172, I would like to know more about your services." heading="NOT SURE" outline="WHERE TO START?" />
  </>;
}
