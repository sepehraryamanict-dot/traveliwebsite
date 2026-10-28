import {z} from 'zod';
import type {CollectionInput} from './types';
const schema=z.object({slug:z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),title:z.string().trim().min(1).max(180),description:z.string().trim().max(5000),coverMediaId:z.string().min(1).max(120).optional(),productIds:z.array(z.string().min(1).max(120)).max(100).refine(ids=>new Set(ids).size===ids.length,'Duplicate collection members')}).strict();
export function parseCollectionInput(input:unknown):CollectionInput{return schema.parse(input);}
