import {z} from 'zod';
export const commerceLimits={lines:20,quantity:99} as const;
export const cartItem=z.object({productId:z.string().trim().min(1).max(120),quantity:z.number().int().min(1).max(commerceLimits.quantity)}).strict();
export const cartItems=z.array(cartItem).max(commerceLimits.lines).refine(items=>new Set(items.map(item=>item.productId)).size===items.length,'Duplicate cart product');
export function parseCartItems(input:unknown){return cartItems.parse(input);}
