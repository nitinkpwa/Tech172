import Link from 'next/link';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { wa } from '@/lib/data';

export default function ServiceCta({
  message,
  heading = 'READY TO START',
  outline = 'THIS CONVERSATION?',
  text = 'Tell us what you need. WhatsApp is the fastest way to reach the studio.',
}: {
  message: string;
  heading?: string;
  outline?: string;
  text?: string;
}) {
  return <section className="relative overflow-hidden border-t border-line py-20 sm:py-28 md:py-36">
    <div className="grid-bg absolute inset-0" />
    <div className="soft-light absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2" />
    <div className="wrap relative flex flex-col items-center text-center">
      <p className="kicker mb-5">Start a project</p>
      <h2 className="font-display type-display mb-6 sm:mb-8">{heading}<br /><span className="outline-text">{outline}</span></h2>
      <p className="mb-8 max-w-xl text-base leading-relaxed text-mute sm:mb-10 sm:text-lg">{text}</p>
      <div className="flex w-full max-w-md flex-col gap-3 sm:w-auto sm:max-w-none sm:flex-row sm:flex-wrap sm:justify-center sm:gap-4">
        <a href={wa(message)} target="_blank" rel="noopener noreferrer" className="btn btn-acid w-full sm:w-auto"><MessageCircle size={18} /> WhatsApp enquiry</a>
        <Link href="/contact/" className="btn btn-ghost w-full sm:w-auto">Contact the studio <ArrowUpRight size={18} /></Link>
      </div>
    </div>
  </section>;
}
