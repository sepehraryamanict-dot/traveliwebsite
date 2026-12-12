import Image from 'next/image';
import Link from 'next/link';

export function StayPoolCard() {
  return (
    <section id="stays-pool" className="stay-spa-section stay-pool-section" aria-labelledby="stay-pool-title">
      <div className="stay-spa-card">
        <Image
          src="/images/stays/eli-pool-approved.webp"
          alt="تصویر مفهومی الی روی تخت استراحت کنار استخر هتل ایرانی در ساعت آبی"
          width={2172}
          height={724}
          sizes="(max-width: 700px) calc(100vw - 40px), (max-width: 1320px) calc(100vw - 72px), 1248px"
          className="stay-spa-artwork"
        />
        <div className="stay-spa-wall-copy stay-pool-copy">
          <p className="stay-spa-label">استخر و آب‌تنی</p>
          <h2 id="stay-pool-title">چند ساعت کنار آب</h2>
          <p className="stay-spa-subtitle">برای یک مکث خنک در سفر</p>
        </div>
      </div>
      <div className="stay-pool-actions">
        <Link href="/fa/stays?amenity=POOL#stays-catalog" className="stay-inline-link">دیدن اقامتگاه‌های استخردار</Link>
        <p className="stay-spa-image-note">تصویر مفهومی ساخته‌شده با هوش مصنوعی</p>
      </div>
      <details className="stay-spa-guide stay-pool-guide">
        <summary>پیش از استفاده از استخر بخوانید</summary>
        <p>حوض تزئینی با استخر قابل شنا متفاوت است. پیش از انتخاب، سرپوشیده یا روباز بودن، ساعت استفاده، محدودیت‌ها و هزینه احتمالی را از ارائه‌دهنده بررسی کنید. فهرست فقط اقامتگاه‌هایی را نشان می‌دهد که امکان استخر برای آن‌ها ثبت شده است.</p>
      </details>
    </section>
  );
}
