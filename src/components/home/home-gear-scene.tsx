'use client';

import {useEffect, useRef, useState, type ReactNode} from 'react';

export function HomeGearScene({children, variant = 'gear'}: {children: ReactNode; variant?: 'gear' | 'stay' | 'souvenir'}) {
  const scene = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const element = scene.current;
    if (!element) return;
    const motion = matchMedia('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)');
    const observer = new IntersectionObserver(([entry]) => {
      element.dataset.inView = String(entry.isIntersecting);
      if (entry.isIntersecting) {
        element.dataset.revealed = 'true';
      }
    }, {threshold: .15});
    observer.observe(element);
    let frame = 0;
    const reset = () => {
      cancelAnimationFrame(frame);
      element.style.setProperty('--gear-x', '0px');
      element.style.setProperty('--gear-y', '0px');
    };
    const move = (event: PointerEvent) => {
      if (paused || !motion.matches || event.pointerType !== 'mouse') return;
      const rect = element.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width - .5) * 12;
      const y = ((event.clientY - rect.top) / rect.height - .5) * 8;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        element.style.setProperty('--gear-x', `${x}px`);
        element.style.setProperty('--gear-y', `${y}px`);
      });
    };
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerleave', reset);
    motion.addEventListener('change', reset);
    reset();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerleave', reset);
      motion.removeEventListener('change', reset);
    };
  }, [paused]);
  return <div ref={scene} className={`home-gear-visual${variant === 'stay' ? ' home-stay-scene' : variant === 'souvenir' ? ' home-souvenir-scene' : ''}`} data-paused={paused}>{variant === 'gear' && <><div className="home-gear-pedestal" aria-hidden="true"/><span className="home-gear-orb" aria-hidden="true"/></>}{children}<button type="button" className="home-gear-motion-toggle" aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? 'ادامه حرکت' : 'توقف حرکت'}</button></div>;
}
