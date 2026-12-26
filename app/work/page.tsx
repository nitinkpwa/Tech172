import { crumbs, meta } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import CTA from '@/components/CTA';
import { WorkGrid } from '@/components/Interactive';
import { PageHero } from '@/components/ui';
export const metadata = {
  ...meta('/work/', 'Our Work', 'Websites, campaigns, AI automation and creative production by Tech 172.', false),
  robots: { index: false, follow: false },
};
export default function Work() {
  return <><JsonLd data={crumbs(['Our Work', '/work/'])} /><PageHero companion="work" kicker="Portfolio" title={<>OUR<br /><span className="outline-text">WORK</span></>} text="A growing collection of websites, campaigns, automations and productions. Full case studies are on their way." />
    <section data-companion="work" className="wrap pb-16 sm:pb-24"><WorkGrid filter /></section><CTA /></>;
}
