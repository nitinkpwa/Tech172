import { meta } from '@/lib/seo';
import DivisionPage from '@/components/DivisionPage';

import { DIVISIONS } from '@/lib/data';
export const metadata = meta('/intelligence/', 'TECH172 Intelligence | AI & Automation', 'AI sales executives, WhatsApp Business API, lead qualification, smart CRM and workflow automation.', true);
export default function Page() { return <DivisionPage d={DIVISIONS[1]}></DivisionPage>; }
