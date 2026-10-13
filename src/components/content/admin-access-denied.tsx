import Link from 'next/link';
export function AdminAccessDenied() {
  return <main className="mx-auto max-w-5xl px-6 py-12"><h1 className="text-3xl font-bold">دسترسی مجاز نیست</h1><p className="mt-5 leading-8">مدیریت این بخش فقط برای مدیر سایت در دسترس است.</p><Link href="/fa" className="mt-5 inline-block font-bold underline">بازگشت به تراولی</Link></main>;
}
