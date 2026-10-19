import {z} from 'zod';
const reservationState=z.enum(['RESERVED','COMMITTED','RELEASED']);
const paymentOutcome=z.enum(['success','failed','expired']);
export function reservationDecision(state:z.infer<typeof reservationState>,expiresAt:Date,now:Date,outcome:z.infer<typeof paymentOutcome>):'COMMIT'|'RELEASE'|'REFUND_REQUIRED'|'NOOP'{
 reservationState.parse(state);paymentOutcome.parse(outcome);z.date().parse(expiresAt);z.date().parse(now);
 if(state==='COMMITTED'){if(outcome==='failed')throw new Error('INVALID_TRANSITION');return 'NOOP';}
 if(state==='RELEASED')return outcome==='success'?'REFUND_REQUIRED':'NOOP';
 const expired=now.getTime()>=expiresAt.getTime();if(outcome==='expired'&&!expired)throw new Error('INVALID_TRANSITION');
 if(outcome==='success')return expired?'REFUND_REQUIRED':'COMMIT';return 'RELEASE';
}
