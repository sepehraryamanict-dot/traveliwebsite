import Link from 'next/link';
import { galleryCategories } from '../../modules/gallery/categories';
import { galleryAccessLabels, galleryCatalogHref, removeGalleryFilter, type GalleryFilters } from '../../modules/gallery/discovery';
import styles from './gallery-experience.module.css';

export function GalleryActiveFilters({ filters, count }: { filters: GalleryFilters; count: number }) {
  const entries: { key: keyof GalleryFilters; label: string; value: string }[] = [];
  if (filters.access) entries.push({ key: 'access', label: 'مجموعه', value: galleryAccessLabels[filters.access] });
  if (filters.category) entries.push({ key: 'category', label: 'دسته‌بندی', value: galleryCategories[filters.category] });
  if (filters.q) entries.push({ key: 'q', label: 'جست‌وجو', value: filters.q });
  return <div className={styles.filterSummary}>
    <p role="status" aria-live="polite">{count.toLocaleString('fa-IR')} تصویر</p>
    {!!entries.length && <nav aria-label="فیلترهای فعال" className={styles.filterLinks}>
      {entries.map(({ key, label, value }) => <Link key={key} aria-label={`حذف فیلتر ${label}`} href={galleryCatalogHref(removeGalleryFilter(filters, key))}>{value} <span aria-hidden="true">×</span></Link>)}
      <Link href="/fa/gallery#gallery-catalog">پاک‌کردن همه فیلترها</Link>
    </nav>}
  </div>;
}
