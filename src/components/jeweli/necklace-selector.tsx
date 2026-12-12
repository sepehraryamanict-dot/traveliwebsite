'use client';

import Image from 'next/image';
import {useReducer,useState} from 'react';
import {initialNecklaceSelection,necklaceSamples,selectNecklacePreview,shirtColors} from './necklace-selection';

export function NecklaceSelector(){
 const [selection,select]=useReducer(selectNecklacePreview,initialNecklaceSelection);
 const [failed,setFailed]=useState<Record<string,boolean>>({});
 const color=shirtColors.find(item=>item.id===selection.shirt)!;
 const necklace=necklaceSamples.find(item=>item.id===selection.necklaceId);
 const fail=(path:string)=>setFailed(current=>({...current,[path]:true}));
 const baseFailed=!!failed[color.image];
 return <section id="necklace-selector" className="jeweli-section jeweli-selector" aria-labelledby="jeweli-selector-title">
  <div className="jeweli-selector-intro"><span className="jeweli-section-kicker">پیش از انتخاب، روی گردن ببین</span><h2 id="jeweli-selector-title">کدام فرم،<br/>به تو نزدیک‌تر است؟</h2><p>رنگ لباس را عوض کن و گردنبندها را کنار هم ببین. گاهی یک جزئیات کوچک، تمام حال‌وهوای یک استایل را عوض می‌کند.</p><div className="jeweli-selector-note"><span className="jeweli-small-dot" aria-hidden="true"/><p>گردنبندهای این بخش فعلاً نمونهٔ نمایشی‌اند؛ آثار واقعی الی به‌تدریج جایگزین می‌شوند.</p></div><a href="#store-catalog" className="jeweli-text-link">مشاهدهٔ فهرست زیورآلات</a></div>
  <div className="jeweli-fitting-room">
   <div className="jeweli-model-stage" data-shirt={selection.shirt} data-necklace={selection.necklaceId??'none'} aria-label={`پیش‌نمایش ${necklace?.title??'بدون گردنبند'} با لباس ${color.label}`}>
    {baseFailed?<div className="jeweli-image-error" role="status">تصویر این رنگ بارگیری نشد؛ رنگ دیگری انتخاب کنید.</div>:<Image src={color.image} alt={`مدل بدون چهره با یقهٔ چهارگوش و لباس ${color.label}`} fill sizes="(max-width: 800px) 100vw, 55vw" className="jeweli-model-base" onError={()=>fail(color.image)}/>}
    {!baseFailed&&necklace&&!failed[necklace.image]&&<Image key={necklace.id} src={necklace.image} alt="" fill sizes="(max-width: 800px) 45vw, 24vw" className="jeweli-necklace-overlay" onError={()=>fail(necklace.image)}/>}
    <span className="jeweli-preview-label">پیش‌نمایش نمایشی</span>
   </div>
   <fieldset className="jeweli-shirt-picker"><legend>رنگ لباس</legend><div>{shirtColors.map(item=><button type="button" key={item.id} aria-label={`لباس ${item.label}`} aria-pressed={selection.shirt===item.id} onClick={()=>select({type:'shirt',color:item.id})}><span className="jeweli-color-swatch" style={{backgroundColor:item.swatch}} aria-hidden="true"/>{item.label}</button>)}</div></fieldset>
   <fieldset className="jeweli-necklace-picker"><legend>گردنبند را انتخاب کن</legend><div className="jeweli-necklace-options"><button type="button" aria-pressed={selection.necklaceId===null} onClick={()=>select({type:'necklace',id:null})} className="jeweli-no-necklace"><span className="jeweli-none-icon" aria-hidden="true">—</span><span>بدون گردنبند</span></button>{necklaceSamples.map(item=><button type="button" key={item.id} aria-pressed={selection.necklaceId===item.id} onClick={()=>select({type:'necklace',id:item.id})}><span className="jeweli-sample-thumb"><Image src={item.image} alt="" width={80} height={80}/></span><span>{item.title}</span></button>)}</div></fieldset>
   <div className="jeweli-selection-caption" aria-live="polite" aria-atomic="true"><strong>{necklace?`${necklace.title} · نمونهٔ نمایشی`:'بدون گردنبند'}</strong><span>{necklace?.description??'برای دیدن ترکیب، یکی از گردنبندهای بالا را انتخاب کن.'}</span>{necklace&&failed[necklace.image]&&<span role="status">تصویر گردنبند بارگیری نشد؛ نمونهٔ دیگری انتخاب کنید.</span>}</div>
  </div>
 </section>;
}
