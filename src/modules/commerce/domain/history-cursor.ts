import {z} from 'zod';
const cursor=z.object({at:z.string().datetime(),id:z.string().min(1).max(120).regex(/^[a-zA-Z0-9_-]+$/)}).strict();
export const historyPageSize=20;
export function historyCursor(at:Date,id:string){return Buffer.from(JSON.stringify({at:at.toISOString(),id})).toString('base64url');}
export function readHistoryCursor(value?:string|null){
 if(value===undefined||value===null)return null;
 try{if(value.length>512||!/^[a-zA-Z0-9_-]+$/.test(value))throw new Error();const parsed=cursor.parse(JSON.parse(Buffer.from(value,'base64url').toString('utf8')));return {at:new Date(parsed.at),id:parsed.id};}catch{throw new Error('INVALID_CURSOR');}
}
