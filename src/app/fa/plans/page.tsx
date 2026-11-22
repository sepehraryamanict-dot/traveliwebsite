import {formatProductPrice} from '../../../modules/seo/product-data';
import Link from 'next/link';
import { db } from '../../../lib/db';
import { pageMetadata } from '../../../modules/seo/metadata';
export const metadata = pageMetadata('/fa/plans', 'طرح‌های عضویت');
export const dynamic = 'force-dynamic';
const benefitLabels: Record<string, string> = { 'gallery.public': 'دسترسی به گالری عمومی', 'gallery.exclusive': 'دسترسی به گالری اختصاصی', 'gallery.vip': 'دسترسی به گالری ویژه' };

export default async function Plans() {
  const plans = await db.planVersion.findMany({ include: { plan: true, benefits: true }, orderBy: { amountMinor: 'asc' } });
  return <main className="mx-auto max-w-6xl px-6 py-14"><p className="mb-4 text-sm font-bold text-muted">همراه سفرهای تازه</p><h1 className="text-4xl font-bold">طرح‌های عضویت</h1><p className="mt-5 max-w-2xl leading-8 text-muted">از گالری عمومی شروع کنید و برای روایت‌های بیشتر، دسترسی خود را ارتقا دهید.</p><p className="mt-5 rounded-xl bg-surface px-4 py-3 text-sm text-muted">قیمت‌ها و مزایای زیر تنظیمات نمونه محیط توسعه هستند.</p><div className="mt-10 grid gap-6 sm:grid-cols-3">{plans.map(plan => <article key={plan.id} className="surface-card flex flex-col p-8"><span aria-hidden="true" className={`mb-7 h-3 w-14 rounded-full ${plan.plan.name === 'VIP' ? 'bg-accent' : plan.amountMinor === 0n ? 'bg-primary' : 'bg-secondary'}`} /><h2 className="text-3xl font-bold" lang="en">{plan.plan.name}</h2><p className="my-6 text-2xl font-bold">{plan.amountMinor === 0n ? 'رایگان' : formatProductPrice(plan.amountMinor.toString(),plan.currency)}</p><p className="mb-6 text-sm text-muted">{plan.durationDays ? `${new Intl.NumberFormat('fa-IR').format(plan.durationDays)} روز دسترسی` : 'عضویت پایه'}</p><ul className="space-y-4 text-sm leading-7">{plan.benefits.map(item => <li key={item.entitlementCode} className="flex items-start gap-3"><span aria-hidden="true" className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" />{benefitLabels[item.entitlementCode] ?? 'مزایای تکمیلی عضویت'}</li>)}</ul><div className="mt-auto pt-8"><Link className="button-primary w-full" href={plan.amountMinor > 0n ? `/fa/account/subscription?plan=${plan.id}` : '/fa/register'}>{plan.amountMinor > 0n ? `انتخاب ${plan.plan.name}` : 'شروع با Public'}</Link></div></article>)}</div></main>;
}
