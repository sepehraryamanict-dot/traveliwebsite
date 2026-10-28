'use client';
import {useEffect,useRef,useState} from 'react';
import type {DestinationMarker} from '../../modules/destinations/infrastructure/published';
import type {PublicMapConfig} from '../../modules/destinations/map-config';
import type {MapAdapter} from './map-controller';
export function DestinationMap({markers,selectedId,onSelect,config}:{markers:DestinationMarker[];selectedId:string|null;onSelect:(id:string)=>void;config:PublicMapConfig}){
 const container=useRef<HTMLDivElement>(null),controller=useRef<MapAdapter|null>(null),selection=useRef(onSelect);const [state,setState]=useState<'loading'|'ready'|'unavailable'>('loading');
 const snapshot=useRef({markers,selectedId});
 useEffect(()=>{snapshot.current={markers,selectedId};controller.current?.setMarkers(markers);controller.current?.select(selectedId);},[markers,selectedId]);
 useEffect(()=>{selection.current=onSelect;},[onSelect]);
 useEffect(()=>{const lifetime=new AbortController();const element=container.current!;import('./map-controller').then(({createMapController})=>createMapController(element,config,id=>selection.current(id),()=>{if(!lifetime.signal.aborted)setState('unavailable');},undefined,{signal:lifetime.signal,snapshot:()=>snapshot.current})).then(map=>{if(lifetime.signal.aborted){map.destroy();return;}controller.current=map;setState('ready');}).catch(()=>{if(!lifetime.signal.aborted)setState('unavailable');});return()=>{lifetime.abort();controller.current?.destroy();controller.current=null;};},[config]);
 return <section aria-label="نقشه تعاملی مقاصد" className="destination-map-wrap"><div ref={container} className="destination-map" aria-label="برای انتخاب با صفحه‌کلید از فهرست مقاصد استفاده کنید"/>{state!=='ready'&&<p role="status" className="destination-map-status">{state==='loading'?'در حال دریافت نقشه…':'نقشه در دسترس نیست؛ جست‌وجو و فهرست مقاصد همچنان قابل استفاده است.'}</p>}<p className="destination-map-credit">{config.attributionText} · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">حقوق نقشه</a></p><p className="text-sm leading-7">نمایش نقشه، درخواست تصویر به ارائه‌دهنده نقشه می‌فرستد؛ مکان شما درخواست نمی‌شود. داده‌های جست‌وجو به ارائه‌دهنده ارسال نمی‌شوند.</p>{markers.some(m=>Math.abs(m.point.latitude)>85.05112878)&&<p>بعضی مقاصد قطبی در تصویر نقشه پشتیبانی نمی‌شوند؛ از فهرست و مسیریابی استفاده کنید.</p>}</section>;
}
