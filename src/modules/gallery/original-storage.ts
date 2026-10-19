export type OriginalCandidate={key:string;label:string;mimeType:string;alt:string};
export interface OriginalStorage{
 readonly name:string;
 candidates():OriginalCandidate[];
 read(key:string):Promise<{body:string|Uint8Array;mimeType:string}>;
}
const candidates:ReadonlyArray<Readonly<OriginalCandidate>>=[
 {key:'licensed/public-sample-original',label:'اصل نمونهٔ آزمایشی منظره',mimeType:'image/svg+xml',alt:'فایل نمونهٔ محلی؛ منظرهٔ ترسیمی'},
 {key:'licensed/vip-sample-original',label:'اصل نمونهٔ آزمایشی سفر',mimeType:'image/svg+xml',alt:'فایل نمونهٔ محلی؛ تصویر ترسیمی سفر'},
];
/** Distinct from membership viewing assets; no path/URL or provider SDK is accepted. */
export class LocalOriginalStorage implements OriginalStorage{
 readonly name='local-originals';
 candidates(){return candidates.map(candidate=>({...candidate}));}
 async read(key:string){
  const index=candidates.findIndex(candidate=>candidate.key===key);if(index<0)throw new Error('NOT_FOUND');
  const accent=index===0?'#5ee6ed':'#f579d8';
  return {mimeType:'image/svg+xml',body:`<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="1500" viewBox="0 0 2000 1500"><rect width="2000" height="1500" fill="white"/><circle cx="1500" cy="350" r="180" fill="#fbc448"/><path d="M0 1500L650 500L1250 1500L1650 850L2000 1500" fill="${accent}"/><text x="100" y="180" font-size="64" fill="#18372f">TRAVELI LOCAL LICENSE SAMPLE ${index+1}</text></svg>`};
 }
}
