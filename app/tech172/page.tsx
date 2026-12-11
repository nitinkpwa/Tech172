import DivisionPage from '@/components/DivisionPage';
import Packages from '@/components/Packages';
import { DIVISIONS } from '@/lib/data';
export const metadata = { title: { absolute: 'TECH172 | Technology & Marketing' }, description: 'Website development, e-commerce, Meta Ads, Google Ads, SEO and performance marketing, plus monthly growth packages.' };
export default function Page() { return <DivisionPage d={DIVISIONS[0]}><Packages /></DivisionPage>; }
