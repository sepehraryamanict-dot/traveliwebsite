import Link from 'next/link';
import {requireDestinationAdmin} from '../../../../modules/destinations/infrastructure/admin-guard';
import {db} from '../../../../lib/db';
import {destinationService} from '../../../../modules/destinations/infrastructure';
import {DestinationForm} from '../../../../components/destinations/destination-form';
export const dynamic='force-dynamic';
export const metadata={title:'مدیریت مقاصد سفر',robots:{index:false,follow:false}};
export default async function DestinationsAdmin(){const actor=await requireDestinationAdmin();const items=await destinationService.list(actor);const places=await db.travelPlace.findMany({where:{status:'ACTIVE'},orderBy:{name:'asc'},take:1000});return <main className="mx-auto max-w-5xl px-6 py-12"><Link href="/fa/admin">پیشخوان</Link><h1 className="my-5 text-3xl font-bold">مقاصد سفر و نقشه</h1><Link className="underline" href="/fa/admin/destinations/geography">کشورها، مناطق، شهرها و نگاشت مبدأ</Link><ul className="my-6 grid gap-4">{items.map(i=><li key={i.id}><Link className="underline" href={`/fa/admin/destinations/${i.id}`}>{i.slug}</Link> · {i.state} · نسخه {i.version}</li>)}</ul><DestinationForm places={places}/></main>;}
