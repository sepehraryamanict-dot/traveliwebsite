'use client';
import {useState} from 'react';
import Link from 'next/link';
import type {DestinationQuery} from '../../modules/destinations/domain/discovery';
import {changeDestinationSelection,destinationSearchOptions,type DestinationSearchPlace,type DestinationSelection} from './search-selection';
export function DestinationSearch({query,places}:{query:DestinationQuery;places:DestinationSearchPlace[]}){
 const [selection,setSelection]=useState<DestinationSelection>({country:query.country??'',region:query.region??'',city:query.city??''});
 const {countries,regions,cities,selectedCity}=destinationSearchOptions(places,selection);
 const change=(field:keyof DestinationSelection,value:string)=>setSelection(s=>changeDestinationSelection(s,field,value));
 return <form id="destination-search" action="/fa/destinations" className="destination-search">
 <label>نام شهر، استان یا مقصد<input name="q" className="field-input" maxLength={200} defaultValue={query.q} placeholder="کجا را کشف کنیم؟"/></label>
 <label>کشور<select name="country" className="field-input" value={selection.country} onChange={e=>change('country',e.target.value)}><option value="">ایران و جهان</option>{countries.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 <label>استان / منطقه<select name="region" className="field-input" value={selection.region} onChange={e=>change('region',e.target.value)}><option value="">همه مناطق / بدون منطقه</option>{regions.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 <label>شهر<select name="city" className="field-input" value={selection.city} onChange={e=>change('city',e.target.value)}><option value="">همه شهرها</option>{cities.map(c=><option key={c.primaryPlaceId} value={c.primaryPlaceId}>{c.title} · {c.geography.region?.name} · {c.geography.country.name}</option>)}</select></label>
 <input type="hidden" name="view" value={query.view}/>{query.category&&<input type="hidden" name="category" value={query.category}/>}<button className="button-primary">جست‌وجوی مقاصد</button>
 {selectedCity&&<Link className="underline" href={selectedCity.href}>ورود به {selectedCity.title}؛ اقامتگاه، سوغات و سفرنامه</Link>}
 </form>;
}
