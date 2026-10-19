'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {catalogTaxonomy} from '../../modules/products/domain/taxonomy';
import type {Storefront} from '../../modules/products/domain/types';
export function StoreCategoryMenu({storefront,base,categories,onNavigate}:{storefront:Storefront;base:string;categories:readonly(readonly[string,string])[];onNavigate:()=>void}) {
 const [open,setOpen]=useState<string|null>(null); const root=useRef<HTMLDivElement>(null); const buttons=useRef<Record<string,HTMLButtonElement|null>>({});
 useEffect(()=>{const close=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(null);};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close);},[]);
 const close=()=>{setOpen(null);onNavigate();};
 return <div ref={root} className="store-category-groups" onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget as Node))setOpen(null);}} onKeyDown={e=>{if(e.key==='Escape'&&open){e.stopPropagation();buttons.current[open]?.focus();setOpen(null);}}}>
 {categories.map(([label,slug])=>{const parent=catalogTaxonomy.find(row=>row.storefront===storefront&&row.slug===slug);const children=parent?catalogTaxonomy.filter(row=>row.parentId===parent.id&&row.storefront===storefront):[];return <div key={slug} className="store-category-group"><div className="store-category-trigger"><Link href={`${base}?category=${slug}`} onClick={close}>{label}</Link>{children.length>0&&<button ref={node=>{buttons.current[slug]=node;}} type="button" aria-label={`زیرگروه‌های ${label}`} aria-expanded={open===slug} aria-controls={`category-${slug}`} onClick={()=>setOpen(open===slug?null:slug)}>⌄</button>}</div>{children.length>0&&<div id={`category-${slug}`} hidden={open!==slug} className="store-category-panel">{children.map(child=><Link key={child.id} href={`${base}?category=${child.slug}`} onClick={close}>{child.name}</Link>)}</div>}</div>;})}
 {storefront==='JEWELI'&&<Link href="/fa/jeweli/collections" onClick={close} lang="en">Collections</Link>}
 </div>;
}
