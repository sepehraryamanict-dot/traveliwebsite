'use client';

import React, {useEffect, useRef, useState, type CSSProperties, type MouseEvent} from 'react';
import Image from 'next/image';
import styles from './story-shelf.module.css';

const pullDuration = 220;

export function ShelfBook({slug, title, href, appearance, onOpen, artwork}: {
 slug: string;
 title: string;
 href?: string;
 appearance: CSSProperties;
 onOpen?: () => void;
 artwork?: {cover: string; patch: string};
}) {
 const timer = useRef<number | null>(null);
 const [pressed, setPressed] = useState(false);

 useEffect(() => () => {
  if (timer.current !== null) window.clearTimeout(timer.current);
 }, []);

 function handleClick(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0) return;
  if (href && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
  if (href && !onOpen && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  event.preventDefault();
  if (timer.current !== null) return;

  function open() {
   timer.current = null;
   setPressed(false);
   if (onOpen) onOpen();
   else if (href) window.location.assign(href);
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
   open();
  } else {
   setPressed(true);
   timer.current = window.setTimeout(open, pullDuration);
  }
 }

 const props = {
  id: `book-${slug}`,
  'aria-label': title,
  title,
  className: artwork ? styles.sampleBook : styles.book,
  style: appearance,
  'data-pressed': pressed || undefined,
  onClick: handleClick,
 };
 const contents = artwork ? (
  <>
   <Image className={styles.samplePatch} src={artwork.patch} alt="" fill unoptimized />
   <Image className={styles.sampleCover} src={artwork.cover} alt="" fill unoptimized />
  </>
 ) : (
  <span className={styles.spine}>
   <span className={styles.title} dir="rtl">{title}</span>
  </span>
 );

 return href ? <a {...props} href={href}>{contents}</a> : <button {...props} type="button">{contents}</button>;
}
