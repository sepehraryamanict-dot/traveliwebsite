import {expect,test} from 'vitest';
import type {PrismaClient} from '@prisma/client';
import {PostgresPublicSearchProvider} from './postgres-search';
import {parseSearchQuery} from '../search';
test('an index without completed bootstrap is unavailable, not an invented zero-result response',async()=>{
 const client={$queryRaw:async()=>[{listings:false,live:false}], $transaction:async()=>[[{total:0,initialized:false}],[]]} as unknown as PrismaClient;
 await expect(new PostgresPublicSearchProvider(client).search(parseSearchQuery({q:'سفر'}))).rejects.toThrow('PUBLIC_SEARCH_INDEX_NOT_INITIALIZED');
});
test('database failures propagate instead of becoming successful empty search results',async()=>{
 const client={$queryRaw:()=>Promise.resolve([{listings:false,live:false}]),$transaction:async()=>{throw new Error('DB_DOWN');}} as unknown as PrismaClient;
 await expect(new PostgresPublicSearchProvider(client).search(parseSearchQuery({q:'سفر'}))).rejects.toThrow('DB_DOWN');
});
