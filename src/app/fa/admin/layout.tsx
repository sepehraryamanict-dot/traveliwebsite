import Link from 'next/link';
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <><nav aria-label="ناوبری مدیریت" className="border-b border-line bg-white"><div className="mx-auto flex max-w-6xl flex-wrap gap-2 px-6 py-3">{[['/fa/admin', 'پیشخوان'], ['/fa/admin/content', 'محتوا'], ['/fa/admin/pages', 'صفحات سایت'], ['/fa/admin/products', 'محصولات'], ['/fa/admin/narratives','روایت‌ها و تجربه‌ها'], ['/fa/admin/photos','مجوزهای عکس'], ['/fa/admin/photo-orders','سفارش‌های عکس'], ['/fa/admin/inventory','موجودی کالا'], ['/fa/admin/orders','سفارش‌ها'], ['/fa', 'مشاهده سایت']].map(([href, title]) => <Link key={href} href={href} className="rounded-xl px-4 py-3 font-bold hover:bg-primary/20">{title}</Link>)}</div></nav>{children}</>;
}
