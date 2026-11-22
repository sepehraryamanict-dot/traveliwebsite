'use client';

import {useEffect, useRef, useState} from 'react';
import Image from 'next/image';

const frames = [
  '/images/home/tours-slide-01-frozen.png',
  '/images/home/tours-slide-02-frozen.png',
  '/images/home/tours-slide-03-frozen.png',
  '/images/home/tours-slide-04-frozen.png',
] as const;
const durations = [2600, 1800, 850, 1800];

export function HomeToursScene() {
  const root = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [frame, setFrame] = useState(0);
  const [inView, setInView] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const frameIndex = useRef(0);

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(media.matches);
    const visibility = () => setVisible(!document.hidden);
    sync(); visibility();
    media.addEventListener('change', sync);
    document.addEventListener('visibilitychange', visibility);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {threshold: .12});
    if (root.current) observer.observe(root.current);
    return () => {observer.disconnect(); media.removeEventListener('change', sync); document.removeEventListener('visibilitychange', visibility);};
  }, []);

  useEffect(() => {
    if (!inView || reduced || ready) return;
    let cancelled = false;
    Promise.all(frames.slice(1).map(src => new Promise<void>((resolve, reject) => {
      const image = new window.Image();
      image.onload = () => { image.decode().then(resolve, reject); };
      image.onerror = () => reject(new Error('Tour artwork unavailable'));
      image.src = src;
    }))).then(() => {if (!cancelled) setReady(true);}).catch(() => {/* Keep the static artwork if a motion asset cannot load. */});
    return () => {cancelled = true;};
  }, [inView, reduced, ready]);

  const running = ready && inView && visible && !reduced && !paused;
  useEffect(() => {
    if (!running) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      timer = setTimeout(() => {
        frameIndex.current = (frameIndex.current + 1) % frames.length;
        setFrame(frameIndex.current); tick();
      }, durations[frameIndex.current]);
    };
    tick();
    return () => clearTimeout(timer);
  }, [running]);

  return <div ref={root} className="home-tours-art" data-frame={reduced ? 0 : frame} data-running={running} data-paused={paused}>
    <Image className="home-tours-still" src={frames[0]} alt="الی در پیشاپیش گروه طبیعت‌گردی روی مسیر چمنی، با سیلوئت جاذبه‌های ایران و جهان" width={1672} height={790} unoptimized/>
    {ready && frames.slice(1).map((src, index) => <Image key={src} className={`home-tours-pose${!reduced && frame === index + 1 ? ' is-active' : ''}`} src={src} alt="" aria-hidden="true" width={1672} height={790} unoptimized/>)}
    {!reduced && <button type="button" className="home-tours-motion-toggle" aria-label={paused ? 'ادامه حرکت تور و رویداد' : 'توقف حرکت تور و رویداد'} aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? 'ادامه حرکت' : 'توقف حرکت'}</button>}
  </div>;
}
