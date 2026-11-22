export const galleryCategories = {
  nature: 'طبیعت و مناظر',
  wildlife: 'حیات وحش',
  adventure: 'ماجراجویی و اکتشاف',
  camping: 'کمپینگ و زندگی در طبیعت',
  mountaineering: 'کوهنوردی و صعود',
  desert: 'کویر و بیابان',
  coast: 'دریا، ساحل و جزایر',
  waterscapes: 'آب و چشم‌اندازهای آبی',
  villages: 'روستاگردی و زندگی بومی',
  cities: 'شهرگردی و معماری شهری',
  heritage: 'تاریخ و میراث فرهنگی',
  museums: 'موزه و هنر',
  culture: 'فرهنگ، آیین و مردم',
  stays: 'هتل و اقامتگاه‌گردی',
  fashion: 'مدلینگ و فشن',
  sports: 'ورزش و فعالیت‌های ماجراجویانه',
  food: 'غذا و خوراک محلی',
  creative: 'عکاسی هنری و خلاقانه',
  lifestyle: 'لایف‌استایل (زندگی شخصی الی)',
} as const;

export type GalleryCategory = keyof typeof galleryCategories;

export function isGalleryCategory(value: unknown): value is GalleryCategory {
  return typeof value === 'string' && Object.hasOwn(galleryCategories, value);
}