import {narrativeMediaIds,type JourneyCollectionId} from '../../modules/narrative/domain/editorial';
import {ExperienceDirectory,ExperienceReader} from './experience-pages';
import {readExperienceAssets} from './experience-assets';
import {ServiceReviews} from '../ratings/service-reviews';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {JourneyLibrary,JourneyNotebook} from './journey-library';
import {readLibraryEditorialImages} from './library-assets';
import Link from 'next/link';

import {cache} from 'react';
import {notFound} from 'next/navigation';
import {readPublishedNarratives,readNarrativeLinks} from '../../modules/narrative/infrastructure/published';
import {publishedNarrativeCoverKey,publishedNarrativeMediaKey} from '../../modules/narrative/infrastructure/cover';
import {narrativeListPaths,narrativePath,type NarrativeKind,type PublishedNarrative} from '../../modules/narrative/domain/types';
import {pageMetadata} from '../../modules/seo/metadata';
import {correlationId,logEvent} from '../../lib/observability/logging';
import {galleryItems} from '../../modules/gallery/service';
import {catalogPhoto} from '../../modules/gallery/catalog-reader';
import {catalogReady} from '../../modules/gallery/catalog-schema';
import type {PublicNarrativeLink} from '../../modules/narrative/infrastructure/published';
const names:Record<NarrativeKind,string>={JOURNEY:'روایت‌ها',EXPERIENCE:'تجربه‌ها'};
function isJourney(kind:NarrativeKind):boolean{return kind==='JOURNEY';}
function failure(){logEvent('error','narrative.public-unavailable',{requestId:correlationId(null)});}
const load=cache(async()=>{try{return {items:await readPublishedNarratives(),unavailable:false};}catch{failure();return {items:[] as PublishedNarrative[],unavailable:true};}});
function preview(body:string){return [...body.replace(/\s+/g,' ').trim()].slice(0,160).join('');}
function json(value:unknown){return JSON.stringify(value).replace(/</g,'\\u003c');}
const origin=()=>process.env.APP_URL??'http://localhost:3000';
export async function narrativeListMetadata(kind:NarrativeKind,collection?:JourneyCollectionId){const {items}=await load();return {...pageMetadata(narrativeListPaths[kind],kind==='JOURNEY'?'روایت‌های سفر | مجله تراولی':'تجربه‌های سفر | مجله تراولی',{filtered:!!collection||!items.some(item=>item.kind===kind)}),...(kind==='JOURNEY'?{description:'کتابخانه روایت‌های سفر تراولی؛ دفترهای سفر را باز کنید و تجربه‌ها و تصویرهای مرتبط با هر روایت را دنبال کنید.'}:{description:'تجربه‌های سفر تراولی؛ تصویرها، جزئیات لحظه‌ها و روایت‌های مرتبط را ببینید و تجربه‌های منتشرشده را پیدا کنید.'})};}
export async function narrativeMetadata(kind:NarrativeKind,slug:string){const {items}=await load();const item=items.find(item=>item.kind===kind&&item.slug===slug);return {...pageMetadata(narrativePath(kind,slug)??narrativeListPaths[kind],item?.title??names[kind],{filtered:!item}),...(item?{description:preview(item.body)}:{})};}
async function covers(items:PublishedNarrative[]){return new Map(await Promise.all(items.map(async item=>{try{return [item.id,await publishedNarrativeCoverKey(item.id)?`/api/narrative/${encodeURIComponent(item.id)}/media`:undefined] as const;}catch{failure();return [item.id,undefined] as const;}})));}
async function notebookPhotos(links: PublicNarrativeLink[]) {
 const selected = links.filter(link => link.kind === 'gallery');
 if (!selected.length) return [];

 const [legacy, hasCatalog] = await Promise.all([galleryItems(null, 'public'), catalogReady()]);
 const legacyUrls = new Map(legacy.flatMap(item => item.locked ? [] : [[item.id, item.mediaUrl] as const]));
 const photos = await Promise.all(selected.map(async link => {
  const legacyUrl = legacyUrls.get(link.id);
  const photo = !legacyUrl && hasCatalog ? await catalogPhoto(null, link.id) : null;
  const src = legacyUrl ?? (photo?.access === 'public' ? photo.mediaUrl : undefined);
  return src ? {id: link.id, src, href: link.href, title: link.title, alt: photo?.alt ?? link.title} : null;
 }));
 return photos.filter(photo => photo !== null);
}
function Unavailable({kind}:{kind:NarrativeKind}){return <main className="mx-auto max-w-5xl px-6 py-14"><div className="surface-card p-8"><h1 className="text-3xl font-bold">{kind==='JOURNEY'?'روایت‌های سفر':'تجربه‌های سفر'}</h1><p role="alert" className="mt-6 leading-8">این بخش موقتاً در دسترس نیست. کمی بعد دوباره تلاش کنید.</p><Link href="/fa" className="button-primary mt-7">بازگشت به تراولی</Link></div></main>;}
export async function NarrativeList({kind,collection}:{kind:NarrativeKind;collection?:JourneyCollectionId}){
 const result=await load();if(result.unavailable)return <Unavailable kind={kind}/>;const allItems=result.items.filter(item=>item.kind===kind);const items=allItems.filter(item=>!collection||item.editorial?.collectionIds.includes(collection));const images=await covers(items);
 if(isJourney(kind))return <><JourneyLibrary items={items} allItems={allItems} collection={collection} images={images} editorialImages={readLibraryEditorialImages()} hero={existsSync(join(process.cwd(),'public/images/journeys/library-hero.webp'))?'/images/journeys/library-hero.webp':undefined}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:json({'@context':'https://schema.org','@type':'CollectionPage',name:'روایت‌های سفر | مجله تراولی',url:origin()+'/fa/journeys',mainEntity:{'@type':'ItemList',numberOfItems:items.length,itemListElement:items.map((item,index)=>({'@type':'ListItem',position:index+1,name:item.title,url:origin()+narrativePath(item.kind,item.slug)}))}})}}/></>;
 return <><ExperienceDirectory items={items} journeys={result.items.filter(item=>item.kind==='JOURNEY')} images={images} assets={readExperienceAssets()}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:json({'@context':'https://schema.org','@type':'CollectionPage',name:'تجربه‌های سفر | مجله تراولی',url:origin()+'/fa/experiences',mainEntity:{'@type':'ItemList',numberOfItems:items.length,itemListElement:items.map((item,index)=>({'@type':'ListItem',position:index+1,name:item.title,url:origin()+narrativePath(item.kind,item.slug)}))}})}}/></>;
}
export async function NarrativeDetail({kind,slug}:{kind:NarrativeKind;slug:string}){
 const result=await load();if(result.unavailable)return <Unavailable kind={kind}/>;const item=result.items.find(item=>item.kind===kind&&item.slug===slug);if(!item)notFound();
 const related=kind==='JOURNEY'?result.items.filter(row=>row.kind==='EXPERIENCE'&&row.journeyIds.includes(item.id)):result.items.filter(row=>row.kind==='JOURNEY'&&item.journeyIds.includes(row.id)).sort((a,b)=>item.journeyIds.indexOf(a.id)-item.journeyIds.indexOf(b.id));
 const reviews=kind==='EXPERIENCE'?await ServiceReviews({target:{kind:'EXPERIENCE',id:item.id}}):null;
 const images=await covers([item,...related]);const links=await readNarrativeLinks(item.links).catch(()=>{failure();return [];});
 if(isJourney(kind)){
  const photos=await notebookPhotos(links).catch(()=>{failure();return [];});
  const chapterImages=new Map<string,string>();
  for(const mediaId of narrativeMediaIds(item)){try{if(await publishedNarrativeMediaKey(item.id,mediaId))chapterImages.set(mediaId,`/api/narrative/${encodeURIComponent(item.id)}/media/${encodeURIComponent(mediaId)}`);}catch{failure();}}
  return <><JourneyNotebook chapterImages={chapterImages} item={item} experiences={related} images={images} links={links} photos={photos}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:json({'@context':'https://schema.org','@type':'CreativeWork',headline:item.title,inLanguage:'fa',datePublished:item.publishedAt.toISOString(),url:origin()+narrativePath(kind,slug)})}}/></>;
 }
 return <><ExperienceReader item={item} parents={related} images={images} links={links} reviews={reviews}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:json({'@context':'https://schema.org','@type':'Article',headline:item.title,inLanguage:'fa',datePublished:item.publishedAt.toISOString(),url:origin()+narrativePath(kind,slug)})}}/></>;
}
