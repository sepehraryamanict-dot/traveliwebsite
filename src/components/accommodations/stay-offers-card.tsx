import Image from 'next/image';
import Link from 'next/link';

export function StayOffersCard() {
  return (
    <section id="stays-offers" className="stay-spa-section" aria-labelledby="stay-offers-title">
      <div className="stay-spa-card">
        <Image
          src="/images/stays/eli-offers-approved.webp"
          alt="تصویر مفهومی الی با چمدان و کلید اتاق در لابی بوتیک‌هتل ایرانی، کنار دیوار سورمه‌ای و چراغ برنجی"
          width={2172}
          height={724}
          sizes="(max-width: 700px) calc(100vw - 40px), (max-width: 1320px) calc(100vw - 72px), 1248px"
          className="stay-spa-artwork"
        />
        <div className="stay-spa-wall-copy stay-offers-copy">
          <p className="stay-spa-label">پیشنهادهای ویژهٔ اقامت</p>
          <h2 id="stay-offers-title">فرصتی برای بیشتر ماندن</h2>
          <p className="stay-spa-subtitle">گاهی سفر، یک شب بیشتر می‌خواهد</p>
        </div>
      </div>
      <div className="stay-pool-actions">
        <Link href="/fa/stays#stays-catalog" className="stay-inline-link">دیدن اقامتگاه‌ها</Link>
        <p className="stay-spa-image-note">تصویر مفهومی ساخته‌شده با هوش مصنوعی</p>
      </div>
      <p className="stay-section-note">پیشنهاد ویژهٔ فعالی هنوز منتشر نشده است؛ شرایط و بازهٔ هر پیشنهاد پس از تأیید در این بخش معرفی می‌شود.</p>
    </section>
  );
}
