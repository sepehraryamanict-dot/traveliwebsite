import type {NarrativeDocument,NarrativeInput,NarrativeEditInput,NarrativeKind} from '../domain/types';
import type {NarrativeState} from '../domain/workflow';
export type NarrativeChange={kind:'edit';input:NarrativeEditInput}|{kind:'move';next:NarrativeState};
export interface NarrativeRepository {
 create(actorId:string,input:NarrativeInput):Promise<NarrativeDocument>;
 get(id:string):Promise<NarrativeDocument>;
 list(kind?:NarrativeKind):Promise<NarrativeDocument[]>;
 mutate(actorId:string,id:string,expectedVersion:number,change:NarrativeChange):Promise<NarrativeDocument>;
}
export interface NarrativeCoverRegistry {supports(storageKey:string):boolean}
