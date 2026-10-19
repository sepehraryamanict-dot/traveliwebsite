// User-authorized local background removal. Original JPG is never overwritten.
import sharp from 'sharp';
const source = 'public/images/traveli-logo.jpg';
const destination = 'public/images/traveli-logo-transparent.png';
const {data, info} = await sharp(source).removeAlpha().raw().toBuffer({resolveWithObject:true});
const rgba = Buffer.alloc(info.width * info.height * 4);
let left=info.width, top=info.height, right=0, bottom=0, transparent=0;
for(let y=0;y<info.height;y++) for(let x=0;x<info.width;x++){
  const i=(y*info.width+x)*3, o=(y*info.width+x)*4;
  const darkest=Math.min(data[i],data[i+1],data[i+2]);
  const alpha=Math.max(0,Math.min(1,(230-darkest)/24));
  rgba[o+3]=Math.round(alpha*255);
  if(alpha===0) transparent++;
  for(let c=0;c<3;c++) rgba[o+c]=alpha ? Math.max(0,Math.min(255,Math.round((data[i+c]-(1-alpha)*247)/alpha))) : 0;
  if(alpha>.06){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
}
const margin=20;
left=Math.max(0,left-margin);top=Math.max(0,top-margin);
right=Math.min(info.width-1,right+margin);bottom=Math.min(info.height-1,bottom+margin);
await sharp(rgba,{raw:{width:info.width,height:info.height,channels:4}})
  .extract({left,top,width:right-left+1,height:bottom-top+1}).png().toFile(destination);
const metadata=await sharp(destination).metadata();
console.log(JSON.stringify({destination,width:metadata.width,height:metadata.height,hasAlpha:metadata.hasAlpha,backgroundPixelsRemoved:transparent}));
