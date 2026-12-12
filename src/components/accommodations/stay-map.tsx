'use client';
import {useState} from 'react';
import {DestinationMap} from '../destinations/destination-map';
import type {DestinationMarker} from '../../modules/destinations/infrastructure/published';
import type {PublicMapConfig} from '../../modules/destinations/map-config';
import Link from 'next/link';
export function StayMap({markers,config}:{markers:DestinationMarker[];config:PublicMapConfig}) {
 const [enabled,setEnabled]=useState(false),[selected,setSelected]=useState<string|null>(null);
 const active=markers.find(marker=>marker.id===selected);
 return <div className="stay-map-panel">{enabled ? <><DestinationMap markers={markers} config={config} selectedId={selected} onSelect={setSelected}/>{active&&<Link className="stay-inline-link" href={active.href}>شناخت {active.title}</Link>}</> : <div className="stay-map-intro"><p>اقامت بعدی‌تان را روی نقشه پیدا کنید.</p><span>با نمایش نقشه، تصاویر از ارائه‌دهنده نقشه دریافت می‌شوند.</span><button type="button" className="button-primary" onClick={()=>setEnabled(true)}>نمایش نقشه تعاملی</button></div>}{markers.length ? <ul className="stay-map-list">{markers.map(marker=><li key={marker.id}><button type="button" aria-pressed={selected===marker.id} onClick={()=>{setEnabled(true);setSelected(marker.id);}}>{marker.title}</button><Link href={marker.href}>جزئیات اقامتگاه</Link></li>)}</ul> : <p className="stay-section-note">هنوز اقامتگاهی با موقعیت منتشرشده ثبت نشده است. می‌توانید نقشه را مرور کنید.</p>}</div>;
}
