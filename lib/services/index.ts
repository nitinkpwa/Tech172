import { BRAND, BRAND_CREATIVE, BRAND_INTELLIGENCE } from '@/lib/brand';
import { CREATIVE_SERVICES } from './creative';
import { INTELLIGENCE_SERVICES } from './intelligence';
import { TECH_SERVICES } from './tech';
import type { DivisionKey, ServicePageData } from './types';

export type { DivisionKey, ServicePageData } from './types';
export { CREATIVE_SERVICES, INTELLIGENCE_SERVICES, TECH_SERVICES };

export const ALL_SERVICES: ServicePageData[] = [...TECH_SERVICES, ...INTELLIGENCE_SERVICES, ...CREATIVE_SERVICES];

export const DIVISION_META: Record<DivisionKey, { name: string; href: string; label: string; companion: string }> = {
  tech: { name: BRAND, href: '/tech172/', label: 'Technology & Marketing', companion: 'tech' },
  intelligence: { name: BRAND_INTELLIGENCE, href: '/intelligence/', label: 'AI & Automation', companion: 'intelligence' },
  creative: { name: BRAND_CREATIVE, href: '/creative/', label: 'Video, Photo & Audio', companion: 'creative' },
};

export function servicesByDivision(division: DivisionKey) {
  return ALL_SERVICES.filter(s => s.division === division);
}

export function getService(path: string) {
  return ALL_SERVICES.find(s => s.path === path);
}

export function getServiceBySlug(division: DivisionKey, slug: string) {
  return ALL_SERVICES.find(s => s.division === division && s.slug === slug);
}

export const SERVICE_HREFS: Record<string, string> = {
  ...Object.fromEntries(ALL_SERVICES.flatMap(s => [[s.name, s.path], [s.navLabel, s.path]])),
  'WhatsApp Business API Integration': '/intelligence/whatsapp-business-api/',
  'Business Workflow Automation': '/intelligence/business-process-automation/',
  'Professional Video Production': '/creative/video-production/',
  'Corporate Video Shoots': '/creative/corporate-video-production/',
};

export const FOOTER_SERVICES = {
  tech: TECH_SERVICES.map(s => ({ label: s.navLabel, href: s.path })),
  intelligence: [{ label: 'HandsOff.ai', href: '/intelligence/handsoff-ai/' }, ...INTELLIGENCE_SERVICES.map(s => ({ label: s.navLabel, href: s.path }))],
  creative: CREATIVE_SERVICES.map(s => ({ label: s.navLabel, href: s.path })),
};

export const ALL_SERVICE_PATHS = ['/services/', ...ALL_SERVICES.map(s => s.path)];
