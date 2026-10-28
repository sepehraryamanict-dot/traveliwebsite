import { cache } from 'react';
import { db } from '../../../lib/db';
import { logEvent, correlationId } from '../../../lib/observability/logging';
import type { PageSlug } from '../domain/pages';
import type {PrismaClient} from '@prisma/client';
import {PublicReadCache,publicReadCache} from '../../operations/public-read-cache';
import {readPublicReadVersion} from '../../operations/public-read-version';
export type PublishedSitePage = { id: string; title: string; body: string; publishedAt: Date; revision: number };
async function loadPage(slug:PageSlug,client:PrismaClient):Promise<PublishedSitePage|null>{
 const row=await client.content.findUnique({where:{locale_kind_slug:{locale:'fa',kind:'page',slug}},select:{id:true,publishedTitle:true,publishedBody:true,publishedAt:true,publishedRevision:true}});
 return row?.publishedTitle&&row.publishedBody&&row.publishedAt&&row.publishedRevision!==null?{id:row.id,title:row.publishedTitle,body:row.publishedBody,publishedAt:row.publishedAt,revision:row.publishedRevision}:null;
}
export async function readContactPageForNavigation(client:PrismaClient=db,publicCache:PublicReadCache|null=client===db?publicReadCache:null){
 const load=()=>loadPage('contact',client);if(!publicCache)return load();const version=await readPublicReadVersion(client,'contact:fa');return version===null?load():publicCache.read('contact:fa',version,load);
}
export const readSitePage = cache(async (slug: PageSlug): Promise<{ page: PublishedSitePage | null; unavailable: boolean }> => {
  try {
    const page=slug==='contact'?await readContactPageForNavigation():await loadPage(slug,db);
    return { page, unavailable: false };
  } catch { logEvent('error', 'content.page.unavailable', { requestId: correlationId(null) }); return { page: null, unavailable: true }; }
});
