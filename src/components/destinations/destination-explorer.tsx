'use client';
import {useState,useEffect} from 'react';
import Link from 'next/link';
import {DestinationMap} from './destination-map';
import {DestinationCard} from './destination-card';
import type {DestinationDiscovery} from '../../modules/destinations/infrastructure/published';
import type {DestinationQuery} from '../../modules/destinations/domain/discovery';
import type {PublicMapConfig} from '../../modules/destinations/map-config';
export function DestinationExplorer({discovery,query,mapConfig}:{discovery:DestinationDiscovery;query:DestinationQuery;mapConfig:PublicMapConfig}){
 const[selected,setSelected]=useState<string|null>(null);
 const select=(id:string)=>setSelected(id);
 const selectedMarker=discovery.markers.find(m=>m.id===selected);
 useEffect(()=>{if(selected)document.getElementById('destination-'+selected)?.focus({preventScroll:false});},[selected]);
 const href=(changes:Record<string,string>)=>{const p=new URLSearchParams();for(const k of ['q','country','region','city','category','season','view']as const)if(query[k])p.set(k,String(query[k]));if(query.bounds){p.set('area','1');for(const[k,v]of Object.entries(query.bounds))p.set(k,String(v));}for(const[k,v]of Object.entries(changes))p.set(k,v);return '/fa/destinations?'+p;};
 return <>{selectedMarker&&!discovery.items.some(d=>d.id===selected)&&<aside tabIndex={-1} id={'destination-'+selectedMarker.id} className="destination-empty"><p>مقصد انتخاب‌شده روی نقشه در صفحه دیگری از فهرست قرار دارد.</p><Link className="underline" href={selectedMarker.href}>{selectedMarker.title} — مشاهده مقصد و محتوای مرتبط</Link></aside>}<div className="destination-toolbar"><p>{discovery.total} مقصد مستند</p><Link href={href({view:query.view==='map'?'list':'map'})}>{query.view==='map'?'نمایش فهرست':'کشف روی نقشه'}</Link></div>{query.view==='map'&&<><DestinationMap markers={discovery.markers} selectedId={selected} onSelect={select} config={mapConfig}/>{discovery.truncated&&<p role="status">نقشه حداکثر ۲۰۰ مقصد را نمایش می‌دهد؛ جست‌وجو را محدود کنید.</p>}</>}<div className="destination-grid" id="destination-results">{discovery.items.map(item=><DestinationCard key={item.id} item={item} selected={selected===item.id} onSelect={()=>setSelected(item.id)}/>)}</div>{!discovery.items.length&&<p className="destination-empty">برای این انتخاب هنوز مقصد منتشرشده‌ای ثبت نشده است.</p>}<nav aria-label="صفحه‌بندی مقاصد" className="destination-toolbar">{query.page>1&&<Link href={href({page:String(query.page-1)})}>صفحه قبل</Link>}{query.page*12<discovery.total&&<Link href={href({page:String(query.page+1)})}>صفحه بعد</Link>}</nav>{discovery.sections.map(section=><section key={section.key} className="destination-section"><div className="destination-toolbar"><h2>{section.title}</h2><Link href={section.href}>همه مقاصد این بخش</Link></div>{section.items.length?<div className="destination-grid">{section.items.map(item=><DestinationCard key={item.id} item={item}/>)}</div>:<p>محتوای مستند این بخش هنوز منتشر نشده است.</p>}</section>)}</>;
}
