import type {PublicMapConfig} from '../../modules/destinations/map-config';
import type {DestinationMarker} from '../../modules/destinations/infrastructure/published';
export type MapAdapter={setMarkers(markers:DestinationMarker[]):void;select(id:string|null):void;destroy():void};
type MapFactory=(element:HTMLElement,config:PublicMapConfig,onSelect:(id:string)=>void,onUnavailable:()=>void)=>MapAdapter;
async function loadAdapter():Promise<MapFactory>{
 const L=await import('leaflet');
 return (element,config,onSelect,onUnavailable)=>{
 const map=L.map(element,{minZoom:config.minZoom,maxZoom:config.maxZoom}).setView([29,45],3);const layer=L.layerGroup().addTo(map),markers=new Map<string,ReturnType<typeof L.circleMarker>>();
 L.tileLayer(config.tileUrl,{maxZoom:config.maxZoom,minZoom:config.minZoom,attribution:config.attributionText,referrerPolicy:'strict-origin-when-cross-origin'}).on('tileerror',onUnavailable).addTo(map);
 const resize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(()=>map.invalidateSize());resize?.observe(element);
 return {setMarkers(rows){layer.clearLayers();markers.clear();const longs=rows.map(r=>r.point.longitude),crosses=longs.length>1&&Math.max(...longs)-Math.min(...longs)>180;const points:[number,number][]=[];
 for(const row of rows){const position:[number,number]=[row.point.latitude,crosses&&row.point.longitude<0?row.point.longitude+360:row.point.longitude];const label=document.createElement('span');label.textContent=row.title+(row.approximate?' — موقعیت تقریبی':'');const marker=L.circleMarker(position,{radius:8,color:'#064e46',fillColor:'#2bcec6',fillOpacity:.95}).bindTooltip(label).on('click',()=>onSelect(row.id)).addTo(layer);markers.set(row.id,marker);points.push(position);}
 if(points.length)map.fitBounds(L.latLngBounds(points),{padding:[32,32],maxZoom:12,animate:false});},select(id){for(const[key,marker]of markers)marker.setStyle({color:key===id?'#d04d88':'#064e46',radius:key===id?12:8});const active=markers.get(id??'');if(active)map.panTo(active.getLatLng(),{animate:false});},destroy(){resize?.disconnect();map.off();map.remove();}};
 };}
export async function createMapController(element:HTMLElement,config:PublicMapConfig,onSelect:(id:string)=>void,onUnavailable=()=>{},loader:()=>Promise<MapFactory>=loadAdapter,options:{signal?:AbortSignal;snapshot?:()=>{markers:DestinationMarker[];selectedId:string|null}}={}):Promise<MapAdapter>{
 options.signal?.throwIfAborted();
 const factory=await loader();
 // No asynchronous boundary between this check, DOM ownership and abort cleanup.
 options.signal?.throwIfAborted();
 const adapter=factory(element,config,onSelect,onUnavailable);let destroyed=false;let ids=new Set<string>();
 const controller:MapAdapter={setMarkers(rows){if(destroyed)return;const safe=rows.slice(0,200).filter(r=>Number.isFinite(r.point.latitude)&&Number.isFinite(r.point.longitude)&&Math.abs(r.point.latitude)<=85.05112878&&Math.abs(r.point.longitude)<=180);ids=new Set(safe.map(r=>r.id));adapter.setMarkers(safe);adapter.select(null);},select(id){if(!destroyed)adapter.select(id&&ids.has(id)?id:null);},destroy(){if(!destroyed){destroyed=true;options.signal?.removeEventListener('abort',controller.destroy);adapter.destroy();}}};
 options.signal?.addEventListener('abort',controller.destroy,{once:true});
 try{const snapshot=options.snapshot?.();if(snapshot){controller.setMarkers(snapshot.markers);controller.select(snapshot.selectedId);}return controller;}catch(error){controller.destroy();throw error;}
}
