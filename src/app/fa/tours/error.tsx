'use client';
export default function TourError({reset}:{reset:()=>void}){return <main className="tour-container py-16"><h1 className="text-3xl font-bold">دریافت برنامه‌ها انجام نشد</h1><p className="my-6">این خطا به معنی نبود برنامه نیست؛ دوباره تلاش کنید.</p><button onClick={reset} className="button-primary">تلاش دوباره</button></main>;}
