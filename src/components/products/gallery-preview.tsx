'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import styles from './gallery-experience.module.css';

/** Receives only the server-authorized preview URL, never an original or storage key. */
export function GalleryPreview({ src, title, detailHref, detail = false }: { src: string; title: string; detailHref: string; detail?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const heading = useId();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [open]);
  function show() { dialog.current?.showModal(); setOpen(true); }
  function close() { dialog.current?.close(); }
  return <div className={detail ? styles.detailPreview : styles.preview}>
    {failed ? <div className={styles.imageError} role="status"><p>پیش‌نمایش تصویر بارگذاری نشد.</p><button ref={trigger} type="button" onClick={() => { setFailed(false); setAttempt(value => value + 1); }}>تلاش دوباره</button></div> : <button ref={trigger} type="button" className={styles.previewTrigger} aria-label={`بزرگ‌نمایی ${title}`} aria-haspopup="dialog" onClick={show}>
      <Image key={attempt} src={src} alt={title} fill unoptimized sizes="(max-width: 700px) 100vw, 33vw" onError={() => setFailed(true)} />
      <span className={styles.previewLabel}>مشاهده تصویر</span>
    </button>}
    <dialog ref={dialog} className={styles.lightbox} aria-labelledby={heading} onClick={event => { if (event.target === event.currentTarget) close(); }} onClose={() => { setOpen(false); trigger.current?.focus(); }} onKeyDown={event => {
      if (event.key !== 'Tab') return;
      const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex="0"]'));
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }}>
      {open && <div className={styles.viewer}>
        <div className={styles.viewerBar}><h2 id={heading}>{title}</h2><button type="button" autoFocus onClick={close}>بستن تصویر</button></div>
        <div className={styles.viewerImage}>{failed ? <p role="status">دریافت تصویر ممکن نشد.</p> : <Image src={src} alt={title} fill unoptimized sizes="100vw" onError={() => setFailed(true)} />}</div>
        <p>پیش‌نمایش مجاز؛ دریافت فایل اصلی به مجوز خرید مستقل نیاز دارد.</p>
        {!detail && <Link href={detailHref}>مشاهده جزئیات عکس</Link>}
      </div>}
    </dialog>
  </div>;
}


