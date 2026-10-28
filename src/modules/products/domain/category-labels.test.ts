import {expect,test} from 'vitest';
import {categoryDisplayName} from './category-labels';
test('Persian travel labels retain the same category identity and canonical English presentation',()=>{
 const cases=[['hiking','Hiking','کوهنوردی و پیمایش'],['camping','Camping','کمپینگ'],['yoga-sports','Yoga & Sports','یوگا و ورزش'],['water-sports','Water Sports','ورزش‌های آبی'],['gadgets-tools','Gadgets & Tools','گجت‌ها و ابزار']];
 for(const [slug,name,fa] of cases){const category={storefront:'TRAVEL_SHOP' as const,slug,name};expect(categoryDisplayName(category,'fa')).toBe(fa);expect(categoryDisplayName(category,'en')).toBe(name);expect(category.name).toBe(name);}
 expect(categoryDisplayName({storefront:'TRAVEL_SHOP',slug:'tents',name:'چادر'},'en')).toBe('Tents');
 expect(categoryDisplayName({storefront:'TRAVEL_SHOP',slug:'tents',name:'چادر سبک'},'fa')).toBe('چادر سبک');
 expect(categoryDisplayName({storefront:'JEWELI',slug:'rings',name:'Rings'},'fa')).toBe('انگشترها');
 expect(categoryDisplayName({storefront:'TRAVEL_SHOP',slug:'custom',name:'دسته تازه'},'fa')).toBe('دسته تازه');
});
test('Jeweli has Persian and English category labels without overwriting a custom editorial name',()=>{
 for(const [slug,name,fa] of [['necklaces','Necklaces','گردنبندها'],['earrings','Earrings','گوشواره‌ها'],['bracelets','Bracelets','دستبندها'],['rings','Rings','انگشترها'],['other','Other','سایر زیورآلات'],['collections','Collections','کالکشن‌ها']]){
  const value={storefront:'JEWELI' as const,slug,name};expect(categoryDisplayName(value,'fa')).toBe(fa);expect(categoryDisplayName(value,'en')).toBe(name);expect(value.name).toBe(name);
 }
 expect(categoryDisplayName({storefront:'JEWELI',slug:'rings',name:'حلقه‌های ویژه'},'fa')).toBe('حلقه‌های ویژه');
});
