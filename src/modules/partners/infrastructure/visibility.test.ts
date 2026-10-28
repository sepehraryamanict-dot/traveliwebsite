import {expect,test} from 'vitest';
import type {Prisma} from '@prisma/client';
import {partnerVisibilityAvailable,visibleSupplyIds} from './visibility';
const reader=(rows:{listings:boolean;live:boolean}[])=>({$queryRaw:async()=>rows}) as unknown as Prisma.TransactionClient;

test('only a genuinely absent legacy schema permits compatibility reads',async()=>{
 expect(await partnerVisibilityAvailable(reader([{listings:false,live:false}]))).toBe(false);
 expect(await visibleSupplyIds(reader([{listings:false,live:false}]),'PRODUCT',['legacy'])).toEqual(new Set(['legacy']));
 expect(await partnerVisibilityAvailable(reader([{listings:true,live:true}]))).toBe(true);
});
test.each([{listings:true,live:false},{listings:false,live:true}])('partial migration fails closed: %j',async schema=>{
 await expect(visibleSupplyIds(reader([schema]),'PRODUCT',['known'])).rejects.toThrow('PARTNER_SCHEMA_NOT_READY');
});
test('database errors and malformed schema results never become a public visibility grant',async()=>{
 const client={$queryRaw:async()=>{throw new Error('DATABASE_UNAVAILABLE');}} as unknown as Prisma.TransactionClient;
 await expect(visibleSupplyIds(client,'PRODUCT',['known'])).rejects.toThrow('DATABASE_UNAVAILABLE');
 await expect(visibleSupplyIds(reader([]),'PRODUCT',['known'])).rejects.toThrow('PARTNER_SCHEMA_NOT_READY');
});
