import type {ContentState} from '../../content/domain/workflow';
export type CollectionInput={slug:string;title:string;description:string;coverMediaId?:string;productIds:string[]};
export type CollectionDocument=CollectionInput&{id:string;state:ContentState;version:number;createdById:string;publishedSlug:string|null;publishedAt:Date|null};
export type PublicCollection=CollectionInput&{id:string;publishedAt:Date};
