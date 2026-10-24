import React from 'react';
import {expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
vi.mock('./operations-form',()=>({OperationForm:()=>null}));
import {OrderProgress} from './order-progress';
test('delivered order receipt links its own review flow while shipped receipt does not',()=>{
 const state={orderId:'order-a',number:'ORDER-A',admin:null,fulfillment:'DELIVERED',version:1,carrier:null,tracking:null,refund:null,events:[]};
 expect(renderToStaticMarkup(<OrderProgress id="order-a" state={state} status="PAID" paymentStatus="PAID"/>)).toContain('/fa/account/orders/order-a/reviews');
 expect(renderToStaticMarkup(<OrderProgress id="order-a" state={{...state,fulfillment:'SHIPPED'}} status="PAID" paymentStatus="PAID"/>)).not.toContain('/fa/account/orders/order-a/reviews');
});
