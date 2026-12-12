import {NarrativeList,narrativeListMetadata} from '../../../components/narrative/public';
import {parseJourneyCollection} from '../../../modules/narrative/domain/editorial';
export const dynamic='force-dynamic';
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>};
export async function generateMetadata({searchParams}:Props){return narrativeListMetadata('JOURNEY',parseJourneyCollection((await searchParams).collection));}
export default async function Page({searchParams}:Props){return NarrativeList({kind:'JOURNEY',collection:parseJourneyCollection((await searchParams).collection)});}
