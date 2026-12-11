import Reveal from './Reveal';
import { Buttons } from './ui';
export default function CTA() {
  return <section className="relative overflow-hidden border-t border-line py-28 md:py-40">
    <div className="grid-bg absolute inset-0" /><div className="absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-acid/10 blur-[120px]" />
    <Reveal className="wrap relative flex flex-col items-center text-center">
      <h2 className="font-display mb-12 text-[11vw] font-bold leading-[.88] md:text-[7vw]">READY TO BUILD<br /><span className="outline-text">SOMETHING BIG?</span></h2>
      <Buttons /></Reveal></section>;
}
