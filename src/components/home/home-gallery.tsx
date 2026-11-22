'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type TouchEvent } from 'react';
import { galleryCategories, type GalleryCategory } from '../../modules/gallery/categories';
import { galleryCatalogHref } from '../../modules/gallery/discovery';

const covers = {
  creative: 'hero-gallery',
  desert: 'editorial-desert',
  culture: 'hero-souvenirs',
  nature: 'store-landscape',
  wildlife: 'gallery/wildlife',
  adventure: 'gallery/adventure',
  camping: 'gallery/camping',
  coast: 'gallery/coast',
  villages: 'gallery/villages',
  cities: 'gallery/cities',
  heritage: 'gallery/heritage',
  museums: 'gallery/museums',
  fashion: 'gallery/fashion',
  sports: 'gallery/sports',
  food: 'gallery/food',
  lifestyle: 'gallery/lifestyle',
  mountaineering: 'hero',
  stays: 'hero-stays',
  waterscapes: 'editorial-lake',
} satisfies Record<GalleryCategory, string>;

const albums = Object.keys(covers) as GalleryCategory[];
const last = albums.length - 1;
const positions = [50, 39, 27, 12, -3];
const angles = [0, 14, 27, 37, 48];
const heights = [16, 18, 23, 29, 32];
const widths = [9, 10, 13, 15, 16];

function relativePosition(index: number, center: number) {
  const half = Math.floor(albums.length / 2);
  return (index - center + albums.length + half) % albums.length - half;
}

export function HomeGallery() {
  const [active, setActive] = useState(0);
  const activeIndex = useRef(0);
  const viewport = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  function select(index: number) {
    const next = (index + albums.length) % albums.length;
    activeIndex.current = next;
    setActive(next);
  }

  useEffect(() => {
    const surface = viewport.current;
    if (!surface) return;

    let accumulated = 0;
    let lastEvent = 0;
    let lastStep = -Infinity;

    function onWheel(event: WheelEvent) {
      if (event.ctrlKey || event.metaKey) return;

      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      const delta = horizontal ? -event.deltaX : event.deltaY;
      if (!delta) return;

      const direction = Math.sign(delta);
      const index = activeIndex.current;
      // At each end, vertical scrolling returns to the surrounding page.
      if (!horizontal && ((direction < 0 && index === 0) || (direction > 0 && index === last))) {
        accumulated = 0;
        return;
      }

      event.preventDefault();
      if (event.timeStamp - lastEvent > 160 || Math.sign(accumulated) !== direction) accumulated = 0;
      lastEvent = event.timeStamp;
      accumulated += delta * (event.deltaMode === 0 ? 1 : 40);
      if (Math.abs(accumulated) < 40 || event.timeStamp - lastStep < 260) return;

      accumulated = 0;
      lastStep = event.timeStamp;
      select(index + direction);
    }

    surface.addEventListener('wheel', onWheel, { passive: false });
    return () => surface.removeEventListener('wheel', onWheel);
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    let next: number;
    switch (event.key) {
      case 'ArrowLeft': next = activeIndex.current + 1; break;
      case 'ArrowRight': next = activeIndex.current - 1; break;
      case 'Home': next = 0; break;
      case 'End': next = last; break;
      default: return;
    }
    event.preventDefault();
    event.currentTarget.focus();
    select(next);
  }

  function onTouchStart(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    touchStart.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
  }

  function onTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;

    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= 35 && Math.abs(dx) > Math.abs(dy)) {
      select(activeIndex.current + Math.sign(dx));
    }
  }

  return (
    <section className="home-store-section home-gallery" aria-labelledby="home-store-gallery">
      <header className="home-gallery-heading">
        <h2 id="home-store-gallery">گالری الی</h2>
        <Link className="home-gallery-all" href={galleryCatalogHref()}>مشاهده همه دسته‌ها</Link>
      </header>
      <div
        className="home-gallery-viewport"
        ref={viewport}
        tabIndex={0}
        role="group"
        aria-label="قاب‌های گالری الی"
        aria-describedby="home-gallery-instructions"
        onKeyDown={onKeyDown}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={() => { touchStart.current = null; }}
      >
        <span id="home-gallery-instructions" className="sr-only">برای مرور دسته‌ها از کلیدهای چپ و راست استفاده کنید.</span>
        <ul id="home-gallery-albums" className="home-gallery-arc">
          {albums.map((category, index) => {
            const offset = relativePosition(index, active);
            const distance = Math.abs(offset);
            const slot = Math.min(distance, 4);
            const side = Math.sign(offset);
            const position = positions[slot];
            const visible = distance <= 3;
            const style = {
              '--gallery-position': `${side < 0 ? 100 - position : position}%`,
              '--gallery-angle': `${side * angles[slot]}deg`,
              '--gallery-height': `${heights[slot]}vw`,
              '--gallery-width': `${widths[slot]}%`,
              '--gallery-mobile-position': `${50 - side * 39}%`,
            } as CSSProperties;

            return (
              <li key={category} style={style} data-slot={distance} inert={!visible}>
                <Link className="home-gallery-frame" href={galleryCatalogHref({ category })} prefetch={false}>
                  <Image src={`/images/home/${covers[category]}.webp`} alt="" fill sizes="(max-width: 760px) 52vw, 18vw" />
                  <span>{galleryCategories[category]}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="home-gallery-controls">
        <button type="button" aria-label="دستهٔ قبلی" aria-controls="home-gallery-albums" onClick={() => select(activeIndex.current - 1)}>
          <span aria-hidden="true">→</span>
        </button>
        <button type="button" aria-label="دستهٔ بعدی" aria-controls="home-gallery-albums" onClick={() => select(activeIndex.current + 1)}>
          <span aria-hidden="true">←</span>
        </button>
      </div>
    </section>
  );
}