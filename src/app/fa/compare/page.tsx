import {db} from '../../../lib/db';
import {ComparisonReader} from '../../../modules/products/application/comparison';
import {ComparisonView} from '../../../components/products/comparison-view';
import {pageMetadata} from '../../../modules/seo/metadata';
import type {ComparisonData} from '../../../modules/products/application/comparison';
export const dynamic='force-dynamic';
export const metadata=pageMetadata('/fa/compare','مقایسهٔ محصولات',{filtered:true});
export default async function Compare({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const query=await searchParams;let data:ComparisonData|null=null;
 try{data=await new ComparisonReader(db,process.env.ELI_APPROVER_USER_ID).read(query.ids);}catch(error){if(error instanceof Error&&(error.name==='ZodError'||error.message==='VALIDATION'))data={status:'invalid',items:[],candidates:[]};}
 if(!data)return <main className="mx-auto max-w-6xl px-6 py-12"><h1 className="text-4xl font-bold">مقایسهٔ محصولات</h1><p role="alert" className="mt-6 leading-8">مقایسه موقتاً در دسترس نیست؛ کمی بعد دوباره تلاش کنید.</p></main>;
 return <ComparisonView data={data}/>;
}
