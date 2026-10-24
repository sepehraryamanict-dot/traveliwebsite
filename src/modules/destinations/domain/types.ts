export type PlaceKind='COUNTRY'|'REGION'|'CITY';
export type PlaceIdentity={id:string;kind:PlaceKind;parentId:string|null;countryId:string};
export type PlaceOption={id:string;kind:PlaceKind;label:string;countryId:string;regionId?:string};
export type Coordinate={latitude:number;longitude:number};
export type ReleasedLocation={mode:'EXACT'|'APPROXIMATE';point:Coordinate}|{mode:'HIDDEN'};
export type DestinationCategory='PRISTINE'|'HISTORICAL'|'NATURAL'|'PHOTOGRAPHY';
export type SourceKind='stay'|'souvenir'|'narrative'|'tour';
export type PublishedPlaceOwner={kind:'stay'|'souvenir'|'narrative';id:string;revisionId:string}|{kind:'tour';id:string;revisionVersion:number};
