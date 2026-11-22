'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState, type KeyboardEvent } from 'react';
import { CaretLeftIcon } from '@phosphor-icons/react/dist/ssr/CaretLeft';
import { CaretRightIcon } from '@phosphor-icons/react/dist/ssr/CaretRight';
import { galleryExhibitions } from '../../modules/gallery/exhibition';
import { galleryCatalogHref } from '../../modules/gallery/discovery';
import styles from './gallery-hero.module.css';

export function GalleryHero() {
  const [active, setActive] = useState(2);
  const controls = useRef<(HTMLButtonElement | null)[]>([]);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const slide = galleryExhibitions[active];
  function select(index: number, focus = false) {
    const next = (index + galleryExhibitions.length) % galleryExhibitions.length;
    setActive(next);
    const node = controls.current[next];
    const strip = node?.parentElement;
    if (node && strip && strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: node.offsetLeft - strip.offsetLeft - (strip.clientWidth - node.offsetWidth) / 2, behavior: 'instant' });
    if (focus) controls.current[next]?.focus({ preventScroll: true });
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const next = event.key === 'ArrowRight' ? active + 1 : event.key === 'ArrowLeft' ? active - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? galleryExhibitions.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    select(next, true);
  }
  return <section className={styles.exhibition} dir="ltr" aria-label="نمایشگاه عکس تراولی" aria-roledescription="اسلایدر">
    <div className={styles.frame}>
      <div id="gallery-exhibition" className={styles.stage}
        onTouchStart={event => { const point = event.touches[0]; touch.current = { x: point.clientX, y: point.clientY }; }}
        onTouchEnd={event => { const point = event.changedTouches[0]; const start = touch.current; touch.current = null; if (!start) return; const dx = point.clientX - start.x; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(point.clientY - start.y)) select(active + (dx < 0 ? 1 : -1)); }}>
        <Image key={slide.id} className={styles.image} src={slide.image} alt={slide.alt} fill sizes="100vw" preload={active === 2} />
        <div className={styles.shade} aria-hidden="true" />
        <div className={styles.copy} aria-live="polite" aria-atomic="true">
          <h1 id="gallery-title" lang="en">{slide.title}</h1>
          <p lang="en">{slide.subtitle}</p>
          <Link className={styles.explore} href={galleryCatalogHref({ category: slide.category })} aria-label={`مشاهده عکس‌های ${slide.label}`}><span aria-hidden="true" /></Link>
        </div>
      </div>
      <div className={styles.controls} onKeyDown={onKeyDown}>
        <button className={styles.arrow} type="button" onClick={() => select(active - 1)} aria-label="تصویر قبلی"><CaretLeftIcon size={25} aria-hidden="true" /></button>
        <div className={styles.thumbnails} role="group" aria-label="انتخاب تصویر نمایشگاه">
          {galleryExhibitions.map((item, index) => <button key={item.id} ref={node => { controls.current[index] = node; }} type="button" aria-label={item.label} aria-pressed={active === index} className={`${styles.thumbnail} ${active === index ? styles.selected : ''}`} onClick={() => select(index)}>
            <Image src={item.image} alt="" fill sizes="(max-width: 600px) 100px, 14vw" />
          </button>)}
        </div>
        <button className={styles.arrow} type="button" onClick={() => select(active + 1)} aria-label="تصویر بعدی"><CaretRightIcon size={25} aria-hidden="true" /></button>
      </div>
    </div>
  </section>;
}
