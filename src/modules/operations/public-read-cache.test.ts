import {expect,test} from 'vitest';
import {PublicReadCache,type PublicReadSource} from './public-read-cache';
test('reuses public reads only until60seconds or a different committed source version',async()=>{
 let now=0,calls=0;const cache=new PublicReadCache({now:()=>now}),load=async()=>({sequence:++calls});
 expect(await cache.read('contact:fa','1',load)).toEqual({sequence:1});now=59999;expect(await cache.read('contact:fa','1',load)).toEqual({sequence:1});
 expect(await cache.read('contact:fa','2',load)).toEqual({sequence:2});now=60000;expect(await cache.read('contact:fa','1',load)).toEqual({sequence:3});
});
test('storefront namespaces do not share cached categories',async()=>{
 const cache=new PublicReadCache();expect(await cache.read('taxonomy:fa:JEWELI','1',async()=>['rings'])).toEqual(['rings']);expect(await cache.read('taxonomy:fa:TRAVEL_SHOP','1',async()=>['camping'])).toEqual(['camping']);
 await expect(cache.read('cart:user-1' as PublicReadSource,'1',async()=>['PRIVATE'])).rejects.toThrow('INVALID_PUBLIC_CACHE_SOURCE');
});
test('coalesces concurrent cold reads and returns independent copies to callers',async()=>{
 const cache=new PublicReadCache();let finish!:(value:{title:string}[])=>void,calls=0;
 const load=()=>{calls++;return new Promise<{title:string}[]>(resolve=>{finish=resolve;});};
 const a=cache.read('destination-menu:fa','1',load),b=cache.read('destination-menu:fa','1',load);await Promise.resolve();finish([{title:'public'}]);const [first,second]=await Promise.all([a,b]);first[0].title='MUTATED';expect(second[0].title).toBe('public');expect(calls).toBe(1);
 expect(await cache.read('destination-menu:fa','1',load)).toEqual([{title:'public'}]);
});
test('does not cache load failures and evicts old versions with bounded capacity',async()=>{
 const cache=new PublicReadCache({capacity:2});let calls=0;
 await expect(cache.read('contact:fa','1',async()=>{throw new Error('DB_DOWN');})).rejects.toThrow('DB_DOWN');
 expect(await cache.read('contact:fa','1',async()=>++calls)).toBe(1);
 await cache.read('contact:fa','2',async()=>++calls);await cache.read('contact:fa','3',async()=>++calls);
 expect(await cache.read('contact:fa','1',async()=>++calls)).toBe(4);
});
