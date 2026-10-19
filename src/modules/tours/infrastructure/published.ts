import {cache} from 'react';
import {publishedContent} from '../../content/infrastructure/published';
import type {PublicTour} from '../domain/types';
export const readPublishedTours=cache(async():Promise<PublicTour[]> => (await publishedContent()).filter(x=>x.kind==='tours').map(x=>({id:x.id,slug:x.slug,title:x.title,body:x.body,publishedAt:x.publishedAt!,tour:x.tour??null})));
export async function getPublishedTour(slug:string){if(!/^[a-z0-9-]{1,120}$/.test(slug))return null;return (await readPublishedTours()).find(x=>x.slug===slug)??null;}
