export const publicReadSources=['taxonomy:fa:JEWELI','taxonomy:fa:TRAVEL_SHOP','taxonomy:fa:SOUVENIR_SHOP','destination-menu:fa','contact:fa','partners:fa'] as const;
export type PublicReadSource=typeof publicReadSources[number];
export function assertPublicReadSource(source:unknown):asserts source is PublicReadSource{if(typeof source!=='string'||!(publicReadSources as readonly string[]).includes(source))throw new Error('INVALID_PUBLIC_CACHE_SOURCE');}

/** Single-instance, bounded cache. A committed DB epoch is part of every key. */
export class PublicReadCache{
 private entries=new Map<string,{expiresAt:number;task:Promise<unknown>}>();
 private now:()=>number;private capacity:number;
 constructor(options:{now?:()=>number;capacity?:number}={}){this.now=options.now??Date.now;this.capacity=options.capacity??64;if(!Number.isInteger(this.capacity)||this.capacity<1||this.capacity>64)throw new Error('INVALID_PUBLIC_CACHE_CAPACITY');}
 async read<T>(source:PublicReadSource,version:string,loader:()=>Promise<T>):Promise<T>{
  assertPublicReadSource(source);if(!/^\d{1,20}$/.test(version))throw new Error('INVALID_PUBLIC_CACHE_VERSION');
  const key=source+'\u001f'+version;let entry=this.entries.get(key);
  if(entry&&entry.expiresAt<=this.now()){this.entries.delete(key);entry=undefined;}
  if(entry){this.entries.delete(key);this.entries.set(key,entry);return structuredClone(await entry.task) as T;}
  const created={expiresAt:Infinity,task:Promise.resolve().then(loader).then(value=>structuredClone(value))};this.entries.set(key,created);
  while(this.entries.size>this.capacity)this.entries.delete(this.entries.keys().next().value!);
  try{const value=await created.task;created.expiresAt=this.now()+60000;return structuredClone(value);}
  catch(error){if(this.entries.get(key)===created)this.entries.delete(key);throw error;}
 }
}
const shared=globalThis as unknown as {traveliPublicReadCache?:PublicReadCache};
export const publicReadCache=shared.traveliPublicReadCache??(shared.traveliPublicReadCache=new PublicReadCache());
