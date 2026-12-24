export const WA = 'https://wa.me/917658886030';
export const wa = (t: string) => `${WA}?text=${encodeURIComponent(t)}`;
export const WA_FAB_MESSAGE = 'Hi TECH172! I would like to know more about your services.';
export const WA_TEKO_MESSAGE = "Hi TECH172! TEKO brought me here. I'd like to know more about your services.";
export const WA_FAB_HREF = wa(WA_FAB_MESSAGE);
export const WA_TEKO_HREF = wa(WA_TEKO_MESSAGE);
// Replace placeholders with real details when available
export const CONTACT = { whatsapp: '+91 76588 86030', phone: '+91 73408 79571', tel: 'tel:+917340879571',
  address: 'Plot No. 337, Industrial Area Phase II, Chandigarh 160002',
  map: 'https://www.google.com/maps/search/?api=1&query=Tech172+Plot+No.+337+Industrial+Area+Phase+II+Chandigarh+160002' };
export const SOCIALS = [['Instagram', 'https://www.instagram.com/tech172chd'], ['Facebook', 'https://www.facebook.com/tech172chd'], ['LinkedIn', 'https://www.linkedin.com/company/tech-172/']] as const;
export const NAV = [['Tech172', '/tech172/'], ['Intelligence', '/intelligence/'], ['Creative', '/creative/'], ['Work', '/work/'], ['About', '/about/'], ['Contact', '/contact/']] as const;
export type Division = { key: string; href: string; sub: string; label: string; verb: string; intro: string; services: string[] };
export const DIVISIONS: Division[] = [
  { key: 'tech', href: '/tech172/', sub: '', label: 'Technology & Marketing', verb: 'Build and market', intro: 'Websites, online stores and performance campaigns built to turn attention into enquiries and sales.',
    services: ['Website Design & Development', 'E-commerce Websites', 'Meta Ads', 'Google Ads', 'Search Engine Optimization', 'Social Media Marketing', 'Performance Marketing', 'Lead Generation', 'Digital Strategy'] },
  { key: 'ai', href: '/intelligence/', sub: 'INTELLIGENCE', label: 'AI & Automation', verb: 'Automate', intro: 'AI sales executives, WhatsApp automation and smart CRMs that answer, qualify and follow up every lead, day and night.',
    services: ['AI Sales Executives', 'WhatsApp Business API Integration', 'WhatsApp Automation', 'AI Lead Qualification', 'Smart CRM Systems', 'Lead Management', 'Automated Follow-ups', 'Business Workflow Automation', 'Custom AI Solutions', 'Business Intelligence'] },
  { key: 'creative', href: '/creative/', sub: 'CREATIVE', label: 'Video, Photo & Audio', verb: 'Create', intro: 'Video, photography and sound design that make your brand worth stopping the scroll for.',
    services: ['Professional Video Production', 'Corporate Video Shoots', 'Product Photography', 'Social Media Reels', 'Video Editing', 'Motion Graphics', 'Typography Animation', 'Sound Effects & Sound Design', 'Colour Grading', 'Audio Production', 'Creative Campaigns'] },
];
const base = ['Professional Video Shoot', 'Video Editing', 'Typography', 'Graphics', 'Sound Effects', 'Colour Grading', 'Meta Ads Management', 'Google Ads Management'];
export const PACKAGES = [
  { name: 'Complete Growth', price: '89,999', featured: true, items: ['10 Reels', '10 Creative Artworks', ...base, 'Social Media Marketing', 'WhatsApp Lead Automation'] },
  { name: 'Business Growth', price: '69,999', featured: false, items: ['6 Reels', '5 Creative Artworks', ...base, 'Social Media Marketing'] },
  { name: 'Digital Growth', price: '49,999', featured: false, items: ['4 Reels', '5 Creative Artworks', ...base] },
];
export const INDUSTRIES = ['Pharmaceutical', 'Real Estate', 'Hospitality', 'Restaurants & Cafes', 'Retail', 'Healthcare', 'Education', 'Other businesses'];
export const PILLARS = [
  ['Technology', 'Websites and platforms that work as your always-open storefront.'],
  ['Marketing', 'Meta, Google and social campaigns that bring the right people in.'],
  ['Intelligence', 'AI and WhatsApp automation that qualify and follow up every lead.'],
  ['Creative', 'Video, photo and sound that give people a reason to stop and look.'],
];
// Portfolio slots: swap `bg` for real images/videos (e.g. <Image src=...>) when client work is ready
export const WORK = [
  { t: 'Brand film', div: 'Video, Photo & Audio', video: true, bg: 'radial-gradient(circle at 30% 30%,#2b3a10,#0e0f0d 70%)' },
  { t: 'E-commerce website', div: 'Technology & Marketing', video: false, bg: 'radial-gradient(circle at 70% 20%,#1d2a2a,#0e0f0d 70%)' },
  { t: 'AI sales executive', div: 'AI & Automation', video: false, bg: 'radial-gradient(circle at 50% 80%,#1f2b12,#0e0f0d 70%)' },
  { t: 'Product photography', div: 'Video, Photo & Audio', video: false, bg: 'radial-gradient(circle at 20% 70%,#2a2418,#0e0f0d 70%)' },
  { t: 'Performance campaign', div: 'Technology & Marketing', video: false, bg: 'radial-gradient(circle at 80% 60%,#182326,#0e0f0d 70%)' },
  { t: 'Social reels series', div: 'Video, Photo & Audio', video: true, bg: 'radial-gradient(circle at 40% 40%,#263313,#0e0f0d 70%)' },
];
