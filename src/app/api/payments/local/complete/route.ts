import { z } from 'zod';
import { requireUser } from '../../../../../lib/auth/guards';
import { db } from '../../../../../lib/db';
import { apiError, requireSameOrigin } from '../../../../../lib/http';
import { localPaymentProvider } from '../../../../../modules/payments/factory';
import { handleWebhook } from '../../../../../modules/payments/service';
export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const user = await requireUser();
    const body = z.object({ orderId: z.string(), outcome: z.enum(['success', 'failed']) }).parse(await request.json());
    const order = await db.order.findUniqueOrThrow({ where: { id: body.orderId } });
    if (order.userId !== user.id) throw new Error('FORBIDDEN');
    const provider = localPaymentProvider();
    const webhook = provider.simulate({ orderId: order.id, amountMinor: order.amountMinor.toString(), currency: order.currency, outcome: body.outcome });
    const result = await handleWebhook(provider, webhook.body, webhook.signature);
    return Response.json({ ...result, webhook });
  } catch (error) { return apiError(error); }
}
