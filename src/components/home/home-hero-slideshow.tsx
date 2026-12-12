'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { useHomeDark } from './home-theme';

const slides = [
  { src: '/images/home/hero-day-01-frozen.webp', alt: 'الی کنار دریاچهٔ فیروزه‌ای و آبشار در روشنایی روز' },
  { src: '/images/home/hero-day-02-golden-hour.webp', alt: 'نور طلایی عصر بر دریاچه و کوه‌های برفی' },
  { src: '/images/home/hero-day-03-sunset.webp', alt: 'غروب خورشید و بازتاب ابرهای صورتی و بنفش روی دریاچه' },
];

const nightSlides = [
  { src: '/images/home/hero-night-01-frozen.webp', alt: 'الی کنار آتش کمپ و طلوع ماه پشت دماوند' },
  { src: '/images/home/hero-night-02-frozen.webp', alt: 'ماه در میانهٔ آسمان پرستاره و بازتاب آن روی دریاچه' },
  { src: '/images/home/hero-night-03-eli-upright-frozen.webp', alt: 'الی ایستاده به نیم‌رخ دست‌هایش را کنار آتش گرم می‌کند؛ ماه بر فراز قلهٔ سمت راست' },
];

export function HomeHeroSlideshow() {
  const dark = useHomeDark();
  const [index, setIndex] = useState(0);
  const [nightIndex, setNightIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReducedMotion(query.matches);
    const syncVisibility = () => setVisible(!document.hidden);
    syncMotion();
    syncVisibility();
    query.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      query.removeEventListener('change', syncMotion);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, []);

  useEffect(() => {
    if (paused || reducedMotion || !visible) return;
    const timer = window.setInterval(() => {
      if (dark) setNightIndex(current => (current + 1) % nightSlides.length);
      else setIndex(current => (current + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [dark, paused, reducedMotion, visible]);

  return <>
    <div className="home-hero-slides" data-mode={dark ? 'night' : 'day'} data-active-slide={dark ? `night-${nightIndex + 1}` : index + 1} data-playing={!paused && !reducedMotion && visible}>
      {slides.map((slide, position) => <Image key={slide.src} className="home-hero-photo home-hero-slide" data-active={!dark && index === position} src={slide.src} alt={slide.alt} aria-hidden={dark || index !== position} fill sizes="100vw" preload={position === 0} loading={position === 0 ? undefined : 'eager'} />)}
      {nightSlides.map((slide, position) => <Image key={slide.src} className="home-hero-photo home-hero-slide" data-active={dark && nightIndex === position} src={slide.src} alt={slide.alt} aria-hidden={!dark || nightIndex !== position} fill sizes="100vw" loading="eager" />)}
    </div>
    {!reducedMotion && <button type="button" className="home-hero-playback" onClick={() => setPaused(current => !current)} aria-label={paused ? 'پخش اسلایدهای هیرو' : 'توقف اسلایدهای هیرو'} aria-pressed={paused}>
      <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span> {paused ? 'پخش' : 'توقف'}
    </button>}
  </>;
}
