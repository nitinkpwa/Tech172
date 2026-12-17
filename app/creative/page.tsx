import { meta } from '@/lib/seo';
import DivisionPage from '@/components/DivisionPage';

import { DIVISIONS } from '@/lib/data';
export const metadata = meta('/creative/', 'TECH172 Creative | Video, Photo & Audio', 'Video production, product photography, reels, motion graphics, sound design and colour grading.', true);
export default function Page() { return <DivisionPage d={DIVISIONS[2]}></DivisionPage>; }
