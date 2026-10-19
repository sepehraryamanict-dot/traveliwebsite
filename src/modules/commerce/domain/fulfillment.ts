const nextState:Record<string,string>={PAID:'PROCESSING',PROCESSING:'PACKED',PACKED:'SHIPPED',SHIPPED:'DELIVERED',DELIVERED:'COMPLETED'};
/** Operational moves only; payment and cancellation/refund require separate guarded services. */
export function fulfillmentTransition(current:string,next:string){if(!Object.hasOwn(nextState,current)||nextState[current]!==next)throw new Error('INVALID_TRANSITION');return next;}
