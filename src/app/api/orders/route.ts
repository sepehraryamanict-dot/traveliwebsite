import { z } from 'zod';
import { requireUser } from '../../../lib/auth/guards';
import { apiError, requireSameOrigin } from '../../../lib/http';
import { createOrder } from '../../../modules/orders/service';
import { localPaymentProvider, financialPolicy } from '../../../modules/payments/factory';
export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const user = await requireUser();
    const body = z.object({ planVersionId: z.string().min(1).max(100), idempotencyKey: z.string().min(1).max(120) }).parse(await request.json());
    const order = await createOrder(user.id, body.planVersionId, body.idempotencyKey, localPaymentProvider(), financialPolicy());
    return Response.json({ id: order.id, amountMinor: order.amountMinor.toString(), currency: order.currency, status: order.status }, { status: 201 });
  } catch (error) { return apiError(error); }
}
