import { MapPin, MessageCircle, Phone } from 'lucide-react';
import EnquiryForm from '@/components/EnquiryForm';
import { PageHero } from '@/components/ui';
import { CONTACT, WA } from '@/lib/data';
export const metadata = { title: 'Contact Us', description: 'Start a project with TECH172. Message us on WhatsApp or send an enquiry.' };
export default function Contact() {
  return <><PageHero kicker="Contact" title={<>LET’S<br /><span className="outline-text">TALK.</span></>} text="Tell us what you’re building. The fastest way to reach us is WhatsApp." />
    <section className="wrap grid gap-12 pb-28 lg:grid-cols-[1fr_2fr]">
      <div className="space-y-8"><a href={WA} target="_blank" rel="noopener noreferrer" className="group flex gap-4"><MessageCircle className="text-acid" /><div><p className="text-sm text-white/50">WhatsApp</p><p className="font-display text-xl font-bold group-hover:text-acid">{CONTACT.whatsapp}</p></div></a>
        <a href={CONTACT.tel} className="group flex gap-4"><Phone className="text-acid" /><div><p className="text-sm text-white/50">Phone</p><p className="font-display text-xl font-bold group-hover:text-white/70">{CONTACT.phone}</p></div></a>
        <a href={CONTACT.map} target="_blank" rel="noopener noreferrer" className="group flex gap-4"><MapPin className="shrink-0 text-acid" /><div><p className="text-sm text-white/50">Address</p><p className="group-hover:text-white/70">{CONTACT.address}</p></div></a></div>
      <EnquiryForm /></section></>;
}
