import { apiError } from '../../../../lib/http';
import { localPaymentProvider } from '../../../../modules/payments/factory';
import { handleWebhook } from '../../../../modules/payments/service';
export async function POST(request: Request) {
  try { return Response.json(await handleWebhook(localPaymentProvider(), await request.text(), request.headers.get('x-payment-signature') ?? '')); } catch (error) { return apiError(error); }
}
