'use client';
import React,{useState} from 'react';
import Link from 'next/link';
import s from './library-index.module.css';
export type LibraryEntry={title:string;summary:string;href:string;slug?:string};
function normalize(value:string){return value.normalize('NFKC').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u064b-\u065f\u0670\u200c]/g,'').replace(/\s+/g,' ').trim().toLocaleLowerCase('fa');}
export function filterLibraryEntries(entries:LibraryEntry[],query:string){const term=normalize(query);return entries.filter(entry=>normalize(`${entry.title} ${entry.summary}`).includes(term));}
export function LibraryIndex({entries,onOpen}:{entries:LibraryEntry[];onOpen?:(entry:LibraryEntry)=>void}){
 const [query,setQuery]=useState('');const shown=filterLibraryEntries(entries,query);
 return <section id="story-index" className={s.index} aria-labelledby="story-index-title"><div className={s.heading}><div><h2 id="story-index-title">فهرست روایت‌ها</h2><p>همه دفترها، برای انتخابی ساده‌تر.</p></div><div className={s.search}><label htmlFor="library-query">جست‌وجو در دفترها</label><input id="library-query" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="عنوان یا واژه‌ای از خلاصه روایت" autoComplete="off"/>{query&&<button onClick={()=>setQuery('')} type="button">پاک کردن جست‌وجو</button>}</div></div><p className={s.resultCount} role="status">{shown.length.toLocaleString('fa-IR')} روایت</p>{shown.length?<ul>{shown.map(entry=><li key={entry.href}><Link
   id={entry.slug ? `book-${entry.slug}` : undefined}
   href={entry.href}
   onClick={event => {
    if (!onOpen || !entry.slug || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    onOpen(entry);
   }}><strong>{entry.title}</strong><span>{entry.summary}</span></Link></li>)}</ul>:<p className={s.noResults}>{entries.length?'روایتی با این عبارت پیدا نشد. واژه دیگری را امتحان کنید.':'با انتشار اولین دفتر، جست‌وجوی روایت‌ها در دسترس خواهد بود.'}</p>}</section>;
}
