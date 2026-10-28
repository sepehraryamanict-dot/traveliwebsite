import type {ContentState} from '../../content/domain/workflow';
import type {CollectionDocument,CollectionInput} from '../domain/types';
export type CollectionChange={kind:'edit';input:CollectionInput}|{kind:'move';next:ContentState};
export interface CollectionRepository {
 create(actorId:string,input:CollectionInput):Promise<CollectionDocument>;
 get(id:string):Promise<CollectionDocument>;
 list():Promise<CollectionDocument[]>;
 mutate(actorId:string,id:string,expectedVersion:number,change:CollectionChange):Promise<CollectionDocument>;
}
