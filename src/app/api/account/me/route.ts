import { requireUser } from '../../../../lib/auth/guards';
import { db } from '../../../../lib/db';
import { apiError } from '../../../../lib/http';
import { subscriptionGrantsAccess } from '../../../../modules/membership/access';
export async function GET() {
  try {
    const user = await requireUser();
    const subscriptions = await db.subscription.findMany({ where: { userId: user.id }, include: { planVersion: { include: { plan: true } } } });
    return Response.json({ id: user.id, plans: subscriptions.filter(item => subscriptionGrantsAccess(item, new Date())).map(item => item.planVersion.plan.name) }, { headers: { 'cache-control': 'private, no-store' } });
  } catch (error) { return apiError(error); }
}
