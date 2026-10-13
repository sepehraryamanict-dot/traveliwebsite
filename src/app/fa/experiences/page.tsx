import {NarrativeList,narrativeListMetadata} from '../../../components/narrative/public';
export const dynamic='force-dynamic';
export async function generateMetadata(){return narrativeListMetadata('EXPERIENCE');}
export default async function Page(){return NarrativeList({kind:'EXPERIENCE'});}

