'use client';
import { useState } from 'react';
import { Send } from 'lucide-react';
import { trackLead } from '@/lib/track';
import { DIVISIONS, INDUSTRIES, wa } from '@/lib/data';
const input = 'w-full border-b border-line bg-transparent py-3 text-paper outline-none transition focus:border-paper placeholder:text-mute/70';
export default function EnquiryForm() {
  const [sent, setSent] = useState(false);
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); const g = (k: string) => String(f.get(k) || '-');
    const msg = `New enquiry for TECH172\nName: ${g('name')}\nBusiness: ${g('business')}\nPhone: ${g('phone')}\nIndustry: ${g('industry')}\nDivision: ${g('division')}\nMessage: ${g('message')}`;
    window.open(wa(msg), '_blank', 'noopener'); setSent(true);
    trackLead({ content_name: 'Enquiry form', content_category: g('division'), industry: g('industry') }); // fires only after validated submit; no name/phone/message sent
  }
  return <form onSubmit={submit} className="grid gap-6 border border-line bg-coal/80 p-6 md:grid-cols-2 md:p-10">
    <label className="text-sm text-mute">Name<input required name="name" className={input} placeholder="Your name" /></label>
    <label className="text-sm text-mute">Business name<input name="business" className={input} placeholder="Company or brand" /></label>
    <label className="text-sm text-mute">Phone number<input required name="phone" type="tel" pattern="[0-9+\s\-]{7,}" className={input} placeholder="+91" /></label>
    <label className="text-sm text-mute">Industry<select required name="industry" defaultValue="" className={input}><option value="" disabled>Select industry</option>{INDUSTRIES.map(i => <option key={i}>{i}</option>)}</select></label>
    <label className="text-sm text-mute md:col-span-2">Interested division<select required name="division" defaultValue="" className={input}><option value="" disabled>Select division</option>{DIVISIONS.map(d => <option key={d.key}>{d.label}</option>)}<option>Not sure yet</option></select></label>
    <label className="text-sm text-mute md:col-span-2">Message<textarea name="message" rows={4} className={input} placeholder="Tell us about your project" /></label>
    <div className="flex flex-wrap items-center gap-4 md:col-span-2"><button type="submit" className="btn btn-acid">Send via WhatsApp <Send size={16} /></button>
      {sent && <p role="status" className="text-sm text-acid">WhatsApp opened with your enquiry. Press send there to reach us.</p>}</div>
  </form>;
}
