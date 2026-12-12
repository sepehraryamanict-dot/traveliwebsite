import sharp from 'sharp';
export async function prepareNarrativeImage(file:unknown,alt:unknown){
 if(!(file instanceof File)||!file.size||file.size>6*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)||typeof alt!=='string'||!alt.trim()||alt.trim().length>300)throw new Error('INVALID_FILE');
 try{
  const input=new Uint8Array(await file.arrayBuffer());
  const metadata=await sharp(input,{limitInputPixels:24000000}).metadata();
  if(!['jpeg','png','webp'].includes(metadata.format??'')||(metadata.pages??1)>1)throw new Error('INVALID_FILE');
  const body=await sharp(input,{limitInputPixels:24000000}).rotate().resize({width:2400,height:2400,fit:'inside',withoutEnlargement:true}).webp({quality:90}).toBuffer();
  return {body:new Uint8Array(body),mimeType:'image/webp' as const,alt:alt.trim()};
 }catch{throw new Error('INVALID_FILE');}
}
