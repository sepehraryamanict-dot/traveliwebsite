import sharp from 'sharp';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

// Vector clipping for the existing artwork; the approved color images stay intact.
const directory=new URL('../public/images/travel-shop/',import.meta.url);
const settings={sleep:{bottom:491,textBottom:400},cooking:{bottom:580,textRight:820,textBottom:400},hydration:{bottom:597,textRight:820,textBottom:400,version:'v2'},weather:{bottom:669,textRight:820,textBottom:400,version:'v2'},packing:{bottom:651,textRight:820,textBottom:400}};
for(const [name,{bottom,textRight=900,textBottom=435,version='v1'}] of Object.entries(settings)){
 const {data,info:{width:w,height:h}}=await sharp(fileURLToPath(new URL(`eli-${name}-card-approved-${version}.webp`,directory))).removeAlpha().raw().toBuffer({resolveWithObject:true});
 const removed=new Uint8Array(w*h),queue=new Int32Array(w*h);let start=0,end=0;
 const core=(x,y)=>x>=900&&x<2164&&y>=227&&y<=488;
 function background(x,y){
  if(core(x,y))return false;
  const i=(y*w+x)*3,r=data[i],g=data[i+1],b=data[i+2];
  return Math.max(r,g,b)<67&&g-r>=3&&b-r>=6&&b>=g-2;
 }
 function seed(x,y){const p=y*w+x;if(!removed[p]&&background(x,y)){removed[p]=1;queue[end++]=p;}}
 for(let x=0;x<w;x++){seed(x,0);seed(x,h-1);}
 for(let y=0;y<h;y++){seed(0,y);seed(w-1,y);seed(25,y);}
 while(start<end){const p=queue[start++],x=p%w,y=Math.floor(p/w);if(x)seed(x-1,y);if(x<w-1)seed(x+1,y);if(y)seed(x,y-1);if(y<h-1)seed(x,y+1);}
 // The generated frame is a pale one-pixel line. Trace its connected colors
 // only within its known bands, away from the photograph and product interiors.
 const frameSeeds=[];
 for(const y of [220,221,222,223,224,490,491,492,493,494,495,496,497,498]){
  const i=(y*w+200)*3;
  if(data[i]>55)frameSeeds.push([data[i],data[i+1],data[i+2]]);
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x<textRight&&y<textBottom||x>=2164||y>bottom)removed[y*w+x]=1;
 const matte=removed.slice();
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=y*w+x;
  if(!core(x,y)&&((y>=218&&y<=226)||(y>=489&&y<=499))){
   const i=p*3;
   const nearMatte=[-3,0,3].some(dy=>[-3,0,3].some(dx=>x+dx>=0&&x+dx<w&&y+dy>=0&&y+dy<h&&matte[(y+dy)*w+x+dx]));
   if(nearMatte&&frameSeeds.some(([r,g,b])=>Math.abs(data[i]-r)+Math.abs(data[i+1]-g)+Math.abs(data[i+2]-b)<38))removed[p]=1;
   if(y>=4&&y<h-4&&matte[(y-4)*w+x]&&matte[(y+4)*w+x])removed[p]=1;
  }
 }
 for(let x=900;x<2164;x++){
  if([210,213,216].every(y=>matte[y*w+x]))for(let y=218;y<=227;y++)removed[y*w+x]=1;
  if([502,505,508].every(y=>matte[y*w+x]))for(let y=489;y<=499;y++)removed[y*w+x]=1;
 }
 const rectangles=[];let active=new Map();
 for(let y=0;y<h;y++){
  const next=new Map();
  for(let x=0;x<w;){if(removed[y*w+x]){x++;continue;}const left=x;while(x<w&&!removed[y*w+x])x++;const key=`${left},${x-left}`;const previous=active.get(key);if(previous){previous.height++;next.set(key,previous);}else next.set(key,{x:left,y,width:x-left,height:1});}
  for(const [key,rect] of active)if(!next.has(key))rectangles.push(rect);
  active=next;
 }
 rectangles.push(...active.values());
 const path=rectangles.map(r=>`M${r.x} ${r.y}h${r.width}v${r.height}h-${r.width}z`).join('');
 await writeFile(new URL(`eli-${name}-card-crop-mask.svg`,directory),`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path fill="white" d="${path}"/></svg>\n`);
 console.log(JSON.stringify({name,rectangles:rectangles.length,maskBytes:path.length}));
}
