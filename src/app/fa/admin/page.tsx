import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth/guards';
import { db } from '../../../lib/db';
import { pageMetadata } from '../../../modules/seo/metadata';

export const metadata = pageMetadata('/fa/admin', 'پیشخوان مدیریت');
export const dynamic = 'force-dynamic';
const number = new Intl.NumberFormat('fa-IR');

export default async function Dashboard() {
  try { await requireRole('Admin'); }
  catch (error) {
    if (error instanceof Error && error.message === 'AUTH_REQUIRED') redirect('/fa/login');
    if (error instanceof Error && error.message === 'FORBIDDEN') return <main className="mx-auto max-w-5xl px-6 py-12"><h1 className="text-3xl font-bold">دسترسی مجاز نیست</h1><p className="mt-5">پیشخوان فقط برای مدیر سایت در دسترس است.</p><Link href="/fa" className="mt-6 inline-block underline">بازگشت به سایت</Link></main>;
    throw error;
  }
  const [contentTotal, contentPublished, jeweliTotal, jeweliPublished, travelTotal, travelPublished, staysTotal, staysPublished] = await Promise.all([
    db.content.count({ where: { locale: 'fa' } }),
    db.content.count({ where: { locale: 'fa', publishedTitle: { not: null } } }),
    db.product.count({ where: { storefront: 'JEWELI' } }),
    db.product.count({ where: { storefront: 'JEWELI', publishedRevisionId: { not: null } } }),
    db.product.count({ where: { storefront: 'TRAVEL_SHOP' } }),
    db.product.count({ where: { storefront: 'TRAVEL_SHOP', publishedRevisionId: { not: null } } }),
    db.accommodation.count(),
    db.accommodation.count({ where: { publishedRevisionId: { not: null } } }),
  ]);
  const sections = [
    {title:'کاتالوگ عکاسی',description:'دسته‌ها، فراداده، مقصدها، روایت‌ها و انتشار مستقل آثار عکاسی.',total:await db.galleryItem.count(),published:await db.galleryItem.count({where:{catalogStatus:'Published'}}),href:'/fa/admin/gallery',label:'مدیریت کاتالوگ عکاسی',color:'bg-primary/20'},
    {title:'مقاصد سفر و نقشه',description:'هویت شهر و کشور، محتوای مستند و انتشار کنترل‌شده موقعیت‌ها.',total:await db.destination.count(),published:await db.destination.count({where:{publishedRevisionId:{not:null}}}),href:'/fa/admin/destinations',label:'مدیریت مقاصد سفر',color:'bg-primary/20'},
    {title:'تور و رویداد',description:'زمان‌بندی، شرایط و انتشار برنامه‌های سفر؛ بدون دریافت رزرو.',total:await db.content.count({where:{kind:'tours',locale:'fa'}}),published:await db.content.count({where:{kind:'tours',locale:'fa',publishedAt:{not:null}}}),href:'/fa/admin/tours',label:'مدیریت تور و رویداد',color:'bg-primary/20'},
    { title: 'اقامتگاه‌ها', description: 'معرفی، امکانات، شرایط و انتشار اقامتگاه‌ها را مدیریت کنید؛ بدون رزرو مستقیم.', total: staysTotal, published: staysPublished, href: '/fa/admin/stays', label: 'مدیریت اقامتگاه‌ها', color: 'bg-primary/20' },
    { title: 'محتوای فارسی', description: 'خبرها، پیشنهادهای سفر و صفحات سایت را ثبت، بررسی و منتشر کنید.', total: contentTotal, published: contentPublished, href: '/fa/admin/content', label: 'مدیریت محتوا', color: 'bg-primary/20' },
    { title: 'جوولی', description: 'معرفی، مشخصات و انتشار محصولات جوولی را مدیریت کنید.', total: jeweliTotal, published: jeweliPublished, href: '/fa/admin/products?storefront=JEWELI', label: 'مدیریت جوولی', color: 'bg-accent/20' },
    { title: 'تجهیزات سفر', description: 'محصولات و دسته‌های کاتالوگ تجهیزات سفر را بررسی کنید.', total: travelTotal, published: travelPublished, href: '/fa/admin/products?storefront=TRAVEL_SHOP', label: 'مدیریت تجهیزات سفر', color: 'bg-secondary/20' },
  ];
  return <main className="mx-auto max-w-6xl px-6 py-12">
    <header className="surface-card p-6 sm:p-10"><p className="text-sm font-bold text-muted">TRAVELI · مدیریت سایت</p><h1 className="mt-3 text-3xl font-bold sm:text-4xl">پیشخوان مدیریت</h1><p className="mt-5 max-w-2xl leading-8 text-muted">محتوا و محصولات سایت را از یک جا مدیریت کنید. آمار زیر وضعیت فعلی دیتابیس را نشان می‌دهد.</p></header>
    <section aria-label="آمار و مدیریت بخش‌ها" className="mt-8 grid gap-6 md:grid-cols-3">{sections.map(section => <article key={section.title} className="surface-card flex flex-col overflow-hidden"><div className={`${section.color} p-6`}><h2 className="text-2xl font-bold">{section.title}</h2></div><div className="flex flex-1 flex-col p-6"><p className="min-h-20 leading-8 text-muted">{section.description}</p><dl className="my-6 grid grid-cols-2 gap-4"><div><dt className="text-sm text-muted">ثبت‌شده</dt><dd className="mt-2 text-3xl font-bold">{number.format(section.total)}</dd></div><div><dt className="text-sm text-muted">در سایت منتشر است</dt><dd className="mt-2 text-3xl font-bold">{number.format(section.published)}</dd></div></dl><Link href={section.href} className="button-primary mt-auto text-center">{section.label}</Link></div></article>)}</section>
    <aside className="surface-card mt-8 p-6"><h2 className="text-xl font-bold">درباره آمار انتشار</h2><p className="mt-3 leading-8 text-muted">نسخهٔ منتشرشده ممکن است هم‌زمان پیش‌نویسِ در حال ویرایش داشته باشد. شمارش انتشار، نسخهٔ قابل‌مشاهده در سایت را نشان می‌دهد. داده‌های نمونهٔ آزمایشی نیز در آمار ثبت‌شده حساب می‌شوند.</p><div className="mt-5 flex flex-wrap gap-6"><Link href="/fa/admin/narratives" className="font-bold underline">مدیریت روایت‌ها و تجربه‌ها</Link><Link href="/fa/admin/pages" className="font-bold underline">مدیریت صفحات سایت</Link><Link href="/fa/jeweli" className="font-bold underline">مشاهده کاتالوگ جوولی</Link><Link href="/fa/travel-shop" className="font-bold underline">مشاهده تجهیزات سفر</Link></div></aside>
  </main>;
}
