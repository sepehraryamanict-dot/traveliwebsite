import sharp from 'sharp';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

// Hair-only alpha/decontamination map. Source colors and the face stay intact.
const directory=new URL('../public/images/travel-shop/',import.meta.url);
const name=process.argv[2]??'packing';
const config={packing:{source:'v1',matte:'v4',top:55,rootX:1640,rootY:145,bg:[11,25,34]},weather:{source:'v2',matte:'v1',top:115,rootX:1640,rootY:203,bg:[11,27,37]},hydration:{source:'v2',matte:'v2',top:130,rootX:1640,rootY:203,bg:[9,26,35]}}[name];
if(!config)throw new Error('Unsupported equipment hair map');
const {data,info:{width:w,height:h}}=await sharp(fileURLToPath(new URL(`eli-${name}-card-approved-${config.source}.webp`,directory))).removeAlpha().raw().toBuffer({resolveWithObject:true});
const roi={left:1480,right:1950,top:config.top,bottom:222};
const crop=await sharp(fileURLToPath(new URL(`eli-${name}-card-crop-mask.svg`,directory))).ensureAlpha().raw().toBuffer();
const bounds=[];
for(let y=roi.top;y<=217;y++){
 let left=roi.right,right=roi.left;
 for(let x=roi.left;x<roi.right;x++)if(crop[(y*w+x)*4+3]>200){left=Math.min(left,x);right=Math.max(right,x);}
 bounds[y]={left,right};
}
const band=bounds[217];
const dw=roi.right-roi.left,dh=270-roi.top;
const outlineDistance=new Uint16Array(dw*dh).fill(1000),queue=new Int32Array(dw*dh);let head=0,tail=0;
for(let y=roi.top;y<270;y++)for(let x=roi.left;x<roi.right;x++){
 const limits=y<=217?bounds[y]:y<228?band:{left:roi.left,right:roi.right};
 if(x<limits.left||x>limits.right){const i=(y-roi.top)*dw+x-roi.left;outlineDistance[i]=0;queue[tail++]=i;}
}
while(head<tail){const i=queue[head++],x=i%dw,y=Math.floor(i/dw);for(const n of [x?i-1:-1,x<dw-1?i+1:-1,y?i-dw:-1,y<dh-1?i+dw:-1])if(n>=0&&outlineDistance[n]>outlineDistance[i]+1){outlineDistance[n]=outlineDistance[i]+1;queue[tail++]=n;}}
const levels=new Map();
const clamp=value=>Math.max(0,Math.min(1,value));
function alpha(x,y){
 const i=(y*w+x)*3,r=data[i],g=data[i+1],b=data[i+2];
 let a=clamp(Math.max((r-config.bg[0])/70,(g-config.bg[1])/80,(b-config.bg[2])/100));
 if(a<.035)a=0;
 const rootDistance=((x-config.rootX)/55)**2+((y-config.rootY)/55)**2;
 const rootProtect=clamp((1.3-rootDistance)/.3);
 const edgeProtect=clamp((outlineDistance[(y-roi.top)*dw+x-roi.left]-10)/14);
 const protect=Math.max(rootProtect,edgeProtect);
 a=1-(1-a)*(1-protect);
 return Math.round(a*255);
}
// Retain connected hair strands; remove isolated matte specks in the new portrait.
let connectedAlpha;
if(name==='hydration'){
 const height=roi.bottom-roi.top,values=new Uint8Array(dw*height),connected=new Uint8Array(values.length),pending=[];
 for(let y=roi.top;y<roi.bottom;y++)for(let x=roi.left;x<roi.right;x++)values[(y-roi.top)*dw+x-roi.left]=alpha(x,y);
 const seed=(config.rootY-roi.top)*dw+config.rootX-roi.left;
 connected[seed]=1;pending.push(seed);
 for(let cursor=0;cursor<pending.length;cursor++){
  const i=pending[cursor],x=i%dw,y=Math.floor(i/dw);
  for(const next of [x?i-1:-1,x<dw-1?i+1:-1,y?i-dw:-1,y<height-1?i+dw:-1])if(next>=0&&!connected[next]&&values[next]){connected[next]=1;pending.push(next);}
 }
 connectedAlpha=values.map((value,index)=>connected[index]?value:0);
}
const finalAlpha=(x,y)=>connectedAlpha?connectedAlpha[(y-roi.top)*dw+x-roi.left]:alpha(x,y);
for(let y=roi.top;y<roi.bottom;y++){
 for(let x=roi.left;x<roi.right;){
  const a=finalAlpha(x,y),left=x;
  while(x<roi.right&&finalAlpha(x,y)===a)x++;
  if(a){const run=`M${left} ${y}h${x-left}v1h-${x-left}z`;levels.set(a,(levels.get(a)??'')+run);}
 }
}
const outside=`M0 0H${w}V${h}H0Z M${roi.left} ${roi.top}H${roi.right}V${roi.bottom}H${roi.left}Z`;
const paths=[`<path fill="white" fill-rule="evenodd" d="${outside}"/>`,...[...levels].map(([a,d])=>`<path fill="white" fill-opacity="${(a/255).toFixed(4)}" d="${d}"/>`)];
await writeFile(new URL(`eli-${name}-hair-matte-${config.matte}.svg`,directory),`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${paths.join('')}</svg>\n`);
await writeFile(new URL(`eli-${name}-hair-repair-${config.matte}.svg`,directory),`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path fill="white" d="M1483 ${roi.top+3}H1947V218H${band.right+2}V228H${band.left-2}V218H1483Z"/></svg>\n`);
console.log(JSON.stringify({name,roi,alphaLevels:levels.size,bytes:paths.join('').length}));
