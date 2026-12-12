import Image from 'next/image';
import Link from 'next/link';

export function StayFestivalCard() {
  return (
    <section id="stays-festival" className="stay-spa-section" aria-labelledby="stay-festival-title">
      <div className="stay-spa-card">
        <Image
          src="/images/stays/eli-festival-approved.webp"
          alt="تصویرسازی الی با کلید طلایی در کنار معماری ایرانی، قوس‌های فیروزه‌ای و قاب طلایی جشنواره"
          width={2172}
          height={724}
          sizes="(max-width: 700px) calc(100vw - 40px), (max-width: 1320px) calc(100vw - 72px), 1248px"
          className="stay-spa-artwork"
        />
        <div className="stay-festival-copy">
          <p className="stay-festival-label">حال‌وهوای یک سفر متفاوت</p>
          <h2 id="stay-festival-title">جشنوارهٔ اقامت</h2>
          <p className="stay-festival-subtitle">بهانه‌ای برای باهم ماندن</p>
        </div>
      </div>
      <div className="stay-pool-actions">
        <Link href="/fa/stays#stays-catalog" className="stay-inline-link">کشف اقامتگاه‌ها</Link>
        <p className="stay-spa-image-note">تصویرسازی مفهومی ساخته‌شده با هوش مصنوعی</p>
      </div>
      <p className="stay-section-note">جشنوارهٔ فعالی هنوز منتشر نشده است؛ برنامه و شرایط شرکت پس از تأیید در این بخش معرفی می‌شود.</p>
    </section>
  );
}
