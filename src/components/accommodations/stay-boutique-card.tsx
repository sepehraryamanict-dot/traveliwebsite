import Image from 'next/image';
import Link from 'next/link';

export function StayBoutiqueCard() {
  return (
    <section id="stays-boutique" className="stay-spa-section" aria-labelledby="stay-boutique-title">
      <div className="stay-spa-card">
        <Image
          src="/images/stays/eli-boutique-approved.webp"
          alt="تصویر مفهومی الی در اتاق بوتیک‌هتل ایرانی با ارسی رنگی رو به حیاط و دیوار سورمه‌ای با چراغ برنجی"
          width={2172}
          height={724}
          sizes="(max-width: 700px) calc(100vw - 40px), (max-width: 1320px) calc(100vw - 72px), 1248px"
          className="stay-spa-artwork"
        />
        <div className="stay-spa-wall-copy stay-boutique-copy">
          <p className="stay-spa-label">اقامت در بوتیک‌هتل</p>
          <h2 id="stay-boutique-title">یک شب در دل قصه</h2>
          <p className="stay-spa-subtitle">پشت هر ارسی، روایتی برای ماندن</p>
        </div>
      </div>
      <div className="stay-pool-actions">
        <Link href="/fa/stays?type=BOUTIQUE_HOTEL#stays-catalog" className="stay-inline-link">کشف بوتیک‌هتل‌ها</Link>
        <p className="stay-spa-image-note">تصویر مفهومی ساخته‌شده با هوش مصنوعی</p>
      </div>
    </section>
  );
}
