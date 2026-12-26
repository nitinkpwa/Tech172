import { PageHero } from '@/components/ui';
import JsonLd from '@/components/JsonLd';
import { CONTACT } from '@/lib/data';
import { crumbs, meta } from '@/lib/seo';
export const metadata = meta('/privacy/', 'Privacy Notice', 'How Tech 172 uses analytics and advertising cookies, and how enquiries are handled.');
export default function Privacy() {
  return <><JsonLd data={crumbs(['Privacy Notice', '/privacy/'])} /><PageHero kicker="Privacy" title={<>PRIVACY<br />NOTICE</>} text="What this website collects and why." />
    <section className="wrap max-w-3xl space-y-5 pb-20 text-sm leading-relaxed text-mute sm:space-y-6 sm:pb-28 sm:text-base">
      <p><span className="text-paper">Analytics and advertising.</span> If you click Accept on our cookie notice, we load Google Analytics and the Meta Pixel. They record page views and actions such as clicking WhatsApp, phone or email links, or sending an enquiry. We use this to understand visits and measure our advertising. If you click Decline, neither tool is loaded.</p>
      <p><span className="text-paper">Enquiries.</span> The enquiry form does not store your details on our servers. When you send it, it opens WhatsApp with your message ready, and the message is then handled by WhatsApp and by us. If you accepted cookies, the message also ends with a short reference code. We keep that code for 30 days together with how you reached our site (campaign details, your IP address and browser type) so we can measure which ads lead to enquiries. Your name, phone number and message are not stored in this record.</p>
      <p><span className="text-paper">What we send to analytics.</span> Event names and general details such as the page, the contact method or the division you picked. We do not send your name, phone number, email or message text.</p>
      <p><span className="text-paper">Changing your choice.</span> Clear this site’s data in your browser settings and the notice will appear again.</p>
      <p><span className="text-paper">Contact.</span> Phone {CONTACT.phone}. {CONTACT.address}.</p></section></>;
}
