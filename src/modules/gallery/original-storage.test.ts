import {expect,test} from 'vitest';
import {LocalOriginalStorage} from './original-storage';

test('original adapter accepts exact private fixture keys, never viewing keys, paths or URLs',async()=>{
 const storage=new LocalOriginalStorage();
 const first=storage.candidates()[0];expect(first.key).toMatch(/^licensed\//);
 const a=await storage.read(first.key),b=await storage.read(first.key);
 expect(a).toEqual(b);expect(a.mimeType).toBe('image/svg+xml');expect(a.body).toContain('LOCAL LICENSE SAMPLE');expect(a.body).toContain('width="2000"');
 for(const key of ['protected/public','protected/vip','../licensed/sample','https://example.test/original','C:\\private\\image.jpg'])await expect(storage.read(key)).rejects.toThrow('NOT_FOUND');
});
test('caller cannot mutate returned candidates to grant an arbitrary original key',async()=>{
 const storage=new LocalOriginalStorage();const choices=storage.candidates();choices[0].key='licensed/injected';
 await expect(storage.read('licensed/injected')).rejects.toThrow('NOT_FOUND');expect(storage.candidates()[0].key).not.toBe('licensed/injected');
});
