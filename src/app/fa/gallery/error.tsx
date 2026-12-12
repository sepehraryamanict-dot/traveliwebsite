'use client';
import Link from 'next/link';
export default function GalleryError({ retry }: { retry: () => void }) {
  return <main id="main" className="mx-auto max-w-5xl px-6 py-16"><h1 className="text-3xl font-bold">دریافت گالری ممکن نشد</h1><p role="alert" className="my-6 leading-9">تصاویر موقتاً در دسترس نیستند. دوباره تلاش کنید.</p><button type="button" onClick={retry} className="button-primary">تلاش دوباره</button><Link href="/fa/gallery" className="mr-6 underline">بازگشت به گالری</Link></main>;
}
