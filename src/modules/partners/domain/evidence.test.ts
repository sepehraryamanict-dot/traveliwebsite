import {expect,it} from 'vitest';
import {validatePartnerFile,assessmentTransition} from './evidence';

it('requires matching MIME/body and bounds private documents independently of the filename',()=>{
 const pdf=new TextEncoder().encode('%PDF-1.7\nprivate document');
 expect(validatePartnerFile({name:'license.pdf',mime:'application/pdf',body:pdf})).toEqual({mime:'application/pdf',extension:'pdf',size:pdf.length});
 for(const name of ['../license.pdf','folder/license.pdf','C:\\license.pdf','a\r\n.pdf'])expect(()=>validatePartnerFile({name,mime:'application/pdf',body:pdf})).toThrow('INVALID_FILE');
 for(const body of [new Uint8Array(),new Uint8Array(10*1024*1024+1),new TextEncoder().encode('<svg onload="alert(1)"/>')])expect(()=>validatePartnerFile({name:'license.pdf',mime:'application/pdf',body})).toThrow('INVALID_FILE');
 expect(()=>validatePartnerFile({name:'image.jpg',mime:'image/jpeg',body:pdf})).toThrow('INVALID_FILE');
 expect(()=>validatePartnerFile({name:'file.svg',mime:'image/svg+xml',body:pdf})).toThrow('INVALID_FILE');
});

it('separates arranging, receiving goods and confirming service experience without granting a badge',()=>{
 expect(assessmentTransition('REQUESTED','CONTACT_REQUIRED','GOODS')).toBe('CONTACT_REQUIRED');
 expect(assessmentTransition('ARRANGED','EXPERIENCE_CONFIRMED','SERVICE')).toBe('EXPERIENCE_CONFIRMED');
 expect(()=>assessmentTransition('ARRANGED','SAMPLE_RECEIVED','SERVICE')).toThrow('INVALID_TRANSITION');
 expect(()=>assessmentTransition('REQUESTED','COMPLETED','GOODS')).toThrow('INVALID_TRANSITION');
 expect(()=>assessmentTransition('ARRANGED','COMPLETED','GOODS')).toThrow('INVALID_TRANSITION');
 expect(assessmentTransition('UNDER_REVIEW','COMPLETED','GOODS')).toBe('COMPLETED');
});
