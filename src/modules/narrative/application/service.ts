import {z} from 'zod';
import type {NarrativeRepository} from './repository';
import type {NarrativeInput,NarrativeEditInput,NarrativeDocument} from '../domain/types';
import {narrativeInput,narrativeEditInput} from '../domain/validation';
import {narrativeTransition,narrativeStates,type NarrativeState} from '../domain/workflow';
export type NarrativeActor={id:string;roles:string[]};
function guard(actor:NarrativeActor){if(!actor.roles.includes('Admin')&&!actor.roles.includes('Super Admin'))throw new Error('FORBIDDEN');}
const versionInput=z.number().int().positive();
export class NarrativeService {
 constructor(private repository:NarrativeRepository,private observer?:(item:NarrativeDocument,previous:NarrativeDocument)=>Promise<void>){}
 async create(actor:NarrativeActor,input:NarrativeInput){guard(actor);return this.repository.create(actor.id,narrativeInput.parse(input));}
 async edit(actor:NarrativeActor,id:string,version:number,input:NarrativeEditInput){guard(actor);return this.repository.mutate(actor.id,id,versionInput.parse(version),{kind:'edit',input:narrativeEditInput.parse(input)});}
 async move(actor:NarrativeActor,id:string,version:number,next:NarrativeState){
  guard(actor);versionInput.parse(version);z.enum(narrativeStates).parse(next);const current=await this.repository.get(id);if(current.version!==version)throw new Error('CONFLICT');
  if(!(next==='Archived'&&current.publishedAt))narrativeTransition(current.state,next,actor.roles);
  const item=await this.repository.mutate(actor.id,id,version,{kind:'move',next});
  if(next==='Published'||next==='Archived')await this.observer?.(item,current);return item;
 }
}
