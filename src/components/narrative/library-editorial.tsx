import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type {PublishedNarrative} from '../../modules/narrative/domain/types';
import {narrativePath} from '../../modules/narrative/domain/types';
import s from './library-editorial.module.css';

export const libraryPhotoSlots=['library-desk','library-places','library-slow','library-nature','library-portrait','library-closing'] as const;
export type LibraryPhotoSlot=typeof libraryPhotoSlots[number];
export type LibraryEditorialImages=Partial<Record<LibraryPhotoSlot,string>>;
export function PhotoFrame({slot,src,alt,portrait=false}:{slot:LibraryPhotoSlot;src?:string;alt:string;portrait?:boolean}){
 return <figure className={`${s.photoFrame}${portrait?' '+s.portrait:''}`} data-photo-slot={slot}>{src?<Image src={src} alt={alt} width={portrait?1000:1600} height={portrait?1250:1100} unoptimized sizes="(max-width:800px) 100vw, 50vw"/>:<div className={s.photoWaiting} role="img" aria-label={`قاب تصویر: ${alt}؛ تصویر هنوز اضافه نشده`}><span className={s.photoCorners} aria-hidden="true"/><span>قاب تصویر</span><strong>{alt}</strong><small>در انتظار تصویر</small></div>}</figure>;
}
export function DeskStory({latest,cover,assets}:{latest?:PublishedNarrative;cover?:string;assets:LibraryEditorialImages}){
 return <section className={s.deskStory} aria-labelledby="desk-story-title"><div className={s.deskVisual}><PhotoFrame slot="library-desk" src={cover??assets['library-desk']} alt={latest?`تصویر روایت ${latest.title}`:'دفتر باز روی میز سفر'}/><span className={s.bookmark} aria-hidden="true"/></div><div className={s.deskCopy}><p className={s.caption}>پیش از رسیدن به قفسه‌ها</p><h2 id="desk-story-title">دفتر روی میز</h2>{latest?<><h3>{latest.title}</h3><p>{[...latest.body.replace(/\s+/g,' ').trim()].slice(0,200).join('')}</p><Link href={narrativePath('JOURNEY',latest.slug)!} className={s.textLink}>این دفتر را باز کنید</Link></>:<><p>اینجا تازه‌ترین روایت باز می‌شود؛ با عکس‌ها و لحظه‌هایی که سفر را به یک دفتر تبدیل کرده‌اند.</p><p className={s.pending}>اولین دفتر پس از انتشار روایت در این قاب قرار می‌گیرد.</p><a href="#library" className={s.textLink}>رفتن به کتابخانه</a></>}</div></section>;
}
export function LibraryMoodNote(){
 return <div className={s.moodNote}><h2>در امتداد یک حال‌وهوا</h2><p>گاهی مقصد دلیل انتخاب یک دفتر است؛ گاهی حال‌وهوای آن. این قفسه‌ها پس از انتخاب روایت‌های مرتبط، به مجموعه‌های قابل‌مطالعه تبدیل می‌شوند.</p></div>;
}
export function AuthorShelf({assets}:{assets:LibraryEditorialImages}){
 return <section className={s.author} aria-labelledby="author-title"><PhotoFrame slot="library-portrait" src={assets['library-portrait']} alt="الی در کنار کتابخانه سفر" portrait/><div><p className={s.caption}>پشت این دفترها</p><h2 id="author-title">از نگاه الی</h2><p>آدم‌ها، جزئیات مسیر و لحظه‌هایی که ارزش مکث دارند؛ برای شناخت نگاه الی به سفر، از صفحه آشنایی با او شروع کنید.</p><Link href="/fa/about-eli" className={s.textLink}>آشنایی با الی</Link><div className={s.authorShelfBooks} aria-hidden="true"><i/><i/><i/><i/><i/></div></div></section>;
}
export function LibraryClosing({assets}:{assets:LibraryEditorialImages}){
 return <section className={s.closing}><PhotoFrame slot="library-closing" src={assets['library-closing']} alt="دفتر بسته و عکس‌های سفر در نور عصر"/><div><p className={s.caption}>هنوز می‌شود در سفر ماند.</p><h2>از دفترها تا قاب‌ها</h2><p>بعضی لحظه‌ها نوشته می‌شوند، بعضی در یک تصویر می‌مانند.</p><Link href="/fa/gallery" className={s.textLink}>تماشای گالری سفر</Link><Link href="/fa/news" className={s.secondaryLink}>تازه‌های دنیای سفر</Link></div></section>;
}
