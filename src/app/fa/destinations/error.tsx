'use client';
export default function Error({reset}:{reset:()=>void}){return <main className="destinations-page"><h1>دریافت مقاصد انجام نشد</h1><p>اطلاعات موقتاً در دسترس نیست؛ این وضعیت به معنی نبود محتوا نیست.</p><button className="button-primary" onClick={reset}>تلاش دوباره</button></main>;}
