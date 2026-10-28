import type {PrismaClient} from '@prisma/client';
import {checkoutCommand} from '../domain/checkout';
import {managedProductIds} from '../../partners/infrastructure/visibility';
import {PhysicalCheckoutRepository} from './checkout';
import {ProtectedOrders} from './partner-orders';
import {protectedCheckoutConfig} from './protected-checkout-config';
/** Buyer-facing routing only. Historical receipts retain their original path. */
export class RoutedPhysicalCheckout {
 readonly read:PhysicalCheckoutRepository['read'];readonly settle:PhysicalCheckoutRepository['settle'];
 constructor(private client:PrismaClient,private legacy:PhysicalCheckoutRepository){this.read=legacy.read.bind(legacy);this.settle=legacy.settle.bind(legacy);}
 private async mode(userId:string){
  const user=await this.client.user.findUnique({where:{id:userId},select:{deletedAt:true}});if(!user||user.deletedAt)throw new Error('AUTH_REQUIRED');
  const cart=await this.client.cart.findUnique({where:{userId},select:{items:{select:{productId:true}}}}),ids=cart?.items.map(i=>i.productId)??[];if(!ids.length)return null;const managed=await managedProductIds(this.client,ids);if(!managed.size)return null;
  if(managed.size!==ids.length)throw new Error('PROTECTED_CART_MIXED');const configured=await protectedCheckoutConfig(this.client);if(!configured)throw new Error('PROTECTED_CHECKOUT_UNAVAILABLE');return configured;
 }
 async review(userId:string){const mode=await this.mode(userId);return mode?new ProtectedOrders(this.client).reviewCart(userId,mode.id):{...await this.legacy.review(userId),reservationMs:900000};}
 async confirm(userId:string,input:unknown){
  const command=checkoutCommand.parse(input),existing=await this.client.physicalOrder.findUnique({where:{userId_idempotencyKey:{userId,idempotencyKey:command.idempotencyKey}},select:{id:true}});
  if(existing){const [protectedOrder]=await this.client.$queryRaw<{policyRevisionId:string}[]>`SELECT "policyRevisionId" FROM "ProtectedOrder" WHERE "orderId"=${existing.id}`;return protectedOrder?new ProtectedOrders(this.client).confirmCart(userId,command,protectedOrder.policyRevisionId):this.legacy.confirm(userId,command);}
  const mode=await this.mode(userId);return mode?new ProtectedOrders(this.client).confirmCart(userId,command,mode.id):this.legacy.confirm(userId,command);
 }
}
