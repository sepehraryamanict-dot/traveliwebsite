export type PublicMapConfig={tileUrl:string;attributionText:string;minZoom:number;maxZoom:number};
export function readMapConfig(env:Record<string,string|undefined>=process.env):PublicMapConfig{
 const tileUrl=env.TRAVELI_MAP_TILE_URL??'https://tile.openstreetmap.org/{z}/{x}/{y}.png';const u=new URL(tileUrl);
 const allowed=['tile.openstreetmap.org',...(env.TRAVELI_MAP_ALLOWED_HOSTS??'').split(',').map(s=>s.trim()).filter(Boolean)];
 if(u.protocol!=='https:'||u.username||u.password||u.search||!allowed.includes(u.hostname)||!['{z}','{x}','{y}'].every(p=>tileUrl.includes(p)))throw new Error('INVALID_MAP_PROVIDER');
 const attributionText=env.TRAVELI_MAP_ATTRIBUTION??'© OpenStreetMap contributors';if(!attributionText.trim()||attributionText.length>300||/[<>]/.test(attributionText))throw new Error('INVALID_MAP_ATTRIBUTION');
 return {tileUrl,attributionText,minZoom:2,maxZoom:18};
}
