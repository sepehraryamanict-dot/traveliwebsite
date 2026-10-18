'use client';
import Link from 'next/link';
export default function ErrorPage({ reset }: { reset: () => void }) { return <main id="main" className="stay-container py-16"><h1 className="text-3xl font-bold">دریافت اطلاعات ممکن نشد</h1><p className="my-6">اطلاعات اقامتگاه‌ها موقتاً در دسترس نیست. دوباره تلاش کنید.</p><button className="button-primary" onClick={reset}>تلاش دوباره</button><Link className="mr-6 underline" href="/fa">بازگشت به خانه</Link></main>; }
