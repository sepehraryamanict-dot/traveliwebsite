export type PartnerFile={name:string;mime:string;body:Uint8Array};
export function validatePartnerFile(file:PartnerFile):{mime:string;extension:string;size:number}{
 if(typeof file.name!=='string'||!file.name.trim()||file.name.length>180||/[\\/\x00-\x1f\x7f:]/.test(file.name)||file.name==='.'||file.name==='..'||!(file.body instanceof Uint8Array)||file.body.length<4||file.body.length>10*1024*1024)throw new Error('INVALID_FILE');
 const b=file.body,starts=(bytes:number[])=>bytes.every((value,i)=>b[i]===value),ascii=(start:number,end:number)=>String.fromCharCode(...b.subarray(start,end));
 const extension=file.mime==='application/pdf'&&ascii(0,5)==='%PDF-'?'pdf'
  :file.mime==='image/jpeg'&&starts([255,216,255])?'jpg'
  :file.mime==='image/png'&&starts([137,80,78,71,13,10,26,10])?'png'
  :file.mime==='image/webp'&&b.length>=12&&ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP'?'webp':null;
 if(!extension)throw new Error('INVALID_FILE');
 return {mime:file.mime,extension,size:b.length};
}
export type AssessmentState='REQUESTED'|'CONTACT_REQUIRED'|'ARRANGED'|'SAMPLE_RECEIVED'|'EXPERIENCE_CONFIRMED'|'UNDER_REVIEW'|'COMPLETED'|'DECLINED'|'CANCELED';
export function canReadAssessmentInstructions(profileState:string|undefined,state:AssessmentState){
 return !!profileState&&!['SUSPENDED','ARCHIVED'].includes(profileState)&&['ARRANGED','SAMPLE_RECEIVED','EXPERIENCE_CONFIRMED','UNDER_REVIEW','COMPLETED'].includes(state);
}
export function assessmentTransition(from:AssessmentState,to:AssessmentState,kind:'GOODS'|'SERVICE'):AssessmentState {
 const states:Partial<Record<AssessmentState,AssessmentState[]>>={REQUESTED:['CONTACT_REQUIRED','DECLINED','CANCELED'],CONTACT_REQUIRED:['ARRANGED','DECLINED','CANCELED'],ARRANGED:[kind==='GOODS'?'SAMPLE_RECEIVED':'EXPERIENCE_CONFIRMED','DECLINED','CANCELED'],SAMPLE_RECEIVED:['UNDER_REVIEW','CANCELED'],EXPERIENCE_CONFIRMED:['UNDER_REVIEW','CANCELED'],UNDER_REVIEW:['COMPLETED','DECLINED','CANCELED']};
 if(!states[from]?.includes(to))throw new Error('INVALID_TRANSITION');return to;
}
