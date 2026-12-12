import Link from 'next/link';
import Image from 'next/image';

export function SouvenirDiscoverySections({destinations}:{destinations:[string,string][]}) {
  return <>
    <section className="souvenir-discovery souvenir-container" aria-labelledby="souvenir-cities-title">
      <div className="souvenir-section-heading"><div><p>از مبدأ تا یادگار</p><h2 id="souvenir-cities-title">هر شهر، یک یادگار</h2></div><Link href="/fa/destinations">کشف مقصدها</Link></div>
      <div className="souvenir-city-grid souvenir-city-illustrated">{[['isfahan','اصفهان','میناکاری و قلم‌زنی'],['yazd','یزد','باقلوا، قطاب و سفال میبد'],['shiraz','شیراز','خاتم‌کاری و هنرهای چوبی'],['kerman','کرمان','پته‌دوزی و دست‌بافته‌ها']].map(([slug,name,craft])=>{const published=destinations.find(([,title])=>title===name);return <Link className={`souvenir-city-card souvenir-city-card--${slug}`} key={slug} href={published?`/fa/souvenirs?destination=${encodeURIComponent(published[0])}#souvenir-catalog`:'/fa/destinations'}><div><h3>{name}</h3><p>{craft}</p><small>{published?'کشف سوغات شهر':'کشف مقصد'}</small></div><Image src={`/images/souvenirs/city-${slug}${slug==='yazd'?'-sweets':''}.webp`} alt={`تصویر ایزومتریک معماری و سوغات ${name}`} width={512} height={512}/><span className="souvenir-city-arrow" aria-hidden="true">←</span></Link>})}</div>
    </section>
    <section id="souvenir-artisan" className="souvenir-artisan souvenir-container" aria-labelledby="souvenir-artisan-title">
      <div className="souvenir-artisan-placeholder"><span>روایت یک کارگاه</span><strong>هنر، از اینجا<br/>آغاز می‌شود.</strong><p>تصویر و نام هنرمند به‌زودی</p></div>
      <div><p className="souvenir-section-kicker">آشنایی با سازنده</p><h2 id="souvenir-artisan-title">پشت هر اثر، یک دست</h2><p>هر دست‌سازه، حاصل زمان، مهارت و نگاه یک هنرمند است. اینجا با آدم‌ها، کارگاه‌ها و شیوهٔ ساخت آثار آشنا می‌شویم.</p><dl><div><dt>هنرمند و کارگاه</dt><dd>در حال آماده‌سازی</dd></div><div><dt>شهر و شیوهٔ ساخت</dt><dd>پس از تکمیل معرفی منتشر می‌شود</dd></div></dl><span className="souvenir-coming">نخستین روایت به‌زودی</span></div>
    </section>
    <section className="souvenir-gift-guide souvenir-container" aria-labelledby="souvenir-gift-title"><div className="souvenir-section-heading"><div><p>یک انتخاب با فکر</p><h2 id="souvenir-gift-title">هدیه‌ای برای…</h2></div><span className="souvenir-coming">پیشنهادهای اختصاصی به‌زودی</span></div><div className="souvenir-gift-grid">{[['یک یادگاری کوچک','چیزی کوچک، با قصه‌ای ماندگار'],['میزبان شما','نشانی از قدردانی و همراهی'],['یک مناسبت ویژه','هدیه‌ای برای روزهای به‌یادماندنی']].map(([title,body])=><article key={title}><h3>{title}</h3><p>{body}</p><span>انتخاب محصولات در حال آماده‌سازی</span></article>)}</div><div className="souvenir-gift-bottom"><p>راهنمای انتخاب بر اساس مخاطب، مناسبت و بودجه با تکمیل اطلاعات محصولات فعال می‌شود.</p><Link href="/fa/souvenirs?category=gifts#souvenir-catalog">دیدن مجموعهٔ هدیه و یادگاری</Link></div></section>
  </>;
}
