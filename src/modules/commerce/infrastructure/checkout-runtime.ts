import {db} from '../../../lib/db';
import {localCommercePolicy} from '../domain/checkout';
import {PhysicalCheckoutRepository} from './checkout';
import {localPaymentProvider} from '../../payments/factory';
import {RoutedPhysicalCheckout} from './routed-checkout';
export function physicalLocalProvider(){return localPaymentProvider();}
export function physicalOrderReader():Pick<PhysicalCheckoutRepository,'list'|'page'|'read'|'cancel'>{return new PhysicalCheckoutRepository(db,localCommercePolicy({currency:process.env.SETTLEMENT_CURRENCY}));}
export function physicalCheckout(){
 // There is deliberately no implicit production financial policy/provider.
 physicalLocalProvider();
 return new RoutedPhysicalCheckout(db,new PhysicalCheckoutRepository(db,localCommercePolicy({currency:process.env.SETTLEMENT_CURRENCY,taxBasisPoints:process.env.LOCAL_TAX_BASIS_POINTS,shippingMinor:process.env.LOCAL_SHIPPING_MINOR})));
}
