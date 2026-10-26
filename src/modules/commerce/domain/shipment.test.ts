import {expect,test} from 'vitest';
import {shipmentTransition,allocationTransition,shipmentQuantities} from './shipment';
test('tracking is not dispatch or delivery, and silence cannot advance state',()=>{
 expect(shipmentTransition('TRACKING_SUBMITTED','CARRIER_ACCEPTED')).toBe('CARRIER_ACCEPTED');
 expect(()=>shipmentTransition('TRACKING_SUBMITTED','DELIVERED')).toThrow('INVALID_TRANSITION');
 expect(()=>shipmentTransition('CARRIER_ACCEPTED','TRACKING_SUBMITTED')).toThrow('INVALID_TRANSITION');
 expect(allocationTransition('AWAITING_ACCEPTANCE','ACCEPTED',new Date(100),new Date(101))).toBe('ACCEPTED');
 expect(()=>allocationTransition('AWAITING_ACCEPTANCE','ACCEPTED',new Date(101),new Date(101))).toThrow('ACCEPTANCE_EXPIRED');
});
test('partial shipment cannot exceed allocation or contain duplicate/foreign lines',()=>{
 expect(shipmentQuantities([{id:'l1',quantity:3,dispatched:1}],[{id:'l1',quantity:2}])).toEqual([{id:'l1',quantity:2}]);
 for(const lines of [[{id:'l1',quantity:3}],[{id:'l2',quantity:1}],[{id:'l1',quantity:1},{id:'l1',quantity:1}],[{id:'l1',quantity:0}]])expect(()=>shipmentQuantities([{id:'l1',quantity:3,dispatched:1}],lines)).toThrow();
});
