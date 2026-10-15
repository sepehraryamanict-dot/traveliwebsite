import {expect,test} from 'vitest';
import {operationCommand,refundRequest,refundReview,refundEligibility} from './operations';
test('operational commands require bounded reasons and shipment or delivery evidence',()=>{
 const base={next:'PROCESSING',expectedVersion:0,reason:'Prepare order'};
 expect(operationCommand.parse(base)).toEqual(base);
 for(const bad of [{...base,amountMinor:'1'},{...base,expectedVersion:-1},{...base,reason:'x'},{...base,next:'PAID'},{...base,next:'SHIPPED'},{...base,next:'DELIVERED'}])expect(operationCommand.safeParse(bad).success).toBe(false);
 expect(operationCommand.parse({...base,next:'SHIPPED',carrier:'Local carrier',tracking:'TRACK-123'}).tracking).toBe('TRACK-123');
 expect(operationCommand.parse({...base,next:'DELIVERED',evidence:'Recipient delivery acknowledgement'}).evidence).toContain('acknowledgement');
});
test('refund commands cannot supply financial authority or bypass development eligibility',()=>{
 expect(refundRequest.safeParse({reason:'Please cancel',amountMinor:'1'}).success).toBe(false);
 expect(refundReview.parse({decision:'APPROVED',expectedVersion:0,reason:'Before dispatch'}).decision).toBe('APPROVED');
 expect(()=>refundEligibility('PAID','PAID','PACKED')).not.toThrow();
 expect(()=>refundEligibility('EXPIRED','REFUND_REQUIRED','PAID')).not.toThrow();
 for(const args of [['PENDING','PENDING','PAID'],['PAID','PAID','SHIPPED'],['PAID','PAID','DELIVERED']] as const)expect(()=>refundEligibility(args[0],args[1],args[2])).toThrow('REFUND_INELIGIBLE');
});
