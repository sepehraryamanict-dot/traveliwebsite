import Image from 'next/image';

/** Approved spa artwork; copy stays selectable HTML, positioned beneath the wall light. */
export function StaySpaCard() {
  return (
    <section id="stays-services" className="stay-spa-section" aria-labelledby="stay-spa-title">
      <div className="stay-spa-card">
        <Image
          src="/images/stays/eli-spa-approved.webp"
          alt="تصویر مفهومی الی در اسپای بوتیک‌هتل ایرانی، کنار دیوار سورمه‌ای با چراغ برنجی و حاشیه کاشی"
          width={2172}
          height={724}
          sizes="(max-width: 700px) calc(100vw - 40px), (max-width: 1320px) calc(100vw - 72px), 1248px"
          className="stay-spa-artwork"
        />
        <div className="stay-spa-wall-copy">
          <p className="stay-spa-label">اسپا و تندرستی</p>
          <h2 id="stay-spa-title">مکثی برای خودت</h2>
          <p className="stay-spa-subtitle">آرامش، بخشی از سفر است.</p>
        </div>
      </div>
      <div className="stay-spa-caption-row">
        <details className="stay-spa-guide">
          <summary>پیش از انتخاب خدمات اسپا بخوانید</summary>
          <p>ماساژ، سونا، حمام و خدمات اسپا در هر اقامتگاه متفاوت‌اند. پیش از انتخاب، نوع خدمات، هزینه جداگانه یا شمول در اقامت، زمان استفاده و نیاز به هماهنگی را از ارائه‌دهنده بپرسید.</p>
        </details>
        <p className="stay-spa-image-note">تصویر مفهومی ساخته‌شده با هوش مصنوعی</p>
      </div>
    </section>
  );
}
