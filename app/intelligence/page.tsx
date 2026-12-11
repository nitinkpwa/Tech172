import DivisionPage from '@/components/DivisionPage';

import { DIVISIONS } from '@/lib/data';
export const metadata = { title: { absolute: 'TECH172 Intelligence | AI & Automation' }, description: 'AI sales executives, WhatsApp Business API, lead qualification, smart CRM and workflow automation.' };
export default function Page() { return <DivisionPage d={DIVISIONS[1]}></DivisionPage>; }
