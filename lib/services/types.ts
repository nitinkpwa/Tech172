export type DivisionKey = 'tech' | 'intelligence' | 'creative';
export type ServiceLayout = 'editorial' | 'split' | 'index' | 'panel' | 'orbit';

export type CopyBlock = { title: string; text: string };
export type FaqItem = { q: string; a: string };

export type ServicePageData = {
  slug: string;
  path: string;
  division: DivisionKey;
  name: string;
  navLabel: string;
  seoTitle: string;
  seoDescription: string;
  layout: ServiceLayout;
  kicker: string;
  h1: string;
  h1Outline?: string;
  intro: string;
  waMessage: string;
  local: string;
  problems: CopyBlock[];
  solutions: CopyBlock[];
  features: CopyBlock[];
  industries: CopyBlock[];
  process: CopyBlock[];
  why: CopyBlock[];
  faqs: FaqItem[];
  related: string[];
  serviceTypes: string[];
};
