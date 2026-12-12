import {ReadingProgress} from './reading-progress';
import {journeyCollections, type JourneyCollectionId} from '../../modules/narrative/domain/editorial';
import React, {type CSSProperties} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type {PublishedNarrative} from '../../modules/narrative/domain/types';
import {narrativePath} from '../../modules/narrative/domain/types';
import type {PublicNarrativeLink} from '../../modules/narrative/infrastructure/published';
import s from './journey-library.module.css';
import {DeskStory,LibraryMoodNote,AuthorShelf,LibraryClosing,type LibraryEditorialImages} from './library-editorial';
import {JourneyShelfExperience} from './journey-shelf-experience';

type Images=Map<string,string|undefined>;
const palette=['#244c50','#6b3f46','#55593a','#5a4861','#39526b'];
function identity(item:PublishedNarrative):CSSProperties {
 const hash=[...item.id].reduce((value,char)=>value+char.charCodeAt(0),0);
 return {'--book-color':palette[hash%palette.length],viewTransitionName:`notebook-${item.slug}`} as CSSProperties;
}
function excerpt(body:string){return [...body.replace(/\s+/g,' ').trim()].slice(0,130).join('');}
function MagazineNav(){return <nav className={s.magazineNav} aria-label="مجله تراولی"><Link href="/fa/journeys" aria-current="page">روایت‌های سفر</Link><Link href="/fa/experiences">تجربه‌های سفر</Link><Link href="/fa/news">اخبار سفر</Link></nav>;}
function LibraryStill(){return <div className={s.still} aria-hidden="true"><div className={s.drawnShelves}>{[0,1,2].map(row=><div key={row}>{[0,1,2,3,4,5,6].map(book=><i key={book} style={{'--i':book+row} as CSSProperties}/>)}</div>)}</div><div className={s.desk}><span className={s.lamp}/><span className={s.openBook}/><span className={s.pen}/></div><span className={s.stillCaption}>جایی برای ماندنِ سفرها</span></div>;}
export function JourneyLibrary({items,allItems=items,collection,images,hero,editorialImages={}}:{items:PublishedNarrative[];allItems?:PublishedNarrative[];collection?:JourneyCollectionId;images:Images;hero?:string;editorialImages?:LibraryEditorialImages}){
 const journeys=items.filter(item=>item.kind==='JOURNEY');const latest=journeys[0];
 const collectionCounts={places:0,slow:0,nature:0};
 for (const item of allItems) {
  if (item.kind !== 'JOURNEY') continue;
  for (const {id} of journeyCollections) {
   if (item.editorial?.collectionIds.includes(id)) collectionCounts[id]++;
  }
 }
 const shelfBooks=journeys.map(item=>({
  slug:item.slug,
  summary:excerpt(item.body),
  title:item.title,
  body:item.body,
  href:narrativePath('JOURNEY',item.slug)!,
  cover:images.get(item.id),
 }));
 return <main className={s.library}><div className={s.magazineBar}><Link href="/fa/journeys">مجله تراولی</Link><MagazineNav/></div>
 <header className={s.hero}>{hero?<Image src={hero} alt="الی در حال نوشتن دفتر سفر، کنار کتابخانه شخصی‌اش" fill sizes="100vw" priority unoptimized className={s.heroPhoto}/>:<LibraryStill/>}<div className={s.heroCopy}><p className={s.heroIntro}>کتابخانه سفرهای تراولی</p><h1>روایت‌های سفر</h1><p className={s.heroPoem}>از هر سفر،<br/>دفتری مانده است.</p><p className={s.heroDescription}>میان این دفترها قدم بزنید؛ هر جلد، دری به یک سفر و هر سفر، مجموعه‌ای از لحظه‌های ماندنی.</p><div className={s.heroActions}><a href="#library" className={s.primary}>ورق‌زدن دفترها</a>{latest&&<Link href={narrativePath('JOURNEY',latest.slug)!}>خواندن تازه‌ترین روایت</Link>}</div></div></header>
 <div className={s.libraryBody}><DeskStory latest={latest} cover={latest?images.get(latest.id):undefined} assets={editorialImages}/>
 <JourneyShelfExperience key={collection ?? 'all'} books={shelfBooks} collection={collection} collectionCounts={collectionCounts}>
 <LibraryMoodNote/><section className={s.readingNote}><span aria-hidden="true">❧</span><div><h2>هر دفتر، چند دریچه</h2><p>روایت را از ابتدا بخوانید؛ تجربه‌های پیوندخورده به آن، شما را به جزئیات سفر نزدیک‌تر می‌کنند.</p></div><Link href="/fa/experiences">دیدن تجربه‌های سفر</Link></section>
 <AuthorShelf assets={editorialImages}/></JourneyShelfExperience><LibraryClosing assets={editorialImages}/></div></main>;
}
type NotebookPhoto = {id: string; src: string; href: string; title: string; alt: string};
export function JourneyNotebook({item,experiences,images,links,photos=[],chapterImages=new Map()}:{item:PublishedNarrative;experiences:PublishedNarrative[];images:Images;links:PublicNarrativeLink[];photos?:NotebookPhoto[];chapterImages?:Map<string,string>}){
 const photoIds = new Set(photos.map(photo => photo.id));
 const attachments = links.filter(link => link.kind !== 'gallery' || !photoIds.has(link.id));
 const paragraphs=item.body.split(/\n\s*\n/).filter(part=>part.trim());
 return <main className={s.reader}><div className={s.readerTop}><Link href={`/fa/journeys#book-${item.slug}`}>بستن دفتر و بازگشت به قفسه</Link><Link href="/fa/journeys#library">مجله تراولی</Link></div><article className={s.notebook} style={identity(item)}><header className={s.notebookCover}><span className={s.ribbon} aria-hidden="true"/><p>دفتر سفر</p><h1>{item.title}</h1><p>انتشار در مجله تراولی <time dateTime={item.publishedAt.toISOString()}>{item.publishedAt.toLocaleDateString('fa-IR')}</time></p>{images.get(item.id)&&<Image src={images.get(item.id)!} alt={item.title} width={1200} height={800} unoptimized className={s.readerPhoto}/>}<a href="#notebook-text" className={s.startReading}>شروع خواندن</a></header><div id="notebook-text"><ReadingProgress narrativeId={item.id} version={item.publishedAt.toISOString()}/><div id="journey-reading-content" className={s.paper}><nav className={s.contents} aria-label="فهرست دفتر"><a href="#narrative-body">متن روایت</a>{item.editorial?.chapters.map(chapter=><a key={chapter.id} href={`#chapter-${chapter.id}`}>{chapter.title}</a>)}{experiences.length>0&&<a href="#journey-experiences">تجربه‌های این سفر</a>}{photos.length>0&&<a href="#journey-photos">عکس‌های روایت</a>}{attachments.length>0&&<a href="#journey-links">ضمیمه‌های دفتر</a>}</nav><div id="narrative-body" className={s.prose}>{paragraphs.map((part,index)=><p key={index}>{part}</p>)}</div>{item.editorial?.chapters.map(chapter=><section key={chapter.id} id={`chapter-${chapter.id}`} className={s.prose}><h2>{chapter.title}</h2>{chapter.body.split(/\n\s*\n/).map((text,index)=><p key={index}>{text}</p>)}{chapter.photos.filter(photo=>chapterImages.has(photo.mediaId)).map((photo,index)=><figure key={`${photo.mediaId}-${index}`}><Image src={chapterImages.get(photo.mediaId)!} alt={photo.alt} width={1200} height={800} unoptimized className={s.readerPhoto}/>{(photo.caption||photo.credit)&&<figcaption>{photo.caption}{photo.credit&&<small> — {photo.credit}</small>}</figcaption>}</figure>)}</section>)}{item.editorial?.author&&<section className={s.prose} aria-label="نویسنده"><h2>{item.editorial.author.name}</h2>{item.editorial.author.bio&&<p>{item.editorial.author.bio}</p>}</section>}{item.editorial?.travel&&<dl className={s.travelFacts}>{Object.entries(item.editorial.travel).filter(([,value])=>value).map(([key,value])=><div key={key}><dt>{{destination:'مقصد',duration:'مدت سفر',season:'فصل سفر',startDate:'آغاز سفر',endDate:'پایان سفر'}[key]}</dt><dd>{key.endsWith('Date')?new Date(value+'T00:00:00Z').toLocaleDateString('fa-IR',{timeZone:'UTC'}):value}</dd></div>)}</dl>}{experiences.length>0&&<section id="journey-experiences" className={s.attachments}><h2>تجربه‌های این سفر</h2><p>از دل این روایت، کمی نزدیک‌تر به لحظه‌ها.</p><div>{experiences.map(experience=><Link key={experience.id} href={narrativePath('EXPERIENCE',experience.slug)!}>{images.get(experience.id)&&<Image src={images.get(experience.id)!} alt="" width={500} height={340} unoptimized/>}<h3>{experience.title}</h3><p>{excerpt(experience.body)}</p><span>خواندن تجربه</span></Link>)}</div></section>}{photos.length>0&&<section id="journey-photos" className={s.attachments}><h2>عکس‌های روایت</h2><div>{photos.map(photo=><Link key={photo.id} href={photo.href}><Image src={photo.src} alt={photo.alt} width={600} height={420} unoptimized/><h3>{photo.title}</h3></Link>)}</div></section>}{attachments.length>0&&<section id="journey-links" className={s.related}><h2>ضمیمه‌های دفتر</h2>{attachments.map(link=><Link key={`${link.kind}:${link.id}`} href={link.href}>{link.title}</Link>)}</section>}<footer className={s.notebookEnd}><span aria-hidden="true">❧</span><p>این دفتر به پایان رسید؛ سفر ادامه دارد.</p><Link href="/fa/journeys#library">انتخاب دفتر بعدی</Link></footer></div></div></article></main>;
}
