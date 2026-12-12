import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import { LeafIcon } from '@phosphor-icons/react/dist/ssr/Leaf';
import { PlantIcon } from '@phosphor-icons/react/dist/ssr/Plant';
import { BookOpenIcon } from '@phosphor-icons/react/dist/ssr/BookOpen';
import { StorefrontIcon } from '@phosphor-icons/react/dist/ssr/Storefront';
import { HandshakeIcon } from '@phosphor-icons/react/dist/ssr/Handshake';
import { BackpackIcon } from '@phosphor-icons/react/dist/ssr/Backpack';
import { UsersThreeIcon } from '@phosphor-icons/react/dist/ssr/UsersThree';
import { CalendarBlankIcon } from '@phosphor-icons/react/dist/ssr/CalendarBlank';
import { FileTextIcon } from '@phosphor-icons/react/dist/ssr/FileText';
import { CameraIcon } from '@phosphor-icons/react/dist/ssr/Camera';
import { pageMetadata } from '../../../modules/seo/metadata';
import { readSitePage } from '../../../modules/content/infrastructure/site-pages';
import { parseContactPage } from '../../../modules/content/domain/contact-links';
import { responsibilityMissions, responsibilityFaqs } from '../../../components/social-responsibility/content';
import { Participation } from '../../../components/social-responsibility/participation';
import styles from './page.module.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  ...pageMetadata('/fa/social-responsibility', 'مسئولیت اجتماعی و باشگاه هواداران الی'),
  description: 'همراه الی برای پاکسازی طبیعت، درختکاری، فرصت‌های آموزشی و رونق کسب‌وکارهای محلی؛ برنامه‌ها، راه‌های همراهی و گزارش‌های شفاف تراولی.',
  robots: { index: false, follow: true },
};
const missionIcons = [LeafIcon, PlantIcon, BookOpenIcon, StorefrontIcon];
const pageLinks = [['حوزه‌های فعالیت', '#missions'], ['برنامه‌ها', '#programs'], ['باشگاه الی', '#club'], ['حامیان', '#sponsors'], ['گزارش‌ها', '#reports'], ['همراه شو', '#join']] as const;
const commitments = [
  ['مشارکت', 'الی و اعضای باشگاه، کنار هم برای یک هدف مشترک قدم برمی‌دارند.'],
  ['مراقبت', 'پیش از اقدام برنامه می‌ریزیم و نتیجه را پس از اجرا پیگیری می‌کنیم.'],
  ['احترام', 'به طبیعت، فرهنگ میزبان و حریم خصوصی همراهان توجه می‌کنیم.'],
  ['شفافیت', 'هدف هر برنامه، شیوه حمایت و نتیجه آن را روشن توضیح می‌دهیم.'],
];

type PageProps = { searchParams?: Promise<Record<string, string | string[] | undefined>> };
export default async function SocialResponsibility({ searchParams }: PageProps = {}) {
  const query = await searchParams ?? {};
  const role = query.role === 'sponsor' ? 'حامی یک برنامه' : query.role === 'volunteer' ? 'داوطلب برنامه‌ها' : query.role === 'business' ? 'صاحب کسب‌وکار محلی' : 'عضو باشگاه';
  const { page, unavailable } = await readSitePage('contact');
  const emailHref = unavailable ? null : parseContactPage(page?.body ?? '').links.email;
  return <main id="main" className={styles.page}>
    <header className={styles.hero}>
      <div className={styles.heroCopy}>
        <nav className={styles.breadcrumb} aria-label="مسیر صفحه"><Link href="/fa">خانه</Link><span aria-hidden="true">/</span><span>جهان تراولی</span><span aria-hidden="true">/</span><span aria-current="page">مسئولیت اجتماعی</span></nav>
        <p className={styles.eyebrow}><span className={styles.iconBubble}><UsersThreeIcon size={26} aria-hidden="true" /></span>مسئولیت اجتماعی تراولی</p>
        <h1>با الی،<br />ردپای خوب بگذاریم</h1>
        <p className={styles.heroLead}>کنار هم، برای طبیعت و مردم.</p>
        <p className={styles.body}>در باشگاه هواداران الی، دوستی و تجربه‌های مشترک را به قدم‌هایی برای طبیعت پاک‌تر، فرصت‌های یادگیری بیشتر و رونق کسب‌وکارهای محلی پیوند می‌زنیم.</p>
        <div className={styles.actions}><a href="#programs" className={styles.primary}>برنامه‌های پیش‌رو <ArrowLeftIcon size={24} aria-hidden="true" /></a><a href="#join" className={styles.secondary}>همراه باشگاه شو</a></div>
        <a href="#commitments" className={styles.scrollHint}>این مسیر را بشناس <span aria-hidden="true">↓</span></a>
      </div>
      <figure className={styles.heroArt}><Image src="/images/home/fanclub/1.webp" alt="الی و اعضای باشگاه، در حال دعوت به همراهی" width={1513} height={1040} sizes="(max-width: 800px) 100vw, 56vw" priority /><figcaption>یک جمع؛ برای قدم‌هایی که ادامه دارند.</figcaption></figure>
    </header>

    <nav className={styles.sectionNav} aria-label="بخش‌های مسئولیت اجتماعی">{pageLinks.map(([label, href]) => <a key={href} href={href}>{label}</a>)}</nav>

    <section id="commitments" className={styles.section} aria-labelledby="commitments-title">
      <div className={styles.heading}><p className={styles.eyebrow}>تعهد ما</p><h2 id="commitments-title">همراهی، از یک قدم شروع می‌شود</h2><p>باشگاه هواداران الی، جمع همراهان این مسیر است. مسئولیت اجتماعی، یکی از اصلی‌ترین دلیل‌های کنار هم آمدن ماست.</p></div>
      <div className={styles.commitments}>{commitments.map(([title, body]) => <article key={title}><h3>{title}</h3><p>{body}</p></article>)}</div>
    </section>

    <section id="missions" className={styles.missions} aria-labelledby="missions-title">
      <div className={styles.heading}><p className={styles.eyebrow}>چهار حوزه، یک مسیر مشترک</p><h2 id="missions-title">هر همراهی، فرصتی برای اثر خوب</h2><p>از مراقبت از طبیعت تا همراهی با آدم‌هایی که آینده را می‌سازند.</p></div>
      <nav className={styles.missionLinks} aria-label="حوزه‌های فعالیت">{responsibilityMissions.map((mission, index) => { const Icon = missionIcons[index]; return <a key={mission.id} href={`#${mission.id}`}><Icon size={23} aria-hidden="true" />{mission.label}</a>; })}</nav>
      {responsibilityMissions.map((mission, index) => {
        const Icon = missionIcons[index];
        return <section key={mission.id} id={mission.id} className={`${styles.mission} ${index % 2 ? styles.reverse : ''}`} aria-labelledby={`${mission.id}-title`}>
          <div className={styles.missionCopy}><p className={styles.eyebrow}><span className={styles.iconBubble}><Icon size={25} aria-hidden="true" /></span>{mission.label}</p><h2 id={`${mission.id}-title`}>{mission.title}</h2><p className={styles.lead}>{mission.lead}</p><p className={styles.body}>{mission.body}</p><ol className={styles.steps}>{mission.steps.map((step, stepIndex) => <li key={step}><span aria-hidden="true">{['۱', '۲', '۳'][stepIndex]}</span>{step}</li>)}</ol><div className={styles.actions}><Link className={styles.primary} href={mission.href}>{mission.action}<ArrowLeftIcon size={22} aria-hidden="true" /></Link><Link href={mission.secondaryHref} className={styles.textLink}>{mission.secondary}</Link></div></div>
          <figure className={styles.missionArt}><Image src={`/images/home/fanclub/${mission.image}.webp`} alt={mission.alt} width={mission.image === 2 ? 1463 : 1000} height={mission.image === 2 ? 1075 : 941} sizes="(max-width: 800px) 100vw, 48vw" /></figure>
        </section>;
      })}
    </section>

    <section id="programs" className={`${styles.section} ${styles.programs}`} aria-labelledby="programs-title">
      <div className={styles.heading}><p className={styles.eyebrow}>برنامه‌های پیش‌رو</p><h2 id="programs-title">دورهمی بعدی، یک قدم تازه</h2><p>برای هر برنامه، زمان و محل، ظرفیت، تجهیزات لازم، امکانات تأمین‌شده و شرایط حضور را همین‌جا معرفی می‌کنیم.</p></div>
      <div className={styles.programState}><CalendarBlankIcon size={40} aria-hidden="true" /><div><h3>برنامه‌ای برای ثبت‌نام منتشر نشده است</h3><p>علاقه‌مندی خودت را معرفی کن تا درباره شیوه همراهی و برنامه‌های آینده گفت‌وگو کنیم.</p></div><a href="#join" className={styles.secondary}>علاقه‌مند به همراهی هستم</a></div>
    </section>

    <section id="club" className={`${styles.section} ${styles.club}`} aria-labelledby="club-title">
      <div><p className={styles.eyebrow}><span className={styles.iconBubble}><UsersThreeIcon size={25} aria-hidden="true" /></span>باشگاه هواداران الی</p><h2 id="club-title">جای تو در جمع ما خالی‌ست</h2><p className={styles.lead}>کنار الی، تجربه بساز و در اتفاق‌های خوب همراه شو.</p><p className={styles.body}>با لباس‌های هماهنگ باشگاه و راهبری الی، در برنامه‌ها کنار هم خواهیم بود. می‌توانی وقت، مهارت یا پیشنهادت را با این جمع شریک شوی.</p><ul className={styles.benefits}><li><strong>دورهمی و تجربه مشترک</strong><span>آشنایی با همراهان و مشارکت در فعالیت‌های باشگاه</span></li><li><strong>یادگیری و خدمات اعضا</strong><span>کارگاه‌های اختصاصی، اولویت دورهمی‌ها و پیشنهادهای ویژه؛ با شرایط اعلام‌شده هر برنامه</span></li><li><strong>سهمی در انتخاب مسیر</strong><span>پیشنهاد ایده و معرفی نیازها و فرصت‌های همراهی</span></li></ul><a href="#join" className={styles.primary}>همراه باشگاه شو <ArrowLeftIcon size={24} aria-hidden="true" /></a></div>
      <figure className={styles.clubArt}><Image src="/images/home/fanclub/6.webp" alt="جمع ایستاده الی و اعضای باشگاه با لباس‌های فیروزه‌ای هماهنگ" width={1000} height={941} sizes="(max-width: 800px) 100vw, 50vw" /></figure>
      <ol className={styles.joinSteps}><li><span>۰۱</span><strong>خودت را معرفی کن</strong><p>شهر و علاقه‌مندی‌ات را بگو.</p></li><li><span>۰۲</span><strong>راه همراهی را انتخاب کن</strong><p>عضو، داوطلب، حامی یا کسب‌وکار محلی.</p></li><li><span>۰۳</span><strong>با شرایط برنامه همراه شو</strong><p>جزئیات هر فعالیت را پیش از حضور بخوان.</p></li></ol>
    </section>

    <section id="sponsors" className={`${styles.section} ${styles.sponsors}`} aria-labelledby="sponsors-title">
      <div className={styles.sponsorCopy}><p className={styles.eyebrow}>همراهی حامیان</p><h2 id="sponsors-title">هر حمایت، بخشی از مسیر را می‌سازد</h2><p className={styles.lead}>برای یک برنامه، یک نیاز مشخص را همراه شو.</p><p className={styles.body}>حمایت می‌تواند مالی، تجهیزاتی، خدماتی یا آموزشی باشد. پیش از همکاری، دامنه حمایت و برنامه مربوط مشخص می‌شود؛ نام و نوع همراهی حامی پس از قطعی‌شدن در معرفی همان برنامه قرار می‌گیرد.</p><div className={styles.actions}><Link href="?role=sponsor#join" className={styles.primary}>پیشنهاد حمایت دارم <ArrowLeftIcon size={24} aria-hidden="true" /></Link><a href="#reports" className={styles.textLink}>شیوه گزارش‌دهی</a></div></div>
      <figure className={styles.sponsorArt}><Image src="/images/home/fanclub/7.webp" alt="الی در گفت‌وگو با نماینده حامی، کنار میز تحویل تجهیزات و دو عضو باشگاه در حال آماده‌سازی اقلام" width={1536} height={1024} sizes="(max-width: 800px) 100vw, 50vw" /></figure>
      <div className={styles.supportTypes}>{[[HandshakeIcon, 'خدمات و رفت‌وآمد', 'حمل‌ونقل، پذیرایی و امکانات اجرای برنامه'], [BackpackIcon, 'لباس و تجهیزات', 'لباس باشگاه، دستکش، ماسک و ابزار پاکسازی'], [PlantIcon, 'نهال و مراقبت', 'تأمین نهال مناسب، آبیاری و نگهداری'], [BookOpenIcon, 'یادگیری و مهارت', 'تبلت، لوازم‌التحریر و آموزش']].map(([Icon, title, body]) => { const SupportIcon = Icon as typeof HandshakeIcon; return <article key={String(title)}><SupportIcon size={30} aria-hidden="true" /><div><h3>{String(title)}</h3><p>{String(body)}</p></div></article>; })}</div>
    </section>

    <section id="reports" className={`${styles.section} ${styles.reports}`} aria-labelledby="reports-title">
      <div className={styles.heading}><p className={styles.eyebrow}>شفافیت و گزارش‌ها</p><h2 id="reports-title">اعتماد، با گزارش روشن ادامه پیدا می‌کند</h2><p>برای هر پویش، مسیر حمایت از هدف اولیه تا خرید و تحویل، قابل پیگیری خواهد بود.</p></div>
      <dl className={styles.reportFlow}><div><dt>هدف و دریافت‌ها</dt><dd>نیاز برنامه، شیوه حمایت و منابع دریافت‌شده</dd></div><div><dt>خرید و هزینه‌ها</dt><dd>اقلام تهیه‌شده، هزینه‌ها و اسناد مرتبط</dd></div><div><dt>تحویل و نتیجه</dt><dd>وضعیت تحویل، نتیجه فعالیت و موارد نیازمند پیگیری</dd></div></dl>
      <div className={styles.reportState}><FileTextIcon size={28} aria-hidden="true" /><p>هنوز گزارشی برای نمایش منتشر نشده است. گزارش هر برنامه پس از آغاز اجرا در همین بخش قرار می‌گیرد.</p></div><Link href="/fa/contact" className={styles.reportLink}>پرسش درباره گزارش‌ها <ArrowLeftIcon size={21} aria-hidden="true" /></Link>
    </section>

    <section id="stories" className={`${styles.section} ${styles.stories}`} aria-labelledby="stories-title"><CameraIcon size={38} aria-hidden="true" /><div><p className={styles.eyebrow}>روایت‌های میدانی</p><h2 id="stories-title">قصه هر برنامه، از دل همان روز</h2><p>عکس‌های واقعی، روایت همراهان و نتیجه برنامه‌های برگزارشده را اینجا کنار هم می‌بینیم. هنوز روایتی برای نمایش منتشر نشده است.</p></div><a href="#programs" className={styles.textLink}>دیدن برنامه‌های پیش‌رو</a></section>

    <section id="faq" className={`${styles.section} ${styles.faq}`} aria-labelledby="faq-title"><div className={styles.heading}><p className={styles.eyebrow}>پیش از همراهی</p><h2 id="faq-title">شاید سؤال تو هم باشد</h2><Link href="/fa/contact" className={styles.textLink}>پرسش دیگری داری؟</Link></div><div className={styles.faqItems}>{responsibilityFaqs.map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></section>

    <section id="join" className={`${styles.section} ${styles.join}`} aria-labelledby="join-title"><div className={styles.joinCopy}><p className={styles.eyebrow}>ادامه مسیر با تو</p><h2 id="join-title">تو چطور<br />همراه می‌شوی؟</h2><p className={styles.lead}>یک علاقه‌مندی، یک مهارت یا یک پیشنهاد؛ از همین‌جا شروع کنیم.</p><p className={styles.body}>نوع همراهی و حوزه موردعلاقه‌ات را انتخاب کن. برای گفت‌وگو درباره عضویت، داوطلبی، حمایت یا کسب‌وکارت، درخواستت را آماده کن.</p><Link href="/fa/contact" className={styles.textLink}>گفت‌وگوی مستقیم با تراولی</Link></div><Participation key={role} initialRole={role} emailHref={emailHref} /></section>
    <nav className={styles.closing} aria-label="ادامه مسیر در تراولی"><Link href="/fa">بازگشت به هوم</Link><Link href="/fa/about-eli">آشنایی با الی</Link><Link href="/fa/contact">ارتباط با تراولی</Link></nav>
  </main>;
}
