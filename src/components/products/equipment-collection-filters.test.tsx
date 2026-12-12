import {expect,test} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {EquipmentCollectionFilters} from './equipment-collection-filters';
import {hydrationEquipmentCollection,sleepEquipmentCollection} from '../../modules/products/domain/equipment-collections';
import {catalogTaxonomy} from '../../modules/products/domain/taxonomy';

test('sleep subcategory links preserve refinements and only expose registered categories',()=>{
 const html=renderToStaticMarkup(<EquipmentCollectionFilters collection={sleepEquipmentCollection} categories={catalogTaxonomy} selected="sleeping-bags" ratingQuery={{minRating:4,sort:'rating',invalid:false}}/>);
 expect(html).toContain('فیلتر لوازم خواب در طبیعت');
 expect(html).toContain('category=sleeping-mats&amp;minRating=4&amp;sort=rating#store-catalog');
 expect(html).toContain('aria-current="page"');
 expect(html).not.toContain('category=camping-pillows');
});

test('water collection has a valid selected root without exposing missing subcategory routes',()=>{
 const html=renderToStaticMarkup(<EquipmentCollectionFilters collection={hydrationEquipmentCollection} categories={catalogTaxonomy} selected="hydration-essentials" ratingQuery={{sort:'default',invalid:false}}/>);
 expect(html).toContain('category=hydration-essentials#store-catalog');
 expect(html).toContain('aria-current="page"');
 expect(html).not.toContain('category=water-bottles');
 expect(html).not.toContain('category=water-sports');
});
