import Link from 'next/link';
export function CatalogHero({ jeweli, base, categories }: { jeweli: boolean; base: string; categories: { id: string; slug: string; name: string }[] }) {
  return <section className="store-catalog-hero"><div className="store-container store-hero-grid"><div><p className="store-eyebrow" lang="en" dir="ltr">{jeweli ? 'JEWELI / THE COLLECTION' : 'TRAVEL SHOP / EQUIPMENT'}</p><h1 className="mt-6 text-4xl font-bold sm:text-5xl">{jeweli ? 'جوولی' : 'تجهیزات سفر'}</h1><p className="store-hero-headline">{jeweli ? 'کوچک، اما ماندگار.' : 'برای مسیرِ پیش رو.'}</p><p className="store-hero-copy">{jeweli ? 'جزئیاتی برای همراهی با روایت‌های بزرگ؛ مجموعه را با حوصله ببینید و داستان هر قطعه را بخوانید.' : 'انتخاب تجهیزات از شناخت سفر شروع می‌شود. همراه‌های مسیر را بر اساس کاربرد و مشخصات واقعی‌شان بررسی کنید.'}</p><a href="#store-catalog" className="store-primary-link">{jeweli ? 'تماشای مجموعه' : 'بررسی تجهیزات'}</a></div><aside className="store-hero-aside"><p className="store-eyebrow">{jeweli ? 'نگاهی نزدیک‌تر' : 'انتخاب بر اساس مسیر'}</p><h2>{jeweli ? 'انتخابی شخصی، در میان جزئیات.' : 'سبک سفر تو؛ نقطهٔ شروع انتخاب.'}</h2><p>{jeweli ? 'از فرم و جنس تا حسِ همراه داشتن یک قطعه؛ مشخصات و روایت محصول را کنار هم ببینید.' : 'کمپینگ و کوله‌گردی را جدا ببینید؛ سپس اطلاعات فنی هر محصول را بررسی کنید.'}</p><div className="store-hero-categories">{categories.map(category => <Link key={category.id} href={`${base}?category=${category.slug}#store-catalog`}>{category.name}</Link>)}</div></aside></div></section>;
}

export function CatalogGuide({ jeweli }: { jeweli: boolean }) {
  const guide = jeweli ? [
    ['جزئیات را ببینید', 'جنس، ابعاد و مشخصات ثبت‌شدهٔ هر اثر را بررسی کنید.'], ['روایت را بخوانید', 'توضیح محصول و اطلاعات سازنده، بخشی از انتخاب شماست.'], ['آگاهانه انتخاب کنید', 'قیمت و شرایط ضمانت را در صفحهٔ محصول بخوانید.'],
  ] : [
    ['از نوع سفر شروع کنید', 'کمپینگ یا کوله‌گردی؛ دستهٔ متناسب با مسیرتان را انتخاب کنید.'], ['مشخصات را مقایسه کنید', 'وزن، ظرفیت و جنس را فقط بر اساس اطلاعات ثبت‌شدهٔ محصول بسنجید.'], ['آمادهٔ مسیر شوید', 'موجودی و امکان خرید در صفحهٔ هر محصول بررسی می‌شود.'],
  ];
  return <section id="store-guide" className="store-container store-guide" aria-label="راهنمای انتخاب">{guide.map(([heading, body], index) => <article key={heading}><p className="store-eyebrow">{new Intl.NumberFormat('fa-IR', { minimumIntegerDigits: 2 }).format(index + 1)}</p><h2 className="mt-4 text-xl font-bold">{heading}</h2><p className="mt-4 text-sm leading-8">{body}</p></article>)}</section>;
}
