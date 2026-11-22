import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {galleryItems,protectedMediaKey} from '../../src/modules/gallery/service';
afterAll(()=>db.$disconnect());
test('gallery tier discovery filters real rows without granting guest access to protected bodies or media',async()=>{
 const prefix='gallery-filter-'+crypto.randomUUID();
 for(const tier of ['public','vip','exclusive'] as const)await db.galleryItem.create({data:{id:prefix+'-'+tier,galleryId:tier,title:tier,publicPreview:'PUBLIC_PREVIEW',protectedBody:'PRIVATE_'+tier,mediaId:'media-'+tier}});
 for(const tier of ['public','vip','exclusive'] as const){
  const own=(await galleryItems(null,tier)).filter(row=>row.id.startsWith(prefix));
  expect(own.map(row=>row.id)).toEqual([prefix+'-'+tier]);expect(own[0].locked).toBe(tier!=='public');
  if(tier!=='public'){expect(JSON.stringify(own)).not.toContain('PRIVATE_');expect(JSON.stringify(own)).not.toContain('mediaUrl');await expect(protectedMediaKey(null,prefix+'-'+tier)).rejects.toThrow('FORBIDDEN');}
 }
});

test('combines topic and access filters without exposing protected media or losing uncategorized photos', async () => {
  const prefix = 'gallery-category-' + crypto.randomUUID();
  await db.galleryItem.createMany({ data: [
    { id: prefix + '-public', galleryId: 'public', mediaId: 'media-public', categorySlug: 'desert', title: 'Public', protectedBody: 'public body', publicPreview: 'Preview' },
    { id: prefix + '-vip', galleryId: 'vip', mediaId: 'media-vip', categorySlug: 'desert', title: 'VIP', protectedBody: 'private body', publicPreview: 'Preview' },
    { id: prefix + '-older', galleryId: 'vip', mediaId: 'media-vip', title: 'Older', protectedBody: 'older body', publicPreview: 'Preview' },
  ] });

  const category = (await galleryItems(null, undefined, 'desert')).filter(item => item.id.startsWith(prefix));
  expect(category.map(item => item.id).sort()).toEqual([prefix + '-public', prefix + '-vip']);
  const tier = (await galleryItems(null, 'vip', 'desert')).filter(item => item.id.startsWith(prefix));
  expect(tier).toEqual([{ id: prefix + '-vip', title: 'VIP', publicPreview: 'Preview', locked: true }]);
  expect((await galleryItems(null, 'vip')).some(item => item.id === prefix + '-older')).toBe(true);
});
