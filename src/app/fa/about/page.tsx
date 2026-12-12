import Image from 'next/image';
import Link from 'next/link';
import { pageMetadata } from '../../../modules/seo/metadata';
import styles from './page.module.css';

export const metadata = {
  ...pageMetadata('/fa/about', 'درباره تراولی'),
  description: 'با جهان تراولی، نگاه ما به سفر و مسیر انتخاب آگاهانه آشنا شوید.',
  robots: { index: false, follow: true },
};

export default function AboutTraveli() {
  return <main id="main" className={styles.page}>
    <section className={styles.hero} aria-labelledby="about-title">
      <div className={styles.copy}>
        <nav className={styles.breadcrumb} aria-label="مسیر صفحه"><Link href="/fa">تراولی</Link><span aria-hidden="true">/</span><span aria-current="page">درباره تراولی</span></nav>
        <p className={styles.eyebrow}>جهان تراولی</p>
        <h1 id="about-title">سفر، با نگاهی<br />نزدیک‌تر</h1>
        <p className={styles.lead}>به مقصدها، به آدم‌ها، به انتخاب‌هایمان.</p>
        <p className={styles.body}>تراولی جایی برای نزدیک‌تر شدن به جهان سفر است؛ از روایت و تصویر تا شناخت اقامتگاه‌ها، تجربه‌ها و چیزهایی که همراه مسیر می‌شوند.</p>
        <p className={styles.body}>می‌خواهیم شناخت بیشتر، به انتخاب آگاهانه‌تر و ارتباط محترمانه‌تر با طبیعت و مردم مقصد کمک کند.</p>
        <div className={styles.actions}><Link className={styles.primary} href="/fa/journeys">روایت‌های سفر را ببینید</Link><Link className={styles.secondary} href="/fa/choosing-guide">روش انتخاب و ارزیابی</Link></div>
        <div className={styles.responsibility}>
          <p>همراهی ما با طبیعت</p>
          <div><Link href="/fa/social-responsibility#tree-planting">درختکاری و مراقبت از نهال</Link><Link href="/fa/social-responsibility#nature-cleanup">جمع‌آوری زباله و پاکسازی طبیعت</Link></div>
        </div>
      </div>
      <figure className={styles.visual}>
        <div className={styles.image}><Image src="/images/about/eli-underwater-hero-v7.webp" alt="تصویرسازی الی با موهای صورتی پاستیلی و لباس سفید در آب فیروزه‌ای؛ دستش به‌سوی ماهی رنگی نزدیک دوربین دراز شده و لاک‌پشت و عروس دریایی در اطراف او دیده می‌شوند" fill sizes="(max-width: 800px) 100vw, (max-width: 1467px) 44vw, 620px" priority /></div>
        <figcaption><span>نگاه تراولی به سفر</span><span>فرصتی برای دیدن، شناختن و همراه شدن</span></figcaption>
      </figure>
    </section>
    <nav className={styles.pageNav} aria-label="در این صفحه">
      <span>در این صفحه</span><a href="#our-perspective">نگاه ما</a><a href="#traveli-paths">مسیرهای تراولی</a><a href="#our-selection">انتخاب و ارزیابی</a><a href="#our-trust">شفافیت و حقوق شما</a><a href="#our-responsibility">مسئولیت اجتماعی</a><a href="#meet-eli">درباره الی</a>
    </nav>
    <section id="our-perspective" className={styles.story} aria-labelledby="perspective-title">
      <div className={styles.storyCopy}>
        <p className={styles.eyebrow}>نگاه ما</p>
        <h2 id="perspective-title">از دیدن یک مقصد<br />تا فهمیدن آن</h2>
        <p>یک مقصد فقط منظره‌هایش نیست. آدم‌ها، شیوه زندگی، خوراک، دست‌ساخته‌ها و تجربه‌های روزمره هم بخشی از آن‌اند.</p>
        <p>تراولی می‌خواهد برای این لایه‌های سفر جا باز کند؛ برای شنیدن داستان یک میزبان، شناختن سازنده یک دست‌ساخته و دیدن جزئیاتی که در عبورهای سریع گم می‌شوند.</p>
        <p>در کنار الهام‌گرفتن، به اطلاعاتی نیاز داریم که برای تصمیم‌گرفتن به کار بیاید؛ تا بدانیم چه چیزی با نیاز ما سازگار است و حضورمان چه اثری بر مقصد می‌گذارد.</p>
      </div>
      <figure className={`${styles.pendingPhoto} ${styles.workshopFigure}`}>
        <div className={styles.workshopFrame}>
          <div className={styles.workshopPhoto}><Image src="/images/about/eli-traditional-tailoring-v2.webp" alt="تصویرسازی الی در کارگاه لباس سنتی؛ خیاط هنرمند لباس فیروزه‌ای و طلایی او را کنار آینه مرتب می‌کند" width={1448} height={1086} sizes="(max-width: 800px) 100vw, (max-width: 1467px) 46vw, 660px" /></div>
          <Link className={styles.artisanButton} href="/fa/souvenirs">هنر و دست‌ساخته‌های محلی</Link>
        </div>
      </figure>
    </section>
    <section id="traveli-paths" className={styles.section} aria-labelledby="paths-title">
      <div className={styles.sectionHeading}><p className={styles.eyebrow}>در جهان تراولی</p><h2 id="paths-title">چند مسیر برای نزدیک‌تر شدن به سفر</h2><p>گاهی با یک روایت شروع می‌کنیم، گاهی با انتخاب یک مقصد یا چیزی که همراه مسیرمان می‌شود.</p></div>
      <div className={styles.paths}>
        <article><h3>دیدن و شناختن</h3><p>روایت‌ها، تصاویر و راهنماهایی برای آشنایی با مقصدها و جزئیات زندگی در آن‌ها؛ فرصتی برای دیدن فراتر از قاب‌های آشنا.</p><Link href="/fa/journeys">روایت‌های سفر</Link></article>
        <article><h3>تجربه و همراهی</h3><p>آشنایی با اقامتگاه‌ها و برنامه‌های سفر؛ با توجه به شرایط هر پیشنهاد و آنچه برای انتخاب یک تجربه لازم است بدانیم.</p><div className={styles.pathLinks}><Link href="/fa/stays">شناخت اقامتگاه‌ها</Link><Link href="/fa/tours">تور و رویداد</Link></div></article>
        <article><h3>انتخاب و همراه‌بردن</h3><p>از تجهیزات کاربردی تا سوغات و دست‌ساخته‌ها؛ انتخاب‌هایی که کاربرد، ویژگی‌ها و داستان پشت آن‌ها اهمیت دارد.</p><div className={styles.pathLinks}><Link href="/fa/souvenirs">سوغات و دست‌ساخته‌ها</Link><Link href="/fa/travel-shop">تجهیزات سفر</Link></div></article>
      </div>
    </section>
    <section id="our-selection" className={`${styles.section} ${styles.selection}`} aria-labelledby="selection-title">
      <div className={styles.sectionHeading}><p className={styles.eyebrow}>انتخاب آگاهانه</p><h2 id="selection-title">پشت هر پیشنهاد، چه چیزی قرار دارد؟</h2><p>نام و قیمت، تمام ماجرا نیست. کاربرد، شرایط استفاده و منبع اطلاعات هم مهم‌اند. برای انتخاب بهتر، این سه صدا را جدا از هم بخوانید.</p></div>
      <dl className={styles.sources}>
        <div><dt>اطلاعات ارائه‌دهنده</dt><dd>مشخصات و شرایطی که فروشنده، میزبان یا برگزارکننده اعلام کرده است؛ با توجه به دامنه تأیید اطلاعات.</dd></div>
        <div><dt>تجربه کاربران</dt><dd>نظرهای ثبت‌شده، همراه با تعداد نظرها و وضعیت تأیید تجربه. یک امتیاز بالا با تعداد نظر کم، تصویر کاملی از کیفیت نمی‌دهد.</dd></div>
        <div><dt>ارزیابی الی</dt><dd>هرجا بررسی الی منتشر شده باشد، معیارها، دامنه بررسی و شواهد همان ارزیابی ملاک است؛ متناسب با کاربرد محصول یا خدمت.</dd></div>
      </dl>
      <p className={styles.selectionNote}>حضور در تراولی، به‌تنهایی به معنی تجربه شخصی یا تأیید الی نیست. امتیاز کاربران، ارزیابی الی و عملکرد ارائه‌دهنده هم هرکدام معنای جداگانه‌ای دارند.</p>
      <Link className={styles.secondary} href="/fa/choosing-guide">معیارهای ارزیابی، امتیازها و معنای نشان‌ها</Link>
      <div className={styles.ranking}>
        <h3>امتیاز محصول، عملکرد ارائه‌دهنده و ترتیب نمایش</h3>
        <p>کیفیت یک محصول با کیفیت اجرای تعهدات فروشنده یا میزبان یکسان نیست. برای شناخت ارائه‌دهنده، اطلاعاتی مثل تطابق با معرفی، پاسخ‌گویی و تجربه اجرای سفارش اهمیت دارد؛ امتیاز یک محصول را به همه فعالیت‌های او تعمیم ندهید.</p>
        <p>جایگاه یک گزینه در فهرست هم به‌تنهایی نشانه کیفیت بالاتر نیست؛ به شیوه مرتب‌سازی و توضیح همان فهرست توجه کنید. عنوان «برترین» زمانی قابل مقایسه است که دسته، بازه زمانی و مبنای انتخاب آن روشن باشد.</p>
        <Link className={styles.secondary} href="/fa/choosing-guide#customer-rating">راهنمای خواندن امتیازها و رتبه‌ها</Link>
      </div>
    </section>
    <section id="our-trust" className={styles.section} aria-labelledby="trust-title">
      <div className={styles.sectionHeading}><p className={styles.eyebrow}>شفافیت</p><h2 id="trust-title">اعتماد، با توضیح روشن شکل می‌گیرد</h2><p>برای خواندن یک معرفی یا بررسی، دانستن این جزئیات به اندازه نتیجه آن اهمیت دارد.</p></div>
      <div className={styles.trustGrid}>
        <article><h3>چه چیزی بررسی شده؟</h3><p>دامنه و زمان بررسی مهم است. تجربه یک محصول یا اقامت در یک زمان مشخص را نمی‌توان به همه محصولات یا همه زمان‌ها تعمیم داد.</p></article>
        <article><h3>چه رابطه‌ای وجود دارد؟</h3><p>حمایت مالی، محصول هدیه یا میزبانی رایگانِ مرتبط باید در توضیح همان ارزیابی روشن شود. نبود توضیح، به معنی نبود همکاری نیست.</p></article>
        <article><h3>چه چیزی هنوز نمی‌دانیم؟</h3><p>ارزیابی‌نشده به معنی ضعیف نیست. نبود داده یا تجربه کافی، باید از نتیجه منفی و امتیاز پایین قابل تشخیص باشد.</p></article>
        <article><h3>چطور می‌توان اصلاح کرد؟</h3><p>اگر اطلاعاتی نادرست یا تجربه‌ای نیازمند پیگیری دیدید، نشانی صفحه و توضیح موضوع را از مسیر ارتباط برای ما بفرستید.</p><Link href="/fa/contact">گزارش یا پیشنهاد اصلاح</Link></article>
      </div>
      <div className={styles.rights}>
        <h3>پیش از انتخاب، شرایط را بشناسید</h3>
        <p>در صفحه هر محصول یا برنامه، مشخصات، هویت ارائه‌دهنده و شرایط اعلام‌شده را بخوانید. پیش از پرداخت، درباره مواردی مثل تحویل، لغو، بازگشت یا مسئول اجرای خدمت ابهامی نگذارید؛ شرایط یک کالا را به تور یا اقامت تعمیم ندهید.</p>
        <div className={styles.pathLinks}><Link href="/fa/contact">پرسش درباره شرایط و پیگیری مشکل</Link><Link href="/fa/account/privacy">مدیریت حریم خصوصی حساب — با ورود</Link><Link href="/fa/choosing-guide#trust">شفافیت نظرها و همکاری‌های تجاری</Link></div>
      </div>
    </section>
    <section id="our-responsibility" className={`${styles.section} ${styles.care}`} aria-labelledby="care-title">
      <div className={styles.sectionHeading}><p className={styles.eyebrow}>مسئولیت در سفر</p><h2 id="care-title">مقصد، خانه کسی است</h2><p>جایی که برای ما مقصد سفر است، برای دیگران خانه و محل زندگی است. احترام به طبیعت، فرهنگ و حریم خصوصی، بخشی از نگاهی است که می‌خواهیم در روایت‌ها و انتخاب‌هایمان دنبال کنیم.</p></div>
      <div className={styles.careTopics}>
        <article><h3>درختکاری، همراه با مراقبت</h3><p>کاشت نهال با انتخاب گونه مناسب آغاز می‌شود و با آبیاری و پیگیری رشد ادامه پیدا می‌کند.</p><Link href="/fa/social-responsibility#tree-planting">درختکاری و مراقبت از نهال</Link></article>
        <article><h3>طبیعت پاک، همراهی مسئولانه</h3><p>کم‌کردن پسماند، جمع‌آوری زباله و تحویل درست آن، بخش‌های به‌هم‌پیوسته مراقبت از طبیعت‌اند.</p><Link href="/fa/social-responsibility#nature-cleanup">جمع‌آوری زباله و پاکسازی طبیعت</Link></article>
        <article><h3>احترام به زندگی محلی</h3><p>رضایت در تصویربرداری، شناخت منشأ دست‌ساخته‌ها و توجه به نقش میزبان و سازنده، به دیدن منصفانه‌تر مقصد کمک می‌کند.</p><Link href="/fa/social-responsibility#local-community">احترام به جامعه و فرهنگ محلی</Link></article>
      </div>
    </section>
    <section id="meet-eli" className={styles.eli} aria-labelledby="eli-title">
      <figure className={styles.eliPortrait}><Image src="/images/about/eli-real-portrait-v1.webp" alt="پرتره واقعی الی با کلاه قرمز در مسیر جنگلی" fill sizes="(max-width: 800px) 90vw, 360px" /></figure>
      <div className={styles.storyCopy}><p className={styles.eyebrow}>آشنایی نزدیک‌تر</p><h2 id="eli-title">الی؛ نگاه پشت تراولی</h2><p>برای شناخت جهان تراولی، می‌توانید با الی و نگاه او به سفر آشنا شوید؛ با داستان‌ها، تجربه‌ها و دیدگاهی که در روایت‌ها و انتخاب‌های این جهان حضور دارد.</p><Link className={styles.secondary} href="/fa/about-eli">داستان الی را بخوانید</Link></div>
    </section>
    <section className={styles.closing} aria-labelledby="continue-title"><h2 id="continue-title">از کدام مسیر همراه می‌شوید؟</h2><p>یک روایت برای شروع، یک انتخاب برای مسیر، یا گفت‌وگویی برای آشنایی بیشتر.</p><div className={styles.actions}><Link className={styles.primary} href="/fa/journeys">روایت‌های سفر را ببینید</Link><Link className={styles.secondary} href="/fa/contact">با تراولی در ارتباط باشید</Link></div><p className={styles.collaboration}>میزبان، هنرمند یا ارائه‌دهنده خدمات سفر هستید؟ <Link href="/fa/contact">برای پیشنهاد همکاری در ارتباط باشید.</Link></p></section>
  </main>;
}
