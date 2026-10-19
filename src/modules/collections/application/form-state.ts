import {z} from 'zod';
export type CollectionFormState={status:'idle'}|{status:'error';code:string;values?:Record<string,string>;fieldErrors?:Record<string,string[]>};
export function readCollectionForm(data:FormData):unknown{return {slug:data.get('slug'),title:data.get('title'),description:data.get('description')??'',productIds:data.getAll('productIds'),...(data.get('coverMediaId')?{coverMediaId:data.get('coverMediaId')}:{})};}
export function collectionFormError(error:unknown,data:FormData):CollectionFormState {
 const values:Record<string,string>={};for(const key of ['slug','title','description','coverMediaId']){const value=data.get(key);if(typeof value==='string')values[key]=value;}
 values.productIds=JSON.stringify(data.getAll('productIds').filter(value=>typeof value==='string'));
 const known=['CONFLICT','FORBIDDEN','AUTH_REQUIRED','NOT_FOUND','DUPLICATE_COLLECTION','INVALID_COLLECTION_PRODUCT','UNPUBLISHED_COLLECTION_PRODUCT','EMPTY_COLLECTION','INVALID_MEDIA','INVALID_TRANSITION'];
 return {status:'error',code:error instanceof z.ZodError?'VALIDATION':error instanceof Error&&known.includes(error.message)?error.message:'FAILED',values,...(error instanceof z.ZodError?{fieldErrors:z.flattenError(error).fieldErrors}:{})};
}
