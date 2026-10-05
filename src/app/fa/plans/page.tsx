import Link from 'next/link';
import { db } from '../../../lib/db';
import { pageMetadata } from '../../../modules/seo/metadata';
export const metadata = pageMetadata('/fa/plans', 'طرح‌های عضویت');
export const dynamic = 'force-dynamic';
export default async function Plans() {
  const plans = await db.planVersion.findMany({ include: { plan: true, benefits: true }, orderBy: { amountMinor: 'asc' } });
  return <main className="mx-auto max-w-6xl px-6 py-14"><h1 className="text-4xl font-bold">طرح‌های عضویت</h1><p className="mt-5">قیمت‌ها و مزایای زیر تنظیمات نمونه محیط توسعه هستند.</p><div className="mt-10 grid gap-6 sm:grid-cols-3">{plans.map(plan => <article key={plan.id} className="rounded-2xl border bg-white p-8"><h2 className="text-3xl font-bold" lang="en">{plan.plan.name}</h2><p className="my-6">{new Intl.NumberFormat('fa-IR').format(plan.amountMinor)} {plan.currency}</p><ul>{plan.benefits.map(item => <li key={item.entitlementCode}>{item.entitlementCode.replace('gallery.', 'گالری ')}</li>)}</ul>{plan.amountMinor > 0n && <Link className="mt-8 inline-block rounded bg-emerald-950 px-6 py-3 text-white" href={`/fa/account/subscription?plan=${plan.id}`}>انتخاب {plan.plan.name}</Link>}</article>)}</div></main>;
}
