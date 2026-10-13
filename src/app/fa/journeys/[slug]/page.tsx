import {NarrativeDetail,narrativeMetadata} from '../../../../components/narrative/public';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){return narrativeMetadata('JOURNEY',(await params).slug);}
export default async function Page({params}:{params:Promise<{slug:string}>}){return NarrativeDetail({kind:'JOURNEY',slug:(await params).slug});}
