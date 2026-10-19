import Link from 'next/link';
import {redirect,notFound} from 'next/navigation';
import {requireRole} from '../../../../../lib/auth/guards';
import {narrativeRepository} from '../../../../../modules/narrative/infrastructure';
import {loadNarrativeChoices} from '../../../../../modules/narrative/infrastructure/choices';
import {narrativeStateLabels} from '../../../../../modules/narrative/domain/workflow';
import {narrativePath} from '../../../../../modules/narrative/domain/types';
import {NarrativeForm,NarrativeWorkflow} from '../../../../../components/narrative/editor-form';
import {AdminAccessDenied} from '../../../../../components/content/admin-access-denied';
import {pageMetadata} from '../../../../../modules/seo/metadata';
export const dynamic='force-dynamic';export const metadata=pageMetadata('/fa/admin/narratives','ویرایش روایت');
export default async function Editor({params}:{params:Promise<{id:string}>}){
 try{await requireRole('Admin');}catch(error){if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');if(error instanceof Error&&error.message==='FORBIDDEN')return <AdminAccessDenied/>;throw error;}
 const {id}=await params;const item=await narrativeRepository.get(id).catch(error=>{if(error instanceof Error&&error.message==='NOT_FOUND')notFound();throw error;});const choices=await loadNarrativeChoices();
 return <main className="mx-auto max-w-5xl px-6 py-12"><Link href="/fa/admin/narratives" className="font-bold underline">بازگشت به مدیریت روایت‌ها</Link><h1 className="mt-7 break-words text-3xl font-bold">{item.title}</h1><p role="status" className="mt-4 font-bold">{narrativeStateLabels[item.state]}</p><p className="mt-3 text-sm text-muted">نسخه: {item.version}</p>{item.publishedSlug&&<Link href={narrativePath(item.kind,item.publishedSlug)!} className="mt-5 inline-block font-bold underline">مشاهده نسخه عمومی</Link>}<NarrativeForm initial={item} choices={choices}/><NarrativeWorkflow item={item}/></main>;
}
