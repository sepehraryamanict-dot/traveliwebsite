import {z} from 'zod';
import type {RatingWriteInput,RatingQuery} from './types';
export function parseRatingWrite(input:unknown):RatingWriteInput{return z.object({score:z.number().int().min(1).max(5),expectedVersion:z.number().int().min(0).max(2147483646),body:z.string().trim().min(1).max(4000).refine(value=>!value.includes('\u0000')).nullable().optional()}).strict().parse(input);}
export function parseRatingQuery(input:Record<string,string|string[]|undefined>):RatingQuery {
 const min=input.minRating===''?undefined:input.minRating;const sort=input.sort===''?undefined:input.sort;
 if((min!==undefined&&(typeof min!=='string'||!/^[1-5]$/.test(min)))||(sort!==undefined&&(typeof sort!=='string'||!['default','rating','rating-count'].includes(sort))))return {sort:'default',invalid:true};
 return {sort:(sort as RatingQuery['sort'])??'default',invalid:false,...(min?{minRating:Number(min)}:{})};
}
