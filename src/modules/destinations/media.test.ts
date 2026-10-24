import {expect,test} from 'vitest';
import {destinationMediaProvider} from './media';
test('destination media uses a vetted metadata-free conceptual asset, never arbitrary keys',async()=>{
 expect(destinationMediaProvider.supports('destinations/concept-landscape')).toBe(true);
 expect(destinationMediaProvider.supports('../../private')).toBe(false);
 await expect(destinationMediaProvider.read('../../private')).rejects.toThrow('NOT_FOUND');
 const asset=await destinationMediaProvider.read('destinations/concept-landscape');expect(asset.mimeType).toBe('image/svg+xml');expect(asset.body).toContain('تصویر مفهومی');for(const token of ['<script','EXIF','XMP','http://evil'])expect(asset.body).not.toContain(token);
});
