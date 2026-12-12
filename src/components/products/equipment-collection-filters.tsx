import Link from 'next/link';
import type {EquipmentCollection} from '../../modules/products/domain/equipment-collections';
import type {CategoryNode} from '../../modules/products/domain/taxonomy';
import type {RatingQuery} from '../../modules/ratings/domain/types';

export function EquipmentCollectionFilters({collection,categories,selected,ratingQuery}:{collection:EquipmentCollection;categories:readonly CategoryNode[];selected:string;ratingQuery:RatingQuery}) {
  const choices=[{slug:collection.slug,title:collection.allTitle},...collection.categories.filter(category=>categories.some(row=>row.slug===category.slug))];
  function href(slug:string){
    const query=new URLSearchParams({category:slug});
    if(ratingQuery.minRating)query.set('minRating',String(ratingQuery.minRating));
    if(ratingQuery.sort!=='default')query.set('sort',ratingQuery.sort);
    return `/fa/travel-shop?${query}#store-catalog`;
  }
  return <nav className="equipment-sleep-filters" aria-label={`فیلتر ${collection.filterTitle}`}>
    <span>{collection.filterTitle}</span>
    {choices.map(choice=><Link key={choice.slug} href={href(choice.slug)} aria-current={selected===choice.slug?'page':undefined}>{choice.title}</Link>)}
  </nav>;
}
