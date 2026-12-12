'use client';

import React, {useEffect, useRef, useState} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type {JourneyCollectionId} from '../../modules/narrative/domain/editorial';
import {LibraryIndex, type LibraryEntry} from './library-index';
import {LibraryReadingRoom, type ReadingRoomStory} from './library-reading-room';
import {ShelfBook} from './shelf-book';
import {sampleShelves} from './shelf-samples';
import styles from './story-shelf.module.css';
import libraryStyles from './journey-library.module.css';

type PublishedBook = ReadingRoomStory & LibraryEntry;
const artworkPath = '/images/journeys/story-shelves';
const shelfLabels = {
 nature: 'طبیعت و مسیر',
 places: 'آدم‌ها و شهرها',
 slow: 'راه‌های آرام',
};

export function JourneyShelfExperience({books, collection, collectionCounts, children}: {
 books: PublishedBook[];
 collection?: JourneyCollectionId;
 collectionCounts: Record<JourneyCollectionId, number>;
 children: React.ReactNode;
}) {
 const [story, setStory] = useState<ReadingRoomStory | null>(null);
 const returningTo = useRef<string | null>(null);
 const shelves = sampleShelves.filter(shelf => !collection || shelf.collection === collection);

 useEffect(() => {
  if (story || !returningTo.current) return;
  document.getElementById(returningTo.current)?.focus();
  returningTo.current = null;
 }, [story]);

 function openBook(book: ReadingRoomStory, id: string) {
  returningTo.current = id;
  setStory(book);
 }

 return (
  <>
   <section id="library" aria-labelledby="library-shelves-title">
    <div className={libraryStyles.libraryTitle}>
     <div>
      <h2 id="library-shelves-title">{collection ? shelfLabels[collection] : 'دفترهای یک سرزمین'}</h2>
     </div>
     <nav className={styles.shelfActions} aria-label="دسترسی به روایت‌ها">
      <Link href={collection ? '/fa/journeys#library' : '#story-index'}>همه روایت‌ها</Link>
      {collection && <a href="#story-index">فهرست روایت‌های این بخش</a>}
     </nav>
    </div>
    <div className={styles.sampleShelves}>
     {shelves.map(shelf => (
      <section key={shelf.collection} aria-label={shelfLabels[shelf.collection]}>
       <div className={styles.shelfHeadingRow}>
        {!collection && <h3 className={styles.shelfHeading}>{shelfLabels[shelf.collection]}</h3>}
        {collectionCounts[shelf.collection] > 0 && (
         <Link href={`/fa/journeys?collection=${shelf.collection}#library`} aria-current={collection ? 'page' : undefined}>
          دیدن {collectionCounts[shelf.collection].toLocaleString('fa-IR')} روایت
         </Link>
        )}
       </div>
       <div className={styles.sampleShelf} style={{aspectRatio: `1774 / ${shelf.height}`}}>
        <Image src={`${artworkPath}/${shelf.collection}.webp`} alt="" fill unoptimized loading="eager" sizes="100vw" />
        {shelf.books.map(book => (
         <ShelfBook
          key={book.id}
          slug={`sample-${book.id}`}
          title={book.title}
          appearance={book.area}
          artwork={{cover: `${artworkPath}/${book.id}-book.webp`, patch: `${artworkPath}/${book.id}-patch.webp`}}
          onOpen={() => openBook(book, `book-sample-${book.id}`)}
         />
        ))}
       </div>
      </section>
     ))}
    </div>
   </section>
   <LibraryReadingRoom story={story ?? undefined} onBack={() => setStory(null)} />
   {children}
   <LibraryIndex entries={books} onOpen={entry => {
    const book = books.find(candidate => candidate.href === entry.href);
    if (book && book.slug) openBook(book, `book-${book.slug}`);
   }} />
  </>
 );
}
