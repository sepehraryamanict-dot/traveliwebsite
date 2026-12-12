import {z} from 'zod';
import {cityPlaceIds} from '../../destinations/domain/validation';
import {narrativeKinds,narrativeSlugPattern} from './types';
import {narrativeEditorialSchema} from './editorial';
const identity=z.string().trim().min(1).max(120);
const uniqueIds=z.array(identity).max(20).refine(ids=>new Set(ids).size===ids.length,'DUPLICATE_PARENT');
const links=z.array(z.object({kind:z.enum(['product','gallery','news','tours']),id:identity})).max(40).refine(items=>new Set(items.map(item=>`${item.kind}:${item.id}`)).size===items.length,'DUPLICATE_LINK');
export const narrativeEditInput=z.object({editorial:narrativeEditorialSchema.optional(),destinationPlaceIds:cityPlaceIds,locale:z.literal('fa'),slug:z.string().max(120).regex(narrativeSlugPattern),title:z.string().trim().min(1).max(180),body:z.string().trim().min(1).max(50000),journeyIds:uniqueIds,links,coverMediaId:identity.optional()});
export const narrativeInput=narrativeEditInput.extend({kind:z.enum(narrativeKinds)}).superRefine((input,context)=>{
 if(input.kind==='JOURNEY'&&input.journeyIds.length)context.addIssue({code:'custom',path:['journeyIds'],message:'JOURNEY_CANNOT_HAVE_PARENTS'});
 if(input.kind==='EXPERIENCE'&&!input.journeyIds.length)context.addIssue({code:'custom',path:['journeyIds'],message:'EXPERIENCE_REQUIRES_JOURNEY'});
});
