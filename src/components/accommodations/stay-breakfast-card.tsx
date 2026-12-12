import Image from 'next/image';
import Link from 'next/link';

export function StayBreakfastCard() {
  return (
    <section id="stays-breakfast" className="stay-spa-section stay-breakfast-section" aria-labelledby="stay-breakfast-title">
      <div className="stay-spa-card">
        <Image
          src="/images/stays/eli-breakfast-approved.webp"
          alt="تصویر مفهومی الی کنار سفره صبحانه ایرانی در حیاط بوتیک‌هتل، با دیوار سورمه‌ای و گلدان آویز"
          width={2172}
          height={724}
          sizes="(max-width: 700px) calc(100vw - 40px), (max-width: 1320px) calc(100vw - 72px), 1248px"
          className="stay-spa-artwork"
        />
        <div className="stay-spa-wall-copy stay-breakfast-copy">
          <p className="stay-spa-label">صبحانه و طعم‌های محلی</p>
          <h2 id="stay-breakfast-title">صبح را آهسته شروع کن</h2>
          <p className="stay-spa-subtitle">صبحانه‌های محلی، در حیاط‌هایی برای ماندن</p>
        </div>
      </div>
      <div className="stay-pool-actions">
        <Link href="/fa/stays?amenity=BREAKFAST#stays-catalog" className="stay-inline-link">کشف اقامت‌های خوش‌طعم</Link>
        <p className="stay-spa-image-note">تصویر مفهومی ساخته‌شده با هوش مصنوعی</p>
      </div>
      <details className="stay-spa-guide stay-pool-guide">
        <summary>پیش از انتخاب صبحانه بخوانید</summary>
        <p>پیش از انتخاب، ساعت سرو، منوی صبحانه و رایگان یا جداگانه بودن هزینه آن را از ارائه‌دهنده بررسی کنید. نیازهای غذایی را از قبل هماهنگ کنید. فهرست فقط اقامتگاه‌هایی را نشان می‌دهد که امکان صبحانه برای آن‌ها ثبت شده است.</p>
      </details>
    </section>
  );
}
