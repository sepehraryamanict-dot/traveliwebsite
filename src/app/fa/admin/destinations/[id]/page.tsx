import Link from 'next/link';
import {requireDestinationAdmin} from '../../../../../modules/destinations/infrastructure/admin-guard';
import {db} from '../../../../../lib/db';
import {destinationService} from '../../../../../modules/destinations/infrastructure';
import {parseDestination} from '../../../../../modules/destinations/domain/destination';
import {DestinationForm,DestinationWorkflow} from '../../../../../components/destinations/destination-form';
export const dynamic='force-dynamic';
export const metadata={title:'ویرایش مقصد',robots:{index:false,follow:false}};
export default async function EditDestination({params}:{params:Promise<{id:string}>}){const actor=await requireDestinationAdmin();const{id}=await params;const row=await destinationService.get(actor,id);const item={...row,definition:parseDestination(row.definition)};const places=await db.travelPlace.findMany({where:{status:'ACTIVE'},orderBy:{name:'asc'},take:1000});return <main className="mx-auto max-w-5xl p-6"><Link href="/fa/admin/destinations">همه مقاصد</Link><h1 className="my-5 text-3xl font-bold">{item.definition.title}</h1><DestinationWorkflow item={item}/><DestinationForm key={item.version} item={item} places={places}/></main>;}
