export type EditorialFormState={status:'idle'|'success'|'error';code?:string;id?:string;version?:number};
export type EditorialCommand={operation:'save-profile'|'publish-profile'|'save-record'|'publish-record'|'archive-record';id:string|null;version:number;productId?:string;kind?:'EVALUATION'|'MEDIA'|'CLAIM'};
