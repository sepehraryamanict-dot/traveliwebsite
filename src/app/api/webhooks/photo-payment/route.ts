import {apiError} from '../../../../lib/http';
import {boundedWebhookBody} from '../../../../lib/bounded-webhook-body';
import {photoCheckout,photoPayment} from '../../../../modules/commerce/infrastructure/photo-runtime';
export const runtime='nodejs';
export async function POST(request:Request){
 try{const provider=photoPayment();const raw=await boundedWebhookBody(request);return Response.json(await photoCheckout().settle(provider,raw,request.headers.get('x-signature')??''),{headers:{'cache-control':'no-store'}});}
 catch(error){const code=error instanceof Error?error.message:'';if(code==='NOT_FOUND')return Response.json({error:'NOT_FOUND'},{status:404});if(code==='LOCAL_PAYMENT_DISABLED')return Response.json({error:'UNAVAILABLE'},{status:503});return apiError(error);}
}
