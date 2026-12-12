import Image from 'next/image';
export function TourHero(){return <section className="tour-frozen-hero" aria-labelledby="tour-title">
 <h1 id="tour-title" className="sr-only">تور و رویداد</h1>
 <a href="#tour-discover" aria-label="کشف برنامه‌ها؛ سفر بعدی‌ات از اینجا شروع می‌شود" className="tour-frozen-link">
 <Image src="/images/tours/hero-frozen-2026-12-02.png" alt="الی با کوله سفر در چشم‌اندازی فانتزی از طبیعت، مقصدهای جهان و فستیوال؛ تور و رویداد، سفر بعدی‌ات از اینجا شروع می‌شود" width={1671} height={941} sizes="100vw" preload unoptimized/>
 </a>
 <a href="#tour-discover" className="tour-mobile-discover">کشف برنامه‌ها</a>
 </section>;}
