import {expect,test} from 'vitest';
import {narrativeMediaProvider} from './media';
test('local narrative cover provider serves only its deterministic public allowlist',async()=>{
 expect(narrativeMediaProvider.supports('narrative-local/desert.svg')).toBe(true);
 const image=await narrativeMediaProvider.read('narrative-local/desert.svg');expect(image.contentType).toBe('image/svg+xml');expect(image.body).toContain('<svg');
 for(const key of ['gallery/vip/private.jpg','../secret','https://example.test/image']){expect(narrativeMediaProvider.supports(key)).toBe(false);await expect(narrativeMediaProvider.read(key)).rejects.toThrow('MEDIA_NOT_FOUND');}
});
