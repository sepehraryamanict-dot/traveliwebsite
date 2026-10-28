'use client';
import {useActionState,useState} from 'react';
import {protectedCommand} from '../../app/fa/protected-commerce/actions';
import type {ProtectedFormState} from '../../modules/settlements/domain/form-state';
type Field={name:string;label:string;value?:string;type?:'text'|'number'|'textarea';options?:{value:string;label:string}[]};
export function ProtectedForm({intent,id,version=0,label,fields=[],reason=false,lineItems}:{intent:string;id:string;version?:number;label:string;fields?:Field[];reason?:boolean;lineItems?:{id:string;title:string;remaining:number}[]}){
 const [state,action,pending]=useActionState<ProtectedFormState,FormData>(protectedCommand,{status:'idle'}),[key]=useState(()=>crypto.randomUUID());
 const [quantities,setQuantities]=useState<Record<string,number>>(()=>Object.fromEntries((lineItems??[]).map(l=>[l.id,l.remaining])));
 return <form action={action} className="surface-card my-4 min-w-0 space-y-4 p-5">
  <h3 className="text-lg font-bold">{label}</h3>
  <input type="hidden" name="intent" value={intent}/>{id&&<input type="hidden" name="id" value={id}/>}
  <input type="hidden" name="version" value={version}/><input type="hidden" name="requestKey" value={state.requestKey??key}/>
  {fields.map(f=><label key={f.name} className="block space-y-2 text-sm"><span>{f.label}</span>{f.options?<select name={f.name} required className="field-input" defaultValue={f.value}>{f.options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:f.type==='textarea'?<textarea name={f.name} required maxLength={4000} defaultValue={f.value} className="field-input"/>:<input name={f.name} type={f.type??'text'} required maxLength={4000} min={f.type==='number'?1:undefined} defaultValue={f.value} className="field-input"/>}</label>)}
  {lineItems&&<fieldset className="space-y-4"><legend className="mb-3 font-bold">مقدار هر قلم در این مرسوله</legend>{lineItems.map(l=><label key={l.id} className="block space-y-2">{l.title} — مانده: {l.remaining}<input className="field-input" type="number" min={0} max={l.remaining} value={quantities[l.id]??0} onChange={e=>setQuantities(q=>({...q,[l.id]:Number(e.target.value)}))}/></label>)}<input type="hidden" name="lines" value={JSON.stringify(lineItems.map(l=>({id:l.id,quantity:quantities[l.id]??0})).filter(l=>l.quantity>0))}/></fieldset>}
  {reason&&<label className="block space-y-2 text-sm">دلیل یا شاهد خصوصی<textarea name="reason" required minLength={5} maxLength={1000} className="field-input"/></label>}
  <button disabled={pending||state.status==='success'} className="button-primary">{pending?'در حال ثبت…':label}</button>
  {state.message&&<p role={state.status==='error'?'alert':'status'} className="break-words leading-8">{state.message}</p>}
  {state.code==='CONFLICT'&&<button type="button" onClick={()=>window.location.reload()} className="underline">دریافت وضعیت تازه</button>}
 </form>;
}
