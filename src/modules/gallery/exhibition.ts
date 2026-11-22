import type { GalleryCategory } from './categories';

// Editorial artwork only. Protected photographs continue through gallery/service.
export type GalleryExhibition = {
  id: string;
  title: string;
  subtitle: string;
  label: string;
  alt: string;
  image: string;
  category: GalleryCategory;
};

export const galleryExhibitions: readonly GalleryExhibition[] = [
  { id: 'mountains', title: 'The Mountains', subtitle: 'WHERE THE EARTH MEETS THE SKY', label: 'کوهستان', alt: 'چشم‌انداز کوهستان و دره‌های سرسبز', image: '/images/home/store-landscape.webp', category: 'mountaineering' },
  { id: 'coast', title: 'The Coast', subtitle: 'BETWEEN THE LAND AND THE SEA', label: 'ساحل', alt: 'آب‌های فیروزه‌ای و صخره‌های ساحلی', image: '/images/home/gallery/coast.webp', category: 'coast' },
  { id: 'desert', title: 'The Desert', subtitle: 'A LAND OF SILENCE AND LIGHT', label: 'کویر', alt: 'مسافری بر خط‌الرأس تپه‌های شنی طلایی؛ تصویر مفهومی کویر', image: '/images/gallery/exhibition-desert-v1.webp', category: 'desert' },
  { id: 'architecture', title: 'The Architecture', subtitle: 'STORIES WRITTEN IN STONE AND LIGHT', label: 'معماری', alt: 'طاق‌ها و جزئیات معماری ایرانی', image: '/images/home/gallery/heritage.webp', category: 'heritage' },
  { id: 'wildlife', title: 'The Wild', subtitle: 'LIFE BEYOND THE FAMILIAR', label: 'حیات وحش', alt: 'حیات وحش در چشم‌انداز طبیعی', image: '/images/home/gallery/wildlife.webp', category: 'wildlife' },
  { id: 'nature', title: 'The Seasons', subtitle: 'THE QUIET RHYTHM OF NATURE', label: 'فصل‌ها', alt: 'منظره طبیعی و بازتاب دریاچه', image: '/images/home/editorial-lake.webp', category: 'nature' },
];
