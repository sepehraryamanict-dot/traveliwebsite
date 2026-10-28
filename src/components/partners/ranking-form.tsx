'use client';
import {useActionState} from 'react';
import {rankingCommand} from '../../app/fa/admin/partner-ranking/actions';
export function RankingForm({intent,id='',version=0,requestKey,label,reason=false,children}:{intent:string;id?:string;version?:number;requestKey:string;label:string;reason?:boolean;children?:React.ReactNode}){
 const [state,action,pending]=useActionState(rankingCommand,{status:'idle' as const});
 return <form action={action} className="my-5 min-w-0 space-y-4 rounded-2xl border border-line p-5"><h3 className="font-bold">{label}</h3><input type="hidden" name="intent" value={intent}/><input type="hidden" name="id" value={id}/><input type="hidden" name="version" value={version}/><input type="hidden" name="requestKey" value={state.requestKey??requestKey}/>{children}{reason&&<label className="block">دلیل خصوصی<input className="field-input mt-2" name="reason" required minLength={5} maxLength={2000}/></label>}<button className="button-primary" disabled={pending}>{pending?'در حال ثبت…':label}</button>{state.message&&<p role={state.status==='error'?'alert':'status'} className="break-words leading-8">{state.message}</p>}</form>;
}
