import {z} from 'zod';

export type ContactLinks=Record<'instagram'|'telegram'|'youtube'|'email'|'phone'|'support',string|null>;
// Owner-provided initial destinations. Published Contact-page settings override
// each field; an explicit empty field removes that destination.
export const initialContactLinks:Readonly<ContactLinks>={
 instagram:'https://www.instagram.com/eli.traveli',telegram:'https://t.me/eli_traveli',
 youtube:null,email:'mailto:eli.traveli.acc@gmail.com',phone:'tel:+989360021011',support:'/fa/contact#purchase-support',
};
const hosts={instagram:['instagram.com','www.instagram.com'],telegram:['t.me','telegram.me'],youtube:['youtube.com','www.youtube.com','youtu.be']} as const;
function destination(key:keyof ContactLinks,value:string):string|null{
 if(!value||/[\u0000-\u001f\u007f]/.test(value))return null;
 if(key==='email')return z.email().safeParse(value).success?`mailto:${value}`:null;
 if(key==='phone'){
  const phone=value.replace(/[ ()-]/g,'');
  return /^09\d{9}$/.test(phone)?`tel:+98${phone.slice(1)}`:/^\+989\d{9}$/.test(phone)?`tel:${phone}`:null;
 }
 if(key==='support'&&/^\/fa\/contact(?:#[a-z0-9-]+)?$/.test(value))return value;
 try{
  const url=new URL(value);
  if(url.protocol!=='https:'||url.username||url.password||url.port)return null;
  if(key in hosts&&!hosts[key as keyof typeof hosts].some(host=>host===url.hostname))return null;
  return url.href;
 }catch{return null;}
}
export function parseContactPage(body:string):{body:string;links:ContactLinks;invalid:(keyof ContactLinks)[]}{
 const links={...initialContactLinks};const prose:string[]=[];const seen=new Set<keyof ContactLinks>();const invalid=new Set<keyof ContactLinks>();
 for(const line of body.split(/\r?\n/)){
  const match=line.match(/^\s*(Instagram|Telegram|YouTube|Email|Phone|Support)\s*:\s*(.*?)\s*$/i);
  if(!match){prose.push(line);continue;}
  const key=match[1].toLowerCase() as keyof ContactLinks;const value=match[2];
  if(seen.has(key)){invalid.add(key);links[key]=null;continue;}
  seen.add(key);links[key]=destination(key,value);if(value&&!links[key])invalid.add(key);
 }
 return {body:prose.join('\n').trim(),links,invalid:[...invalid]};
}

export const contactLinkFields=[['instagram','اینستاگرام'],['telegram','کانال تلگرام'],['youtube','یوتیوب'],['email','ایمیل'],['phone','تماس تلفنی'],['support','پشتیبانی خرید']] as const;
