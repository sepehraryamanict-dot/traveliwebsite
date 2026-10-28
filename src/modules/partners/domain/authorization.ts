import {assertEli} from '../../ratings/domain/editorial';
import type {PartnerPermission} from './types';
export type ActivePartnerActor={id:string;deletedAt:Date|null;roles:{role:string}[]};
export function assertPartnerPermission(actor:ActivePartnerActor|null,permission:PartnerPermission,ownerId:string,eliUserId?:string):void {
 if(!actor||actor.deletedAt)throw new Error('AUTH_REQUIRED');
 if(permission==='ELI'){assertEli(actor.id,eliUserId);return;}
 const staff=actor.id===eliUserId||actor.roles.some(r=>r.role==='Admin'||r.role==='Super Admin');
 if(permission==='OWNER'&&actor.id!==ownerId)throw new Error('NOT_FOUND');
 if(permission==='STAFF'&&!staff)throw new Error('FORBIDDEN');
 if(permission==='READER'&&actor.id!==ownerId&&!staff)throw new Error('NOT_FOUND');
}
