import { crumbs, meta } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import EnquiryForm from '@/components/EnquiryForm';
import { PageHero } from '@/components/ui';
import { CONTACT, WA } from '@/lib/data';
export const metadata = meta('/contact/', 'Contact Us', 'Start a project with TECH172. Message us on WhatsApp or send an enquiry.', false);
export default function Contact() {
  return <><JsonLd data={crumbs(['Contact Us', '/contact/'])} /><PageHero companion="contact" kicker="Contact" title={<>LET’S<br /><span className="outline-text">TALK.</span></>} text="Tell us what you’re building. The fastest way to reach us is WhatsApp." />
    <section data-companion="contact" className="wrap grid gap-12 pb-28 lg:grid-cols-[1fr_2fr]">
      <div className="space-y-8"><a href={WA} target="_blank" rel="noopener noreferrer" className="group flex gap-4"><MessageCircle className="text-paper" /><div><p className="kicker">WhatsApp</p><p className="font-display text-2xl text-paper">{CONTACT.whatsapp}</p></div></a>
        <a href={CONTACT.tel} className="group flex gap-4"><Phone className="text-paper" /><div><p className="kicker">Phone</p><p className="font-display text-2xl text-paper">{CONTACT.phone}</p></div></a>
        <a href={CONTACT.map} target="_blank" rel="noopener noreferrer" className="group flex gap-4"><MapPin className="shrink-0 text-paper" /><div><p className="kicker">Address</p><p className="leading-relaxed text-mute group-hover:text-paper">{CONTACT.address}</p></div></a></div>
      <EnquiryForm /></section></>;
}
