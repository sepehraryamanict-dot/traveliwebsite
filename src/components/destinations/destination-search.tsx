'use client';

import {useState} from 'react';
import Link from 'next/link';
import type {DestinationQuery} from '../../modules/destinations/domain/discovery';
import {changeDestinationSelection, destinationSearchOptions, type DestinationSearchPlace, type DestinationSelection} from './search-selection';

const categories = [
  ['pristine', 'طبیعت بکر'], ['historical', 'تاریخ و فرهنگ'],
  ['natural', 'جاذبه‌های طبیعی'], ['photography', 'عکاسی'],
  ['short-trip', 'سفر کوتاه'], ['editor-pick', 'پیشنهاد تراولی'],
];
const months = ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'];

export function DestinationSearch({query, places}: {query: DestinationQuery; places: DestinationSearchPlace[]}) {
  const [selection, setSelection] = useState<DestinationSelection>({country: query.country ?? '', region: query.region ?? '', city: query.city ?? ''});
  const {countries, regions, cities, selectedCity} = destinationSearchOptions(places, selection);
  const change = (field: keyof DestinationSelection, value: string) => setSelection(current => changeDestinationSelection(current, field, value));

  return <form id="destination-search" action="/fa/destinations" className="destination-search destination-search--compact">
    <div className="destination-search-main">
      <label>نام مقصد، شهر یا استان<input name="q" className="field-input" maxLength={200} defaultValue={query.q} placeholder="کجا را کشف کنیم؟" /></label>
      <label>کشور<select name="country" className="field-input" value={selection.country} onChange={event => change('country', event.target.value)}>
        <option value="">ایران و جهان</option>
        {countries.map(country => <option key={country.id} value={country.id}>{country.name}</option>)}
      </select></label>
      <button className="destination-hero-primary" type="submit">جست‌وجوی مقاصد</button>
    </div>
    <details className="destination-filter-panel" open={Boolean(query.region || query.city || query.category || query.season)}>
      <summary>فیلترهای بیشتر</summary>
      <div className="destination-filter-fields">
        <label>استان / منطقه<select name="region" className="field-input" value={selection.region} onChange={event => change('region', event.target.value)}>
          <option value="">همه مناطق / بدون منطقه</option>
          {regions.map(region => <option key={region.id} value={region.id}>{region.name}</option>)}
        </select></label>
        <label>شهر<select name="city" className="field-input" value={selection.city} onChange={event => change('city', event.target.value)}>
          <option value="">همه شهرها</option>
          {cities.map(city => <option key={city.primaryPlaceId} value={city.primaryPlaceId}>{[city.title, city.geography.region?.name, city.geography.country.name].filter(Boolean).join(' · ')}</option>)}
        </select></label>
        <label>حال‌وهوای سفر<select name="category" className="field-input" defaultValue={query.category ?? ''}>
          <option value="">همه موضوع‌ها</option>
          {query.category === 'popular' && <option value="popular">پربازدید</option>}
          {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>زمان مناسب<select name="season" className="field-input" defaultValue={query.season ?? ''}>
          <option value="">همه زمان‌ها</option><option value="now">مناسب این ماه</option>
          {months.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
        </select></label>
      </div>
    </details>
    <input type="hidden" name="view" value={query.view} />
    {query.bounds && <><input type="hidden" name="area" value="1" />{Object.entries(query.bounds).map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}</>}
    {selectedCity && <Link className="destination-selected-city" href={selectedCity.href}>راهنمای {selectedCity.title}؛ اقامتگاه، تور، سوغات و روایت سفر</Link>}
  </form>;
}
