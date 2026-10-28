export type DestinationSelection={country:string;region:string;city:string};
export type DestinationSearchPlace={kind:string;primaryPlaceId:string;title:string;href:string;geography:{country:{id:string;name:string};region?:{id:string;name:string}}};
export function changeDestinationSelection(current:DestinationSelection,field:keyof DestinationSelection,value:string):DestinationSelection{
 if(field==='country')return {country:value,region:'',city:''};
 if(field==='region')return {...current,region:value,city:''};
 return {...current,city:value};
}
export function destinationSearchOptions(places:readonly DestinationSearchPlace[],selection:DestinationSelection){
 const countries=[...new Map(places.map(d=>[d.geography.country.id,d.geography.country])).values()];
 const regions=[...new Map(places.filter(d=>(!selection.country||d.geography.country.id===selection.country)&&d.geography.region).map(d=>[d.geography.region!.id,d.geography.region!])).values()];
 const cities=places.filter(d=>d.kind==='CITY'&&(!selection.country||d.geography.country.id===selection.country)&&(!selection.region||d.geography.region?.id===selection.region));
 return {countries,regions,cities,selectedCity:cities.find(c=>c.primaryPlaceId===selection.city)};
}
