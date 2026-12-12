'use client';

import React, {useEffect, useRef, useState} from 'react';
import Image from 'next/image';
import styles from './library-reading-room.module.css';
import Link from 'next/link';

const readingViews = {
  male: {
    label: 'نمای مردانه',
    src: '/images/journeys/reading-room-male.png',
  },
  female: {
    label: 'نمای زنانه',
    src: '/images/journeys/reading-room-female.png',
  },
} as const;

const eliArrivalDelayMs = 45_000;
const eliDisplayDurationMs = 5_000;
const approvedEliPoses = [
  {
    src: '/images/journeys/reading-room-eli-leaning.webp',
    depth: 'in-front-of-desk',
    alt: 'الی به لبهٔ جلوی میز تحریر تکیه داده است',
  },
  {
    src: '/images/journeys/reading-room-eli-under-lamp.webp',
    depth: 'behind-desk',
    alt: 'الی پشت میز، رو به قفسه‌ها دستش را برای برداشتن کتاب دراز کرده است',
  },
  {
    src: '/images/journeys/reading-room-eli-writing.webp',
    depth: 'in-front-of-desk',
    alt: 'الی پشت میز نشسته و در دفتر سفرش می‌نویسد',
  },
] as const;

export type ReadingRoomStory = {
  title: string;
  summary?: string;
  body: string;
  href?: string;
  cover?: string;
  photos?: readonly {src: string; alt: string; source: string}[];
};

export function LibraryReadingRoom({story, onBack}: {
  story?: ReadingRoomStory;
  onBack?: () => void;
} = {}) {
  const [pagination, setPagination] = useState<{story: ReadingRoomStory; page: number} | null>(null);
  const [view, setView] = useState<keyof typeof readingViews>('male');
  const [poseIndex, setPoseIndex] = useState(0);
  const [eliPhase, setEliPhase] = useState<'waiting' | 'visible' | 'finished'>('waiting');
  const frame = useRef<HTMLDivElement>(null);
  const fullReader = useRef<HTMLDialogElement>(null);
  const fullScreen = useRef<HTMLButtonElement>(null);
  const notebookText = useRef<HTMLDivElement>(null);
  const remaining = useRef(eliArrivalDelayMs);
  const image = readingViews[view];
  const paragraphs = story?.body.split(/\n\s*\n/).filter(paragraph => paragraph.trim()) ?? [];
  const page = pagination?.story === story ? pagination?.page ?? 0 : 0;
  const hasLayers = view === 'male';
  const eliVisible = eliPhase === 'visible';
  const eliBehindDesk = eliVisible && approvedEliPoses[poseIndex].depth === 'behind-desk';

  function turnPage(direction: -1 | 1) {
    if (!story) return;
    const nextPage = Math.max(0, Math.min(paragraphs.length - 1, page + direction));
    setPagination({story, page: nextPage});
    if (notebookText.current) notebookText.current.scrollTop = 0;
  }

  useEffect(() => {
    if (!story) return;
    fullScreen.current?.focus();
    frame.current?.closest('section')?.scrollIntoView({
      block: 'start',
      behavior: 'instant',
    });
    if (notebookText.current) notebookText.current.scrollTop = 0;
  }, [story]);

  useEffect(() => {
    const element = frame.current;
    if (!element || !hasLayers || eliPhase !== 'waiting') return;

    let inView = false;
    let startedAt = 0;
    let timer: number | undefined;

    function pause() {
      if (timer === undefined) return;
      window.clearTimeout(timer);
      timer = undefined;
      remaining.current = Math.max(0, remaining.current - (performance.now() - startedAt));
    }

    function syncTimer() {
      if (!inView || document.visibilityState !== 'visible') {
        pause();
      } else if (timer === undefined) {
        startedAt = performance.now();
        timer = window.setTimeout(() => {
          timer = undefined;
          remaining.current = 0;
          setEliPhase('visible');
        }, remaining.current);
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.5;
      syncTimer();
    }, {threshold: 0.5});
    observer.observe(element);
    document.addEventListener('visibilitychange', syncTimer);

    return () => {
      pause();
      observer.disconnect();
      document.removeEventListener('visibilitychange', syncTimer);
    };
  }, [hasLayers, eliPhase]);

  useEffect(() => {
    if (!eliVisible) return;
    const timer = window.setTimeout(() => {
      const nextPose = poseIndex + 1;
      if (nextPose === approvedEliPoses.length) {
        setEliPhase('finished');
        return;
      }
      remaining.current = eliArrivalDelayMs;
      setPoseIndex(nextPose);
      setEliPhase('waiting');
    }, eliDisplayDurationMs);
    return () => window.clearTimeout(timer);
  }, [eliVisible, poseIndex]);

  return (
    <section id="reading-room" className={styles.room} aria-labelledby="reading-room-title">
      <div className={styles.header}>
        <h2 id="reading-room-title">اتاق مطالعه</h2>
        <div className={styles.views} role="group" aria-label="انتخاب نمای اتاق مطالعه">
          <button type="button" aria-pressed={view === 'male'} onClick={() => setView('male')}>
            نمای مردانه
          </button>
          <button type="button" aria-pressed={view === 'female'} onClick={() => setView('female')}>
            نمای زنانه
          </button>
        </div>
        {story && (
          <div className={styles.views} role="group" aria-label="کنترل‌های مطالعه">
            <button ref={fullScreen} type="button" aria-haspopup="dialog" onClick={() => fullReader.current?.showModal()}>
              تمام‌صفحه
            </button>
            <button type="button" onClick={() => { setPagination(null); onBack?.(); }}>بازگشت به قفسه</button>
          </div>
        )}
      </div>
      <div ref={frame} className={styles.scene} data-view={view}>
        <Image
          className={styles.frame}
          src={image.src}
          alt={`دفتر باز روی پای خواننده، روبه‌روی میز تحریر الی در کتابخانه، ${image.label}`}
          width={1774}
          height={887}
          unoptimized
        />
        {hasLayers && (
          <>
            <Image className={`${styles.layer} ${styles.desk}`}
              src={eliBehindDesk ? '/images/journeys/reading-room-desk-lamp-layer.webp' : '/images/journeys/reading-room-desk-layer.webp'}
              alt="" width={1774} height={887} unoptimized />
            <Image className={`${styles.layer} ${styles.planter}`}
              src="/images/journeys/reading-room-planter-layer.webp" alt="" width={1774} height={887} unoptimized />
            {approvedEliPoses.map((pose, index) => {
              const visible = eliVisible && index === poseIndex;
              return <Image key={pose.src} className={`${styles.layer} ${styles.eli}`}
                src={pose.src} data-depth={pose.depth} data-visible={visible}
                alt={visible ? pose.alt : ''} aria-hidden={!visible}
                width={1774} height={887} unoptimized />;
            })}
          </>
        )}
        {story && (
          <>
            <div className={`${styles.notebookPage} ${styles.notebookTitle}`}>
              <h3>{story.title}</h3>
              {story.summary && <p>{story.summary}</p>}
            </div>
            <div ref={notebookText} className={`${styles.notebookPage} ${styles.notebookBody}`}
              role="region" aria-label="متن روایت روی دفتر" tabIndex={0}>
              <div key={page} className={styles.notebookLeaf}>{paragraphs[page]}</div>
            </div>
          </>
        )}
      </div>
      {story && paragraphs.length > 1 && (
        <nav className={`${styles.views} ${styles.pageControls}`} aria-label="ورق زدن دفتر">
          <button type="button" onClick={() => turnPage(-1)} disabled={page === 0}>صفحهٔ قبل</button>
          <output aria-live="polite">
            صفحهٔ {(page + 1).toLocaleString('fa-IR')} از {paragraphs.length.toLocaleString('fa-IR')}
          </output>
          <button type="button" onClick={() => turnPage(1)} disabled={page === paragraphs.length - 1}>صفحهٔ بعد</button>
        </nav>
      )}
      {story && (
        <dialog ref={fullReader} className={styles.fullReader} aria-labelledby="full-reader-title"
          onClose={() => fullScreen.current?.focus()}>
          <article>
            <form method="dialog">
              <button type="submit">بازگشت به اتاق مطالعه</button>
            </form>
            <h2 id="full-reader-title">{story.title}</h2>
            {story.summary && <p>{story.summary}</p>}
            {story.cover && <Image className={styles.fullCover} src={story.cover} alt={story.title}
              width={1200} height={800} unoptimized />}
            <div className={styles.fullText}>{story.body}</div>
            {story.photos && (
              <div className={styles.readerPhotos} aria-label="عکس‌های روایت">
                {story.photos.map(photo => (
                  <figure key={photo.src}>
                    <Image src={photo.src} alt={photo.alt} width={640} height={420} unoptimized loading="lazy" />
                    <figcaption>{photo.alt} <a href={photo.source}>منبع عکس</a></figcaption>
                  </figure>
                ))}
              </div>
            )}
            {story.href && <Link href={story.href}>صفحهٔ کامل روایت</Link>}
          </article>
        </dialog>
      )}
    </section>
  );
}
