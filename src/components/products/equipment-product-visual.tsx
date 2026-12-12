'use client';
import Image from 'next/image';
import {useState} from 'react';
import type {PublicProduct} from '../../modules/products/domain/types';
import {equipmentProductMedia,equipmentSummarySpecs} from './equipment-product-media';
import {CaretLeftIcon} from '@phosphor-icons/react/dist/ssr/CaretLeft';
import {CaretRightIcon} from '@phosphor-icons/react/dist/ssr/CaretRight';
import {BagIcon} from '@phosphor-icons/react/dist/ssr/Bag';
import {CubeIcon} from '@phosphor-icons/react/dist/ssr/Cube';
import {GridFourIcon} from '@phosphor-icons/react/dist/ssr/GridFour';

export function EquipmentProductVisual({product,compact=false,showDetails=true}:{product:PublicProduct;compact?:boolean;showDetails?:boolean}){
 const media=equipmentProductMedia(product),specs=equipmentSummarySpecs(product);
 const [selected,setSelected]=useState(0);
 const pictures=media.main?[media.main,...media.details]:[];
 const image=pictures[selected]??media.main;
 return <figure className={`product-technical-visual${compact?' product-technical-visual--compact':''}`} aria-label={`تصاویر ${product.title}`}>
  <div className="product-technical-scene" data-detail-view={selected>0} data-has-details={showDetails&&media.details.length>0} data-has-specs={specs.length>0}>
   {selected===0&&media.illustrative&&<div className="product-technical-ground" aria-hidden="true"><Image src="/images/travel-shop/equipment-rock-base-v1.png" alt="" fill sizes={compact?'400px':'60vw'}/></div>}
   {!compact&&selected===0&&specs.length>0&&<dl className="product-visual-specs">{specs.map(spec=>{const Icon=/وزن|weight/i.test(spec.key)?BagIcon:/ظرفیت|حجم|capacity/i.test(spec.key)?CubeIcon:GridFourIcon;return <div key={spec.key}><Icon size={25} aria-hidden="true"/><div><dt>{spec.key}</dt><dd>{spec.value}</dd></div></div>;})}</dl>}
   <div className="product-technical-image">{image?<Image src={image.src} alt={image.alt} fill sizes={compact?'(max-width: 767px) 240px, 24vw':'(max-width: 767px) 75vw, 42vw'} unoptimized={!media.illustrative} preload={!compact&&selected===0}/>:<p className="product-image-missing">تصویر محصول ثبت نشده است</p>}</div>
   {showDetails&&selected===0&&media.details.length>0&&<div className="product-visual-details">{media.details.map((detail,index)=><button type="button" className="product-visual-detail" key={detail.src} onClick={()=>setSelected(index+1)} aria-label={`نمای نزدیک ${detail.label}`}><span className="product-visual-detail-image"><Image src={detail.src} alt="" fill sizes={compact?'70px':'110px'}/></span>{!compact&&<span className="product-visual-detail-copy"><strong>{detail.label}</strong><small>{detail.copy}</small></span>}</button>)}</div>}
   {compact&&selected>0&&<button type="button" className="product-visual-reset" onClick={()=>setSelected(0)}>بازگشت به نمای محصول</button>}
  </div>
  {!compact&&pictures.length>1&&<div className="product-visual-thumbnails" role="group" aria-label="انتخاب تصویر محصول"><button className="product-gallery-arrow" type="button" aria-label="تصویر قبلی" onClick={()=>setSelected((selected+pictures.length-1)%pictures.length)}><CaretRightIcon size={18} aria-hidden="true"/></button>{pictures.map((picture,index)=><button type="button" key={picture.src} aria-label={picture.label} aria-pressed={selected===index} onClick={()=>setSelected(index)}><Image src={picture.src} alt="" fill sizes="100px" unoptimized={!media.illustrative}/></button>)}<button className="product-gallery-arrow" type="button" aria-label="تصویر بعدی" onClick={()=>setSelected((selected+1)%pictures.length)}><CaretLeftIcon size={18} aria-hidden="true"/></button></div>}
  {(media.illustrative||product.seedOnly)&&<figcaption>نمونه آزمایشی؛ تصویر و اطلاعات محصول واقعی نیست.</figcaption>}
 </figure>;
}
