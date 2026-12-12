import { expect, test } from 'vitest';
import { eliDefaults,eliPrefix,parseEliPage,serializeEliPage,eliPageSchema,eliSearchText } from './eli-page';
test('round trips section order and disabled sections without mutating defaults',()=>{
 const copy=structuredClone(eliDefaults);copy.sections.reverse();copy.sections[0].enabled=false;
 expect(parseEliPage(serializeEliPage(copy)).copy).toEqual(copy);
 expect(eliDefaults.sections[0].id).toBe('story');
});
test('preserves legacy biography and fails closed on malformed config',()=>{
 expect(parseEliPage('داستان واقعی من').copy.sections[0].body).toBe('داستان واقعی من');
 const result=parseEliPage(eliPrefix+'{PRIVATE_BROKEN');expect(result.valid).toBe(false);expect(JSON.stringify(result.copy)).not.toContain('PRIVATE_BROKEN');
});
test('rejects missing/duplicate sections, unsafe image paths and external selected links',()=>{
 const copy=structuredClone(eliDefaults);copy.sections[1]=copy.sections[0];expect(eliPageSchema.safeParse(copy).success).toBe(false);
 for(const image of ['//evil.test/a.jpg','/images/../private.png','javascript:alert(1)'])expect(eliPageSchema.safeParse({...eliDefaults,hero:{...eliDefaults.hero,image}}).success).toBe(false);
 expect(eliPageSchema.safeParse({...eliDefaults,selected:[{title:'bad',href:'https://evil.test'}]}).success).toBe(false);
 expect(eliPageSchema.safeParse({...eliDefaults,selected:[{title:'bad',href:'/fa/admin'}]}).success).toBe(false);
 expect(eliPageSchema.safeParse({...eliDefaults,hero:{...eliDefaults.hero,image:'/images/about/test.webp',alt:''}}).success).toBe(false);
});
test('search only includes visible editorial text, never image paths or hidden sections',()=>{
 const copy=structuredClone(eliDefaults);copy.sections[0].body='HIDDEN_BIO';copy.sections[0].enabled=false;
 copy.hero.image='/images/about/private-path.webp';copy.hero.alt='photo';
 const text=eliSearchText(serializeEliPage(copy));
 expect(text).toContain(copy.hero.title);expect(text).not.toContain('HIDDEN_BIO');expect(text).not.toContain('private-path');expect(text).not.toContain(eliPrefix);
});
test('existing stored pages gain an empty secondary hero slot without losing content',()=>{
 const old={...eliDefaults,hero:{title:'عنوان پیشین',intro:'معرفی',image:'',alt:''}};
 const parsed=parseEliPage(eliPrefix+JSON.stringify(old));
 expect(parsed.valid).toBe(true);expect(parsed.copy.hero.secondaryImage).toBe('');expect(parsed.copy.hero.title).toBe('عنوان پیشین');
});
