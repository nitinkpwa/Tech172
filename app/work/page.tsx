import CTA from '@/components/CTA';
import { WorkGrid } from '@/components/Interactive';
import { PageHero } from '@/components/ui';
export const metadata = { title: 'Our Work', description: 'Websites, campaigns, AI automation and creative production by TECH172.' };
export default function Work() {
  return <><PageHero kicker="Portfolio" title={<>OUR<br /><span className="outline-text">WORK</span></>} text="A growing collection of websites, campaigns, automations and productions. Full case studies are on their way." />
    <section className="wrap pb-24"><WorkGrid filter /></section><CTA /></>;
}
