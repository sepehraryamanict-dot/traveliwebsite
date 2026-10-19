import Image from 'next/image';
import Link from 'next/link';
export function GalleryHero() {
  return <section className="panoramic-hero gallery-panoramic" aria-labelledby="gallery-title"><div className="store-hero-visual"><Image src="/images/home/hero-gallery.webp" alt="چشم‌انداز مفهومی سفر؛ تصویر موقت گالری" fill sizes="100vw" preload /><span className="store-image-caption">تصویر موقت؛ مفهومی</span></div><div className="panoramic-shade" aria-hidden="true" /><div className="store-container panoramic-gallery-copy"><p className="store-eyebrow">از دریچهٔ تصویر</p><h1 id="gallery-title">گالری سفر</h1><p className="store-hero-copy">روایت‌های تصویری سفر را کشف کنید؛ پیش‌نمایش‌ها را ببینید و برای دسترسی بیشتر، طرح مناسب خود را انتخاب کنید.</p><div className="store-hero-actions"><a className="store-primary-link" href="#gallery-catalog">مشاهده عکس‌ها</a><Link href="/fa/plans" className="store-guide-link">مشاهده پلن‌ها</Link></div></div></section>;
}
