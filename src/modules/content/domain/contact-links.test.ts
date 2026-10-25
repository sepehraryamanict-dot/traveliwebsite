import {expect,test} from 'vitest';
import {parseContactPage} from './contact-links';

test('initial destinations use owner supplied links and leave unknown destinations unavailable',()=>{
 const {links}=parseContactPage('');
 expect(links).toMatchObject({instagram:'https://www.instagram.com/eli.traveli',telegram:'https://t.me/eli_traveli',youtube:null,email:'mailto:eli.traveli.acc@gmail.com',phone:'tel:+989360021011',support:'/fa/contact#purchase-support'});
});

test('an explicitly cleared email stays unavailable instead of restoring the owner default',()=>{
 expect(parseContactPage('Email:').links.email).toBeNull();
});
test('published page settings override defaults, support explicit removal, and remain separate from prose',()=>{
 const result=parseContactPage('متن ارتباط\nInstagram: https://www.instagram.com/new.handle/\nTelegram:\nYouTube: https://www.youtube.com/@traveli\nEmail: hello@example.test\nPhone: 09121234567\nSupport: https://support.example.test/help');
 expect(result.body).toBe('متن ارتباط');expect(result.invalid).toEqual([]);
 expect(result.links).toEqual({instagram:'https://www.instagram.com/new.handle/',telegram:null,youtube:'https://www.youtube.com/@traveli',email:'mailto:hello@example.test',phone:'tel:+989121234567',support:'https://support.example.test/help'});
});
test('unsafe or ambiguous destinations fail closed rather than falling back to old addresses',()=>{
 const result=parseContactPage('Instagram: javascript:alert(1)\nTelegram: https://t.me.evil.test/fake\nYouTube: https://user:pass@youtube.com/x\nEmail: bad@example.test?subject=evil\nPhone: 09360021011;ext=9\nSupport: //evil.test\nTelegram: https://t.me/good');
 expect(Object.values(result.links)).toEqual([null,null,null,null,null,null]);
 expect(result.invalid.sort()).toEqual(['email','instagram','phone','support','telegram','youtube']);
});
