import Link from 'next/link';
export function PublicFooter() {
  return <footer className="mt-12 border-t border-line bg-surface"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-9"><div><Link href="/fa" className="text-xl font-bold tracking-widest">TRAVELI</Link><p className="mt-3 text-sm text-muted">روایت‌های سفر، تصویرها و کشف</p></div><nav aria-label="پیوندهای تراولی" className="flex flex-wrap gap-4"><Link href="/fa/about-eli" className="rounded-xl px-4 py-3 font-bold hover:bg-primary/20">درباره الی</Link><Link href="/fa/contact" className="rounded-xl px-4 py-3 font-bold hover:bg-primary/20">ارتباط</Link></nav></div></footer>;
}
