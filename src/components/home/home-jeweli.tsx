'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

const frames = [
  { hold: 780, alt: 'الی در ابتدای صحنهٔ سفید' },
  { hold: 405, alt: 'قدم اول و فلاش نقره‌ای سمت چپ' },
  { hold: 390, alt: 'قدم دوم و فلاش نقره‌ای سمت راست' },
  { hold: 385, alt: 'نمای تمام‌قد نزدیک‌تر از الی' },
  { hold: 380, alt: 'نمای واسط کت‌واک' },
  { hold: 420, alt: 'نمای نزدیک‌تر گردنبند و انگشتر' },
  { hold: 550, alt: 'الی دست چپش را به سمت موها می‌برد' },
  { hold: 730, alt: 'ژست نهایی با انگشتر کنار موها' },
  { hold: 0, alt: 'تابلوی الی با زیورآلات دست‌ساز جووالی' },
];
const last = frames.length - 1;

export function HomeJeweli() {
  const stage = useRef<HTMLDivElement>(null);
  const images = useRef<(HTMLImageElement | null)[]>([]);
  const [frame, setFrame] = useState(0);
  const [previous, setPrevious] = useState(-1);
  const [visited, setVisited] = useState(false);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const stageElement = stage.current;
    if (!stageElement) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const onMotionChange = () => {
      if (motion.matches) {
        setVisited(true);
        setPrevious(-1);
        setFrame(last);
      }
    };
    onMotionChange();
    motion.addEventListener('change', onMotionChange);

    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setVisited(true);
    }, { threshold: 0.3 });
    observer.observe(stageElement);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', onMotionChange);
    };
  }, []);

  useEffect(() => {
    if (!visible || paused || frame === last) return;
    let cancelled = false;

    const tick = window.setTimeout(async () => {
      for (let next = frame + 1; next <= last; next++) {
        const image = images.current[next];
        if (!image) return;
        try {
          await image.decode();
        } catch {
          continue;
        }
        if (!cancelled) {
          setPrevious(frame);
          setFrame(next);
        }
        return;
      }
      if (!cancelled) setPaused(true);
    }, frames[frame].hold);

    return () => {
      cancelled = true;
      window.clearTimeout(tick);
    };
  }, [frame, paused, visible]);

  function togglePlayback() {
    if (frame === last) {
      setPrevious(-1);
      setFrame(0);
      setPaused(false);
    } else {
      setPaused(!paused);
    }
  }

  return (
    <section className="home-store-section home-store-jeweli home-jeweli" aria-labelledby="home-store-jeweli">
      <h2 id="home-store-jeweli" className="sr-only">جووالی، دست‌سازه‌های الی</h2>
      <div className="home-container">
        <div className="home-jeweli-stage" ref={stage} dir="ltr" data-frame={frame + 1}>
          {frames.map(({ alt }, index) => (index === 0 || visited) && (
            <Image
              key={index}
              ref={element => { images.current[index] = element; }}
              className="home-jeweli-frame"
              data-current={index === frame}
              data-previous={index === previous}
              data-finale={index === last}
              aria-hidden={index !== frame}
              alt={alt}
              src={`/images/home/jeweli-runway/${index + 1}${index >= 3 ? '-white-v1' : ''}.webp`}
              sizes="(max-width: 700px) 100vw, 1200px"
              loading={visited ? 'eager' : 'lazy'}
              fill
              unoptimized
            />
          ))}
          {frame === last && (
            <div className="home-jeweli-finale-copy" dir="rtl">
              <p>دست ساخته های الی</p>
              <strong>جووالی</strong>
              <Link className="home-jeweli-art-link" href="/fa/jeweli">
                مشاهده آثار <span aria-hidden="true">←</span>
              </Link>
            </div>
          )}
        </div>
        <div className="home-jeweli-controls" data-ended={frame === last}>
          <Link className="home-jeweli-shop" href="/fa/jeweli">مشاهدهٔ آثار جووالی <span aria-hidden="true">←</span></Link>
          {visited && (
            <button type="button" onClick={togglePlayback}>
              {frame === last ? 'پخش دوباره' : paused ? 'ادامهٔ نمایش' : 'مکث نمایش'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}