const MAX_BYTES=16384;
export async function boundedWebhookBody(request:Request):Promise<string>{
 const declared=request.headers.get('content-length');
 if(declared!==null&&(!/^\d{1,10}$/.test(declared)||Number(declared)>MAX_BYTES))throw new Error('FORBIDDEN');
 if(!request.body)return '';
 const reader=request.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let bytes=0,raw='';
 try{
  for(;;){
   const chunk=await reader.read();if(chunk.done)break;
   bytes+=chunk.value.byteLength;
   if(bytes>MAX_BYTES){await reader.cancel();throw new Error('FORBIDDEN');}
   raw+=decoder.decode(chunk.value,{stream:true});
  }
  return raw+decoder.decode();
 }catch{throw new Error('FORBIDDEN');}
 finally{reader.releaseLock();}
}
