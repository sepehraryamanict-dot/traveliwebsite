import {z} from 'zod';
export type AllocationState='AWAITING_ACCEPTANCE'|'ACCEPTED'|'REJECTED'|'ACCEPTANCE_EXPIRED';
export type ShipmentState='TRACKING_SUBMITTED'|'CARRIER_ACCEPTED'|'IN_TRANSIT'|'DELIVERED';
export function allocationTransition(from:AllocationState,to:AllocationState,now:Date,acceptBy:Date){
 if(from!=='AWAITING_ACCEPTANCE'||!['ACCEPTED','REJECTED','ACCEPTANCE_EXPIRED'].includes(to))throw new Error('INVALID_TRANSITION');
 if(to==='ACCEPTED'&&+now>=+acceptBy)throw new Error('ACCEPTANCE_EXPIRED');if(to==='ACCEPTANCE_EXPIRED'&&+now<+acceptBy)throw new Error('NOT_EXPIRED');return to;
}
export function shipmentTransition(from:ShipmentState,to:ShipmentState){
 const allowed:Record<ShipmentState,ShipmentState[]>={TRACKING_SUBMITTED:['CARRIER_ACCEPTED'],CARRIER_ACCEPTED:['IN_TRANSIT','DELIVERED'],IN_TRANSIT:['DELIVERED'],DELIVERED:[]};
 if(!allowed[from]?.includes(to))throw new Error('INVALID_TRANSITION');return to;
}
const selections=z.array(z.object({id:z.string().min(1).max(120),quantity:z.number().int().min(1).max(99)}).strict()).min(1).max(100).refine(r=>new Set(r.map(l=>l.id)).size===r.length);
export function shipmentQuantities(lines:{id:string;quantity:number;dispatched:number}[],input:unknown){
 const requested=selections.parse(input);for(const r of requested){const line=lines.find(l=>l.id===r.id);if(!line||r.quantity>line.quantity-line.dispatched)throw new Error('INVALID_SHIPMENT_QUANTITY');}return requested;
}
