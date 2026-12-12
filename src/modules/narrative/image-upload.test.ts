import {expect,test} from 'vitest';
import sharp from 'sharp';
import {prepareNarrativeImage} from './image-upload';
test('decodes bounded raster content and writes metadata-free WebP rather than trusting uploaded MIME',async()=>{
 const png=await sharp({create:{width:30,height:20,channels:3,background:'#80a080'}}).png().toBuffer();
 const result=await prepareNarrativeImage(new File([new Uint8Array(png)],'photo.png',{type:'image/png'}),'توضیح تصویر');
 expect(result.alt).toBe('توضیح تصویر');expect(result.mimeType).toBe('image/webp');expect((await sharp(result.body).metadata()).format).toBe('webp');
 await expect(prepareNarrativeImage(new File(['<svg/>'],'photo.png',{type:'image/png'}),'شرح')).rejects.toThrow('INVALID_FILE');
 await expect(prepareNarrativeImage(new File([new Uint8Array(png)],'photo.svg',{type:'image/svg+xml'}),'شرح')).rejects.toThrow('INVALID_FILE');
 await expect(prepareNarrativeImage(new File([new Uint8Array(png)],'photo.png',{type:'image/png'}),'')).rejects.toThrow('INVALID_FILE');
});
