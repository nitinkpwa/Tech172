import DivisionPage from '@/components/DivisionPage';

import { DIVISIONS } from '@/lib/data';
export const metadata = { title: { absolute: 'TECH172 Creative | Video, Photo & Audio' }, description: 'Video production, product photography, reels, motion graphics, sound design and colour grading.' };
export default function Page() { return <DivisionPage d={DIVISIONS[2]}></DivisionPage>; }
