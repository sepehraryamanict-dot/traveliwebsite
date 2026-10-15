import {db} from '../../../lib/db';
import {DevelopmentCommercePolicy} from '../domain/pricing';
import {PhotoCheckoutRepository} from './photo-checkout';
import {PhotoDownloadRepository} from './photo-download';
import {PhotoOffersRepository} from '../../gallery/photo-offers';
import {LocalOriginalStorage,type OriginalStorage} from '../../gallery/original-storage';
import {LocalPaymentProvider} from '../../payments/local';
import {LocalRefundProvider} from './local-refund';
const currency=()=>process.env.SETTLEMENT_CURRENCY??'IRR';
const unavailableStorage:OriginalStorage={name:'unconfigured',candidates:()=>[],read:async()=>{throw new Error('ORIGINAL_STORAGE_UNAVAILABLE');}};
export const photoOrderReader=new PhotoCheckoutRepository(db,new DevelopmentCommercePolicy(currency()));
export const photoOfferReader=new PhotoOffersRepository(db,unavailableStorage,currency());
export function assertLocalPhoto(){if(process.env.NODE_ENV==='production'||process.env.PAYMENT_PROVIDER!=='local')throw new Error('LOCAL_PAYMENT_DISABLED');}
export function photoCheckout(){assertLocalPhoto();return photoOrderReader;}
export function photoPayment(){assertLocalPhoto();return new LocalPaymentProvider(process.env.AUTH_SECRET??'');}
export function photoRefund(){assertLocalPhoto();return new LocalRefundProvider(process.env.AUTH_SECRET??'');}
export function originalStorage(){if(process.env.NODE_ENV==='production'||(process.env.PHOTO_STORAGE_PROVIDER??'local')!=='local')throw new Error('ORIGINAL_STORAGE_UNAVAILABLE');return new LocalOriginalStorage();}
export function photoOffers(){return new PhotoOffersRepository(db,originalStorage(),currency());}
export function photoDownloads(){return new PhotoDownloadRepository(db,originalStorage());}
