import Image from 'next/image';
import Link from 'next/link';
import type { EliPageCopy } from '../../modules/content/domain/eli-page';
import { eliPhotoBriefs, type EliPhotoSlot } from '../../modules/content/domain/eli-photo-briefs';
import styles from './eli-story.module.css';

const themes=[['آدم‌ها','داستان‌هایی در دل زندگی روزمره','/fa/experiences'],['طبیعت','فرصتی برای مکث و دیدن جزئیات','/fa/destinations'],['تصویر','لحظه‌هایی که به روایت تبدیل می‌شوند','/fa/gallery']];
function PhotoFrame({slot,image='',alt='',className='',priority=false}:{slot:EliPhotoSlot;image?:string;alt?:string;className?:string;priority?:boolean}){
 const brief=eliPhotoBriefs[slot];
 return <figure className={`${styles.photoFrame} ${image?styles.hasPhoto:styles.emptyPhoto} ${className}`} data-photo-slot={slot} style={{aspectRatio:brief.aspect}}>
  {image?<Image src={image} alt={alt} fill sizes={slot==='heroSecondary'?'(max-width:800px) 40vw, 240px':slot==='hero'?'(max-width:800px) 78vw, 430px':'(max-width:800px) 86vw, 760px'} priority={priority}/>:<div className={styles.photoGuide}><span className={styles.photoNumber}>عکس {brief.number}</span><svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="5" y="9" width="26" height="20" rx="4" stroke="currentColor" strokeWidth="1.4"/><circle cx="18" cy="19" r="5" stroke="currentColor" strokeWidth="1.4"/><path d="M12 9l2-4h8l2 4" stroke="currentColor" strokeWidth="1.4"/></svg><strong>{brief.label}</strong><p>{brief.description}</p><small>{brief.ratio}</small></div>}
 </figure>;
}
export function EliStory({copy,unavailable=false}:{copy:EliPageCopy;unavailable?:boolean}){
 const visible=copy.sections.filter(s=>s.enabled&&(s.id!=='selected'||copy.selected.length>0));
 return <main id="main" className={styles.page}>
  {unavailable&&<p role="alert" className={styles.notice}>محتوای منتشرشده موقتاً در دسترس نیست. کمی بعد دوباره تلاش کنید.</p>}
  <header className={styles.hero}>
   <div className={styles.heroCopy}><nav className={styles.breadcrumb} aria-label="مسیر صفحه"><Link href="/fa">تراولی</Link><span>/</span><span aria-current="page">درباره الی</span></nav><p className={styles.kicker}>الی، در جهان تراولی</p><h1>{copy.hero.title}</h1><p className={styles.intro}>{copy.hero.intro}</p><div className={styles.actions}>{visible.some(s=>s.id==='story')&&<a href="#eli-story" className={styles.button}>از قصه شروع کنیم</a>}<Link href="/fa/journeys" className={styles.textLink}>روایت‌های سفر در تراولی</Link></div></div>
   <div className={styles.collage}>
    <span className={styles.orbit} aria-hidden="true" />
    <PhotoFrame slot="hero" image={copy.hero.image} alt={copy.hero.alt} className={styles.mainFrame} priority/>
    <PhotoFrame slot="heroSecondary" image={copy.hero.secondaryImage} alt={copy.hero.secondaryAlt} className={styles.smallFrame}/>
    <span className={styles.marginNote}>دیدن، شنیدن، آموختن</span>
   </div>
  </header>
  <nav className={styles.contents} aria-label="فصل‌های آشنایی با الی">{visible.map(s=><a key={s.id} href={`#eli-${s.id}`}>{s.title}</a>)}</nav>
  <div className={styles.chapters}>{visible.map(section=><section key={section.id} id={`eli-${section.id}`} aria-labelledby={`eli-${section.id}-title`} className={`${styles.chapter} ${styles[section.id]||''}`}>
   <div className={styles.chapterIntro}><span className={styles.chapterDot} aria-hidden="true"/><h2 id={`eli-${section.id}-title`}>{section.title}</h2>{section.body.split('\n').filter(Boolean).map((p,i)=><p key={i}>{p}</p>)}</div>
   {section.id in eliPhotoBriefs?<PhotoFrame slot={section.id as EliPhotoSlot} image={section.image} alt={section.alt} className={styles.chapterPhoto}/>:section.image?<figure className={styles.chapterPhoto}><Image src={section.image} alt={section.alt} width={1200} height={900} sizes="(max-width:800px) 90vw, 700px" /></figure>:null}
   {section.id==='perspective'&&<div className={styles.themes}>{themes.map(([title,body,href])=><Link key={title} href={href}><h3>{title}</h3><p>{body}</p><span className={styles.textLink}>کشف بیشتر</span></Link>)}</div>}
   {section.id==='activities'&&<div className={styles.activities}><Link href="/fa/journeys"><span>روایت</span><h3>از دل مسیر، برای خواندن</h3><p>داستان‌ها و مسیرهای سفر در تراولی</p></Link><Link href="/fa/gallery"><span>تصویر</span><h3>مکثی در یک قاب</h3><p>گالری و مجموعه‌های تصویری سفر</p></Link><Link href="/fa/choosing-guide"><span>انتخاب</span><h3>شناخت، پیش از تصمیم</h3><p>راهنمای خواندن بررسی‌ها و ارزیابی‌ها</p></Link></div>}
   {section.id==='traveli'&&<Link href="/fa/about" className={styles.textLink}>آشنایی با جهان تراولی</Link>}
   {section.id==='selection'&&<><div className={styles.principles}><p><strong>دامنه تجربه</strong>چه چیزی، برای چه کاربردی بررسی شده است؟</p><p><strong>زمینه بررسی</strong>زمان، شرایط استفاده و محدودیت‌ها چیست؟</p><p><strong>رابطه تجاری</strong>حمایت مالی یا دریافت محصول چگونه اعلام شده است؟</p></div><Link className={styles.textLink} href="/fa/choosing-guide#eli-method">روش ارزیابی و معنای نشان‌های الی</Link></>}
   {section.id==='responsibility'&&<div className={styles.careLinks}><Link href="/fa/social-responsibility#tree-planting">درختکاری و مراقبت از نهال</Link><Link href="/fa/social-responsibility#nature-cleanup">پاکسازی طبیعت</Link><Link href="/fa/social-responsibility#local-community">جامعه و فرهنگ محلی</Link></div>}
   {section.id==='selected'&&<div className={styles.selectedLinks}>{copy.selected.map(item=><Link key={item.href} href={item.href}>{item.title}<span aria-hidden="true">↖</span></Link>)}</div>}
   {section.id==='closing'&&<div className={styles.actions}><Link href="/fa/journeys" className={styles.button}>خواندن روایت‌های سفر</Link><Link href="/fa/contact" className={styles.textLink}>ارتباط و پیشنهاد همکاری</Link></div>}
  </section>)}</div>
 </main>;
}
