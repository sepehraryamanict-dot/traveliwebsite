import {expect,test} from 'vitest';
import {createMapController,type MapAdapter} from './map-controller';
import {destinationDirections} from '../../modules/destinations/directions';
import {readMapConfig} from '../../modules/destinations/map-config';
test('map controller bounds input, retains safe lifecycle and selection without stale markers',async()=>{
 let ids:string[]=[],selection:string|null=null,removed=0;const adapter:MapAdapter={setMarkers(rows){ids=rows.map(r=>r.id);},select(id){selection=id;},destroy(){removed++;}};
 const controller=await createMapController({} as HTMLElement,readMapConfig({}),()=>{},()=>{},async()=>()=>adapter);
 controller.setMarkers([{id:'polar',title:'Polar',href:'/fa/destinations/polar',point:{latitude:89,longitude:0},approximate:false},{id:'city',title:'City',href:'/fa/destinations/city',point:{latitude:12,longitude:76},approximate:false}]);expect(ids).toEqual(['city']);controller.select('city');expect(selection).toBe('city');controller.setMarkers([]);expect(selection).toBeNull();controller.destroy();controller.destroy();expect(removed).toBe(1);
});
test('directions and tile configuration refuse malformed coordinates and unapproved hosts',()=>{
 const url=new URL(destinationDirections({latitude:12,longitude:76}));expect(url.origin).toBe('https://www.google.com');expect(url.searchParams.get('api')).toBe('1');expect(url.searchParams.get('destination')).toBe('12,76');expect(()=>destinationDirections({latitude:91,longitude:0})).toThrow();expect(()=>readMapConfig({TRAVELI_MAP_TILE_URL:'https://evil.test/{z}/{x}/{y}'})).toThrow();
});
test('an obsolete lazy map load cannot mount after its lifetime was aborted',async()=>{
 let mounted=0;let release!:()=>void;
 const lifetime=new AbortController();
 const pending=createMapController({} as HTMLElement,readMapConfig({}),()=>{},()=>{},async()=>{await new Promise<void>(resolve=>{release=resolve;});return ()=>{mounted++;return {setMarkers(){},select(){},destroy(){}};};}, {signal:lifetime.signal});
 lifetime.abort();release();
 // Cancellation must be detected before the asynchronous module creates a map.
 await expect(pending).rejects.toMatchObject({name:'AbortError'});
 expect(mounted).toBe(0);
});
test('a replacement map immediately receives the latest snapshot and releases once on abort',async()=>{
 let release!:()=>void;let ids:string[]=[],selection:string|null=null,removed=0;
 let snapshot={markers:[] as import('../../modules/destinations/infrastructure/published').DestinationMarker[],selectedId:null as string|null};
 const lifetime=new AbortController();
 const pending=createMapController({} as HTMLElement,readMapConfig({}),()=>{},()=>{},async()=>{await new Promise<void>(resolve=>{release=resolve;});return ()=>({setMarkers(rows){ids=rows.map(r=>r.id);},select(id){selection=id;},destroy(){removed++;}});},{signal:lifetime.signal,snapshot:()=>snapshot});
 snapshot={markers:[{id:'city',title:'City',href:'/fa/destinations/city',point:{latitude:12,longitude:76},approximate:false}],selectedId:'city'};
 release();const map=await pending;
 expect(ids).toEqual(['city']);expect(selection).toBe('city');
 lifetime.abort();map.destroy();expect(removed).toBe(1);
});
