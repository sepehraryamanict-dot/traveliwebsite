import {formatProductPrice} from '../../../../modules/seo/product-data';
import { requireUser } from '../../../../lib/auth/guards';
import { db } from '../../../../lib/db';
import { UpgradeForm } from '../../../../components/membership/upgrade-form';
import { pageMetadata } from '../../../../modules/seo/metadata';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
export const metadata = pageMetadata('/fa/account/subscription', 'مدیریت عضویت');
export default async function SubscriptionPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  await requireUser().catch(error => { if (error instanceof Error && error.message === 'AUTH_REQUIRED') redirect('/fa/login'); throw error; });
  const planId = (await searchParams).plan;
  if (!planId) return <main className="mx-auto max-w-3xl px-6 py-14"><h1>مدیریت عضویت</h1><Link href="/fa/plans">انتخاب طرح</Link></main>;
  const plan = await db.planVersion.findUnique({ where: { id: planId }, include: { plan: true } });
  if (!plan || plan.amountMinor === 0n) notFound();
  return <main className="mx-auto max-w-3xl px-6 py-14"><h1 className="text-4xl font-bold">ارتقا به {plan.plan.name}</h1><p className="mt-6">{formatProductPrice(plan.amountMinor.toString(),plan.currency)}</p><p className="mt-6">این پرداخت محلی برای آزمون است و وجه واقعی دریافت نمی‌کند.</p>{process.env.NODE_ENV !== 'production' && <UpgradeForm planVersionId={plan.id} />}</main>;
}
