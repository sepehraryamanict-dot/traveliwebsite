import {z} from 'zod';
import {states,transition,type ContentState} from '../../content/domain/workflow';
import type {ProductActor} from '../../products/application/repository';
import type {CollectionRepository} from './repository';
import {parseCollectionInput} from '../domain/validation';
const version=z.number().int().positive();
function admin(actor:ProductActor){if(!actor.roles.some(role=>role==='Admin'||role==='Super Admin'))throw new Error('FORBIDDEN');}
export class CollectionManagementService {
 constructor(private repository:CollectionRepository,private observer?:(paths:string[])=>Promise<void>){}
 async create(actor:ProductActor,input:unknown){admin(actor);return this.repository.create(actor.id,parseCollectionInput(input));}
 async get(actor:ProductActor,id:string){admin(actor);return this.repository.get(id);}
 async list(actor:ProductActor){admin(actor);return this.repository.list();}
 async edit(actor:ProductActor,id:string,expectedVersion:number,input:unknown){admin(actor);version.parse(expectedVersion);return this.repository.mutate(actor.id,id,expectedVersion,{kind:'edit',input:parseCollectionInput(input)});}
 async move(actor:ProductActor,id:string,expectedVersion:number,next:ContentState){
  admin(actor);version.parse(expectedVersion);z.enum(states).parse(next);const current=await this.repository.get(id);
  if(current.version!==expectedVersion)throw new Error('CONFLICT');
  if(!(next==='Archived'&&current.publishedAt))transition(current.state,next,actor.roles);
  const result=await this.repository.mutate(actor.id,id,expectedVersion,{kind:'move',next});
  if(next==='Published'||next==='Archived')await this.observer?.([...new Set(['/fa/jeweli/collections','/sitemap.xml',`/api/collections/${id}/cover`,...[current.publishedSlug,result.publishedSlug].filter(Boolean).map(slug=>`/fa/jeweli/collections/${slug}`)])]);
  return result;
 }
}
