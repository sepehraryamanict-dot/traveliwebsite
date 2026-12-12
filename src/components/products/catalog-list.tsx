import Link from 'next/link';
import {CooperationCTA} from '../partners/shared';
import {readPublicTaxonomy} from '../../modules/products/infrastructure/public-taxonomy';
import {readCatalogPage} from '../../modules/products/infrastructure/catalog-page';
import type {CatalogPagination} from '../../modules/products/domain/pagination';
import {CatalogPager} from './catalog-pagination';
import { storefrontPaths, type Storefront, type CatalogQuery } from '../../modules/products/domain/types';
import { catalogStructuredData } from '../../modules/seo/product-data';
import { ProductCard } from './product-card';
import { CatalogHero, CatalogGuide } from './catalog-hero';
import {catalogTaxonomy,resolveCatalogCategory} from '../../modules/products/domain/taxonomy';
import type {RatingQuery} from '../../modules/ratings/domain/types';
import {RatingControls} from '../ratings/rating-controls';
import {categoryDisplayName} from '../../modules/products/domain/category-labels';
import {TravelShopHighlights,TravelShopHighlightLinks} from './travel-shop-highlights';
import {TravelEquipmentHero} from './travel-equipment-hero';
import {TravelEquipmentCollections} from './travel-equipment-collections';
import {TravelEquipmentSleepCard} from './travel-equipment-sleep-card';
import {TravelEquipmentCookingCard} from './travel-equipment-cooking-card';
import {TravelEquipmentHydrationCard} from './travel-equipment-hydration-card';
import {TravelEquipmentWeatherCard} from './travel-equipment-weather-card';
import {TravelEquipmentPackingCard} from './travel-equipment-packing-card';
import {EquipmentCollectionFilters} from './equipment-collection-filters';
import {equipmentCollectionForCategory,equipmentCollections} from '../../modules/products/domain/equipment-collections';
export async function CatalogList({ storefront, query,ratingQuery={sort:'default',invalid:false},pagination={page:1,size:24,invalid:false},filters={},providers }: { storefront: Storefront; query: CatalogQuery;ratingQuery?:RatingQuery;pagination?:CatalogPagination;filters?:Record<string,string|string[]|undefined>;providers?:React.ReactNode }) {
  const [result, storedCategories] = await Promise.all([readCatalogPage(storefront,{query,pagination,ratingQuery}), readPublicTaxonomy(storefront)]);
  const categories=storedCategories.map(category=>({...category,name:categoryDisplayName(category,'fa')}));
  const products=result.items,ratings=result.ratings;
  const selection={invalid:result.invalid,unavailable:result.ratingStatus==='unavailable'};
  const resolved=resolveCatalogCategory(categories,storefront,query);
  const roots=categories.filter(row=>!row.parentId&&catalogTaxonomy.some(config=>config.id===row.id));
  const legacy=categories.filter(row=>!catalogTaxonomy.some(config=>config.id===row.id));
  const jeweli = storefront === 'JEWELI';
  const base = storefrontPaths[storefront];
  const selectedCollection=storefront==='TRAVEL_SHOP'?equipmentCollectionForCategory(query.category):undefined;
  return <main id="main" className="store-catalog">
    {storefront==='TRAVEL_SHOP'?<TravelEquipmentHero categories={roots}/>:<CatalogHero jeweli={jeweli} base={base} categories={roots} />}
    {storefront==='TRAVEL_SHOP'&&<TravelEquipmentCollections/>}
    {storefront==='TRAVEL_SHOP'&&<TravelEquipmentSleepCard/>}
    {storefront==='TRAVEL_SHOP'&&<TravelEquipmentCookingCard/>}
    {storefront==='TRAVEL_SHOP'&&<TravelEquipmentHydrationCard/>}
    {storefront==='TRAVEL_SHOP'&&<TravelEquipmentWeatherCard/>}
    {storefront==='TRAVEL_SHOP'&&<TravelEquipmentPackingCard/>}
    {storefront==='TRAVEL_SHOP'&&<TravelShopHighlightLinks/>}
    <section id="store-catalog" className="store-container store-catalog-section" aria-label="کاتالوگ محصولات">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div><h2 className="text-2xl font-bold">کشف مجموعه</h2><p className="mt-2 text-sm text-muted">{new Intl.NumberFormat('fa-IR').format(result.total)} محصول منتشرشده</p></div>
        <form action={storefront==='TRAVEL_SHOP'?`${base}#store-catalog`:base} method="get" className="flex flex-wrap items-end gap-3">
          <label className="min-w-48 text-sm font-bold">دسته‌بندی محصولات
            <select key={query.category ?? 'all'} name="category" defaultValue={query.category ?? ''} className="field-input mt-2">
              <option value="">همه دسته‌بندی‌ها</option>
              {storefront==='TRAVEL_SHOP'&&equipmentCollections.map(collection=><option key={collection.slug} value={collection.slug}>{collection.title}</option>)}
              {roots.map(root=><optgroup key={root.id} label={root.name}><option value={root.slug}>همهٔ {root.name}</option>{categories.filter(child=>child.parentId===root.id).map(child=><option key={child.id} value={child.slug}>{child.name}</option>)}</optgroup>)}
              {legacy.length>0&&<optgroup label="سایر دسته‌های ثبت‌شده">{legacy.map(row=><option key={row.id} value={row.slug}>{row.name}</option>)}</optgroup>}
            </select>
          </label>
          {!jeweli&&<RatingControls key={`${ratingQuery.minRating??''}:${ratingQuery.sort}`} query={ratingQuery}/>}
          <button className="button-primary">اعمال فیلتر</button>
          {(query.category || query.invalid || ratingQuery.minRating || ratingQuery.sort!=='default' || ratingQuery.invalid) && <Link className="px-3 py-3 text-sm underline" href={storefront==='TRAVEL_SHOP'?`${base}#store-catalog`:base}>پاک کردن فیلتر</Link>}
        </form>
      </div>
      {selectedCollection&&!resolved.invalid&&<EquipmentCollectionFilters collection={selectedCollection} categories={categories} selected={query.category!} ratingQuery={ratingQuery}/>}
    {selection.unavailable&&<p role="status" className="mt-5">امتیازها موقتاً در دسترس نیستند؛ فیلتر و مرتب‌سازی امتیاز اعمال نشده است.</p>}
    {resolved.invalid||selection.invalid ? <div role="status" className="surface-card mt-7 p-8"><h3 className="font-bold">دسته‌بندی نامعتبر است.</h3><p className="mt-3 text-muted">یک دسته‌بندی از فهرست انتخاب کنید.</p></div> : products.length ? <div className="store-product-grid">{products.map(product => <ProductCard key={product.id} product={product} rating={ratings?.status==='ready'?ratings.byProductId[product.id]:null}/>)}</div> : <div role="status" className="surface-card mt-7 p-10 text-center"><div aria-hidden="true" className="mx-auto mb-5 h-3 w-16 rounded-full bg-secondary"/><p className="font-bold">محصولی برای این دسته‌بندی منتشر نشده است.</p><p className="mt-3 leading-7 text-muted">می‌توانید مجموعه کامل را ببینید یا دسته‌بندی دیگری انتخاب کنید.</p><Link href={base} className="button-primary mt-6">مشاهده همه محصولات</Link></div>}{!result.invalid&&<CatalogPager base={base} filters={filters} result={result}/>}</section>
    {storefront==='TRAVEL_SHOP'&&<TravelShopHighlights/>}
    <CatalogGuide jeweli={jeweli} />
    {providers}<CooperationCTA channel={storefront}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: catalogStructuredData(products, process.env.APP_URL ?? 'http://localhost:3000') }} />
  </main>;
}
