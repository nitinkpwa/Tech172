import { BRAND } from '@/lib/brand';
import { contactPageLd, crumbs, meta } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import EnquiryForm from '@/components/EnquiryForm';
import { PageHero } from '@/components/ui';
import { CONTACT, WA } from '@/lib/data';

const contactDesc = `Start a project with ${BRAND}. Message us on WhatsApp or send an enquiry.`;
export const metadata = meta('/contact/', 'Contact Us', contactDesc, false);

export default function Contact() {
  return <>
    <JsonLd data={[contactPageLd(contactDesc), crumbs(['Contact Us', '/contact/'])]} />
    <PageHero companion="contact" kicker="Contact" title={<>LET’S<br /><span className="outline-text">TALK.</span></>} text="Tell us what you’re building. The fastest way to reach us is WhatsApp." />
    <section data-companion="contact" className="wrap grid gap-10 pb-20 sm:gap-12 sm:pb-28 lg:grid-cols-[1fr_2fr]">
      <div className="space-y-6 sm:space-y-8"><a href={WA} target="_blank" rel="noopener noreferrer" className="group flex min-h-14 gap-4"><MessageCircle className="mt-1 shrink-0 text-paper" /><div className="min-w-0"><p className="kicker">WhatsApp</p><p className="font-display text-xl text-paper sm:text-2xl">{CONTACT.whatsapp}</p></div></a>
        <a href={CONTACT.tel} className="group flex min-h-14 gap-4"><Phone className="mt-1 shrink-0 text-paper" /><div className="min-w-0"><p className="kicker">Phone</p><p className="font-display text-xl text-paper sm:text-2xl">{CONTACT.phone}</p></div></a>
        <a href={CONTACT.map} target="_blank" rel="noopener noreferrer" className="group flex min-h-14 gap-4"><MapPin className="mt-1 shrink-0 text-paper" /><div className="min-w-0"><p className="kicker">Address</p><p className="leading-relaxed text-mute group-hover:text-paper">{CONTACT.address}</p></div></a></div>
      <EnquiryForm /></section></>;
}