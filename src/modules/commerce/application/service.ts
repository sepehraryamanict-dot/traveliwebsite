import {z} from 'zod';
import type {PrismaCommerceRepository} from '../infrastructure/repository';
import {stockAdjustment} from '../domain/stock';
export type CommerceActor={id:string;roles:string[]};
export type CommerceRepository=Pick<PrismaCommerceRepository,'adjustStock'|'listStock'|'add'|'change'|'read'>;
const quantity=z.object({quantity:z.number().int().min(1).max(99)}).strict();
const positiveVersion=z.number().int().min(1).max(2147483646);
function user(actor:CommerceActor|null){if(!actor?.id)throw new Error('AUTH_REQUIRED');return actor;}
function administrator(actor:CommerceActor|null){const verified=user(actor);if(!verified.roles.some(role=>['Admin','Super Admin'].includes(role)))throw new Error('FORBIDDEN');return verified;}
export class CommerceService{
 constructor(private repository:CommerceRepository){}
 async adjustStock(actor:CommerceActor|null,productId:string,expectedVersion:number,input:unknown){const verified=administrator(actor);const parsed=stockAdjustment.parse({...z.object({onHand:z.number(),reason:z.string()}).strict().parse(input),expectedVersion});return this.repository.adjustStock(verified.id,productId,parsed.expectedVersion,parsed.onHand,parsed.reason);}
 async listStock(actor:CommerceActor|null){administrator(actor);return this.repository.listStock();}
 async add(actor:CommerceActor|null,productId:string,input:unknown){const verified=user(actor);const parsed=quantity.parse(input);return this.repository.add(verified.id,productId,parsed.quantity);}
 async change(actor:CommerceActor|null,productId:string,expectedVersion:number,input:unknown){const verified=user(actor);positiveVersion.parse(expectedVersion);const parsed=quantity.parse(input);return this.repository.change(verified.id,productId,expectedVersion,parsed.quantity);}
 async remove(actor:CommerceActor|null,productId:string,expectedVersion:number){const verified=user(actor);positiveVersion.parse(expectedVersion);return this.repository.change(verified.id,productId,expectedVersion,null);}
 async read(actor:CommerceActor|null){return this.repository.read(user(actor).id);}
}
