export const sleepEquipmentCollection = {
  slug: 'sleep-essentials',
  title: 'خواب راحت در طبیعت',
  filterTitle: 'لوازم خواب در طبیعت',
  allTitle: 'همهٔ لوازم خواب',
  categories: [
    {slug: 'sleeping-bags', title: 'کیسه‌خواب'},
    {slug: 'sleeping-mats', title: 'زیرانداز'},
    {slug: 'camping-pillows', title: 'بالش سفری'},
  ],
} as const;

export const hydrationEquipmentCollection = {
  slug: 'hydration-essentials',
  title: 'آب و نوشیدنی در مسیر',
  filterTitle: 'آب و نوشیدنی در مسیر',
  allTitle: 'همهٔ لوازم آب و نوشیدنی',
  categories: [
    {slug:'water-bottles',title:'قمقمه'},
    {slug:'flasks',title:'فلاسک'},
    {slug:'hydration-reservoirs',title:'کیسهٔ آب'},
  ],
} as const;

export const weatherEquipmentCollection = {
  slug:'weather-essentials',
  title:'آمادهٔ باد و باران',
  filterTitle:'پوشاک و تجهیزات باد و باران',
  allTitle:'همهٔ لوازم باد و باران',
  categories:[
    {slug:'windstoppers',title:'بادگیر'},
    {slug:'camping-clothing',title:'پوشاک سفر'},
    {slug:'gaiters',title:'گتر'},
    {slug:'rain-ponchos',title:'پانچو'},
    {slug:'backpack-rain-covers',title:'کاور کوله'},
  ],
} as const;

export const packingEquipmentCollection = {
  slug:'packing-essentials',
  title:'کوله و نظم‌دهی',
  filterTitle:'کوله و نظم‌دهی',
  allTitle:'همهٔ لوازم کوله و نظم‌دهی',
  categories:[
    {slug:'backpacks',title:'کوله‌ها'},
    {slug:'packing-organizers',title:'کیف‌های نظم‌دهنده'},
    {slug:'compression-sacks',title:'کیسه‌های فشرده‌سازی'},
  ],
} as const;

export const equipmentCollections = [sleepEquipmentCollection,hydrationEquipmentCollection,weatherEquipmentCollection,packingEquipmentCollection] as const;
export type EquipmentCollection = typeof equipmentCollections[number];

export function equipmentCollectionForCategory(slug: string | undefined) {
  return equipmentCollections.find(collection=>collection.slug===slug||collection.categories.some(category=>category.slug===slug));
}

export function isSleepEquipmentCategory(slug: string | undefined) {
  return slug === sleepEquipmentCollection.slug || sleepEquipmentCollection.categories.some(category => category.slug === slug);
}
