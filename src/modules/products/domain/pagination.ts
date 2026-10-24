export type CatalogPagination={page:number;size:24;invalid:boolean};
export function parseCatalogPagination(input:Record<string,string|string[]|undefined>):CatalogPagination{
 const value=input.page;if(value===undefined)return {page:1,size:24,invalid:false};
 if(typeof value!=='string'||!/^[1-9]\d{0,4}$/.test(value)||Number(value)>10000)return {page:1,size:24,invalid:true};
 return {page:Number(value),size:24,invalid:false};
}
export function catalogPageHref(base:string,input:Record<string,string|string[]|undefined>,page:number):string{
 if(!Number.isSafeInteger(page)||page<1||page>10000)throw new Error('INVALID_CATALOG_PAGE');
 const query=new URLSearchParams();for(const key of ['category','destination','group','province','city','minRating','sort'])if(typeof input[key]==='string'&&input[key])query.set(key,input[key]);
 if(page>1)query.set('page',String(page));const anchor=base==='/fa/souvenirs'?'souvenir-catalog':'store-catalog';return base+(query.size?'?'+query:'')+'#'+anchor;
}
