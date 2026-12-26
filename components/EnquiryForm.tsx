'use client';
import { useState } from 'react';
import { Send } from 'lucide-react';
import { makeRef } from '@/lib/attribution';
import { saveEnquiry, trackLead } from '@/lib/track';
import { BRAND } from '@/lib/brand';
import { DIVISIONS, INDUSTRIES, wa } from '@/lib/data';
const input = 'w-full min-h-11 border-b border-line bg-transparent py-3 text-base text-paper outline-none transition focus:border-paper placeholder:text-mute/70';
export default function EnquiryForm() {
  const [sent, setSent] = useState(false);
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); const g = (k: string) => String(f.get(k) || '-');
    // Lead fires here: the form has passed validation and is being handed to WhatsApp. No name/phone/message is sent to Meta.
    const leadId = trackLead({ content_name: 'Enquiry form', content_category: g('division'), industry: g('industry') });
    const ref = leadId ? makeRef() : ''; // reference exists only when tracking is allowed; it links this enquiry to the visit
    const msg = `New enquiry for ${BRAND}\nName: ${g('name')}\nBusiness: ${g('business')}\nPhone: ${g('phone')}\nIndustry: ${g('industry')}\nDivision: ${g('division')}\nMessage: ${g('message')}` + (ref ? `\nRef: ${ref}` : '');
    window.open(wa(msg), '_blank', 'noopener'); setSent(true);
    if (ref) void saveEnquiry(ref, leadId);
  }
  return <form onSubmit={submit} className="grid gap-5 border border-line bg-coal/80 p-5 sm:gap-6 sm:p-6 md:grid-cols-2 md:p-10">
    <label className="text-sm text-mute">Name<input required name="name" autoComplete="name" className={input} placeholder="Your name" /></label>
    <label className="text-sm text-mute">Business name<input name="business" autoComplete="organization" className={input} placeholder="Company or brand" /></label>
    <label className="text-sm text-mute">Phone number<input required name="phone" type="tel" inputMode="tel" autoComplete="tel" pattern="[0-9+\s\-]{7,}" className={input} placeholder="+91" /></label>
    <label className="text-sm text-mute">Industry<select required name="industry" defaultValue="" className={input}><option value="" disabled>Select industry</option>{INDUSTRIES.map(i => <option key={i}>{i}</option>)}</select></label>
    <label className="text-sm text-mute md:col-span-2">Interested division<select required name="division" defaultValue="" className={input}><option value="" disabled>Select division</option>{DIVISIONS.map(d => <option key={d.key}>{d.label}</option>)}<option>Not sure yet</option></select></label>
    <label className="text-sm text-mute md:col-span-2">Message<textarea name="message" rows={4} className={input} placeholder="Tell us about your project" /></label>
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 md:col-span-2">
      <button type="submit" className="btn btn-acid w-full sm:w-auto">Send via WhatsApp <Send size={16} /></button>
      {sent && <p role="status" className="text-sm text-acid">WhatsApp opened with your enquiry. Press send there to reach us.</p>}
    </div>
  </form>;
}
