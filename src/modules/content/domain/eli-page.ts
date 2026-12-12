import { z } from 'zod';

export const eliPrefix = 'TRAVELI_ELI_V1\n';
export const eliSectionIds = ['story','perspective','activities','traveli','selection','responsibility','selected','closing'] as const;
const internalLink = z.string().regex(/^\/fa\/(?:journeys|experiences|gallery)(?:\/[a-z0-9-]+)*(?:#[a-z0-9-]+)?$/);
const localImage = z.string().max(500).refine(value => value === '' || /^\/images\/[a-zA-Z0-9_./-]+\.(?:webp|jpg|jpeg|png)$/.test(value) && !value.includes('..'));
export const eliPageSchema = z.object({
  hero: z.object({title:z.string().trim().min(1).max(140),intro:z.string().max(2000),image:localImage,alt:z.string().max(300),secondaryImage:localImage.default(''),secondaryAlt:z.string().max(300).default('')}).refine(item=>(!item.image||item.alt.trim().length>0)&&(!item.secondaryImage||item.secondaryAlt.trim().length>0)),
  sections:z.array(z.object({id:z.enum(eliSectionIds),title:z.string().trim().min(1).max(140),body:z.string().max(6000),image:localImage,alt:z.string().max(300),enabled:z.boolean()}).refine(item=>!item.image||item.alt.trim().length>0)).length(8).refine(items=>new Set(items.map(item=>item.id)).size===8),
  selected:z.array(z.object({title:z.string().trim().min(1).max(140),href:internalLink})).max(3),
});
export type EliPageCopy = z.infer<typeof eliPageSchema>;
export const eliDefaults: EliPageCopy = {
  hero:{title:'هر مسیر، چیزی به من آموخته است',intro:'من الی‌ام. اینجا از نگاهم به سفر می‌گویم؛ از دیدن جزئیات، شنیدن داستان آدم‌ها و انتخاب‌هایی که در مسیر اهمیت پیدا می‌کنند.',image:'',alt:'',secondaryImage:'',secondaryAlt:''},
  sections:[
    {id:'story',title:'قصه من، پیش از تراولی',body:'گاهی یک مسیر، پرسشی تازه پیش روی ما می‌گذارد؛ درباره جایی که می‌رویم، آدم‌هایی که می‌بینیم و چیزی که از سفر با خود برمی‌گردانیم.\nبرای شناخت من، از همین پرسش‌ها شروع کنیم.',image:'',alt:'',enabled:true},
    {id:'perspective',title:'چیزهایی که در سفر دنبالش می‌گردم',body:'آدم‌ها و زندگی روزمره، طبیعت و جزئیات مسیر؛ و تصویرهایی که برای فهمیدنشان باید کمی بیشتر مکث کرد.',image:'',alt:'',enabled:true},
    {id:'activities',title:'از تجربه تا روایت',body:'روایت، تصویر و انتخاب آگاهانه؛ سه مسیر برای دنبال‌کردن جهان سفر در تراولی.',image:'',alt:'',enabled:true},
    {id:'traveli',title:'تراولی، ادامه این مسیر',body:'تراولی فضایی برای کنار هم قرارگرفتن روایت‌ها، تصویرها و انتخاب‌های سفر است. در صفحه تراولی، با نگاه این مجموعه و شیوه معرفی پیشنهادها بیشتر آشنا شوید.',image:'',alt:'',enabled:true},
    {id:'selection',title:'پشت پیشنهادهای من',body:'تجربه شخصی زمانی به انتخاب کمک می‌کند که دامنه آن روشن باشد؛ چه چیزی، در چه شرایطی و در چه زمانی بررسی شده است.\nدر هر بررسی منتشرشده، تجربه الی، اطلاعات ارائه‌دهنده و نظر کاربران را جداگانه بخوانید.',image:'',alt:'',enabled:true},
    {id:'responsibility',title:'همراهی، فراتر از سفر',body:'توجه به طبیعت و زندگی مردم مقصد، بخشی از نگاهی است که در تراولی دنبال می‌کنیم. برای شناخت موضوع‌ها و راه‌های همراهی، به بخش مرتبط سر بزنید.',image:'',alt:'',enabled:true},
    {id:'selected',title:'من را در روایت‌هایم بیشتر بشناسید',body:'چند روایت منتخب برای ادامه آشنایی.',image:'',alt:'',enabled:true},
    {id:'closing',title:'هم‌مسیر می‌شویم؟',body:'با یک روایت شروع کنیم، یا گفت‌وگویی برای آشنایی و همکاری.',image:'',alt:'',enabled:true},
  ],selected:[],
};
export function parseEliPage(body?:string):{copy:EliPageCopy;structured:boolean;valid:boolean}{
  if(!body)return {copy:structuredClone(eliDefaults),structured:false,valid:true};
  if(!body.startsWith(eliPrefix)){
    const copy=structuredClone(eliDefaults);copy.sections[0].body=body;
    return {copy,structured:false,valid:true};
  }
  try{const result=eliPageSchema.safeParse(JSON.parse(body.slice(eliPrefix.length)));if(result.success)return {copy:result.data,structured:true,valid:true};}catch{}
  return {copy:structuredClone(eliDefaults),structured:true,valid:false};
}
export function serializeEliPage(copy:EliPageCopy){return eliPrefix+JSON.stringify(eliPageSchema.parse(copy));}
export function eliSearchText(body:string){
 if(!body.startsWith(eliPrefix))return body;
 const parsed=parseEliPage(body);if(!parsed.valid)return '';
 const {copy}=parsed;
 return [copy.hero.title,copy.hero.intro,...copy.sections.filter(s=>s.enabled&&(s.id!=='selected'||copy.selected.length>0)).flatMap(s=>[s.title,s.body,...(s.id==='selected'?copy.selected.map(item=>item.title):[])])].join('\n');
}
