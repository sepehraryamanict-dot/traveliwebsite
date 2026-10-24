import {z} from 'zod';
import type {PlaceIdentity} from './types';
export const placeId=z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const boundedText=(max:number)=>z.string().trim().min(1).max(max).refine(s=>!s.includes('\u0000'));
const cityIds=z.array(placeId).max(20).refine(ids=>new Set(ids).size===ids.length);
export const cityPlaceIds=cityIds.optional();
export const parseCityPlaceIds=(input:unknown)=>cityPlaceIds.parse(input)??[];
export const placeSchema=z.object({id:placeId,slug:placeId,kind:z.enum(['COUNTRY','REGION','CITY']),parentId:placeId.nullable().default(null),countryId:placeId,name:boundedText(180),aliases:z.array(boundedText(180)).max(20).default([]),sourceReference:boundedText(2000),expectedVersion:z.number().int().min(0),status:z.enum(['ACTIVE','RETIRED']).default('ACTIVE')}).strict();
export type PlaceInput=z.infer<typeof placeSchema>;
export const parsePlace=(input:unknown)=>placeSchema.parse(input);
export function validateHierarchy(value:PlaceIdentity,parent:PlaceIdentity|null,country:PlaceIdentity|null){
 const invalid=()=>{throw new Error('INVALID_HIERARCHY');};
 if(value.kind==='COUNTRY'){if(value.parentId!==null||value.countryId!==value.id)invalid();return;}
 if(!parent||!country||country.kind!=='COUNTRY'||country.id!==value.countryId||parent.id!==value.parentId||parent.id===value.id||parent.countryId!==value.countryId)invalid();
 if(value.kind==='REGION'&&parent!.kind!=='COUNTRY')invalid();
 if(value.kind==='CITY'&&parent!.kind!=='COUNTRY'&&parent!.kind!=='REGION')invalid();
}
const bindingSchema=z.object({originProvinceId:placeId.optional(),originCityId:placeId.optional(),placeId,expectedVersion:z.number().int().min(0)}).strict().refine(v=>Boolean(v.originProvinceId)!==Boolean(v.originCityId));
export const parseLegacyBinding=(input:unknown)=>bindingSchema.parse(input);
