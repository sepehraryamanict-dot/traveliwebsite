'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CaretLeftIcon } from '@phosphor-icons/react/dist/ssr/CaretLeft';
import { CaretRightIcon } from '@phosphor-icons/react/dist/ssr/CaretRight';
import { MagnifyingGlassIcon } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';
import { galleryCategories, type GalleryCategory } from '../../modules/gallery/categories';
import { galleryCatalogHref, type GalleryFilters } from '../../modules/gallery/discovery';
import styles from './gallery-hero.module.css';

export function GalleryToolbar({ access, category, q }: GalleryFilters) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  function measure() {
    const node = scroller.current;
    if (node) setEdges({ start: Math.abs(node.scrollLeft) < 2, end: Math.abs(node.scrollLeft) + node.clientWidth >= node.scrollWidth - 2 });
  }
  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const selected = node.querySelector<HTMLElement>('[aria-current="page"]');
    if (selected) {
      const frame = node.getBoundingClientRect();
      const item = selected.getBoundingClientRect();
      if (item.left < frame.left) node.scrollLeft += item.left - frame.left - 12;
      else if (item.right > frame.right) node.scrollLeft += item.right - frame.right + 12;
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [category]);
  function scroll(direction: 'start' | 'end') {
    const node = scroller.current;
    node?.scrollBy({ left: (direction === 'end' ? -1 : 1) * node.clientWidth * .7, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  return <div className={styles.toolbar} dir="rtl">
    <nav className={styles.categories} aria-label="موضوع عکس‌ها">
      <button type="button" className={styles.scrollButton} aria-label="دسته‌های قبلی" disabled={edges.start} onClick={() => scroll('start')}><CaretRightIcon size={19} aria-hidden="true" /></button>
      <div ref={scroller} className={styles.categoryScroller} onScroll={measure}>
        <Link href={galleryCatalogHref({ access, q })} aria-current={!category ? 'page' : undefined}>همه دسته‌ها</Link>
        {(Object.entries(galleryCategories) as [GalleryCategory, string][]).map(([value, label]) => <Link key={value} href={galleryCatalogHref({ access, category: value, q })} aria-current={category === value ? 'page' : undefined}>{label}</Link>)}
      </div>
      <button type="button" className={styles.scrollButton} aria-label="دسته‌های بعدی" disabled={edges.end} onClick={() => scroll('end')}><CaretLeftIcon size={19} aria-hidden="true" /></button>
    </nav>
    <form className={styles.search} action="/fa/gallery#gallery-catalog" role="search">
      {access && <input type="hidden" name="access" value={access} />}
      {category && <input type="hidden" name="category" value={category} />}
      <label className={styles.srOnly} htmlFor="gallery-search">جست‌وجوی عکس و مجموعه</label>
      <input key={q ?? ''} id="gallery-search" name="q" type="search" maxLength={120} defaultValue={q} placeholder="جست‌وجوی عکس و مجموعه..." />
      <button type="submit" aria-label="جست‌وجو در گالری"><MagnifyingGlassIcon size={23} aria-hidden="true" /></button>
    </form>
  </div>;
}

