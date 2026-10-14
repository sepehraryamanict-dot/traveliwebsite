'use client';
import {useState} from 'react';

/** A refreshed page may update pristine fields, but cannot rebase a retained edit. */
export function useRetainedDraft<Values extends Record<string,string>>(version:number,values:Values){
 const [draft,setDraft]=useState({version,values,dirty:false});
 if(!draft.dirty&&draft.version!==version)setDraft({version,values,dirty:false});
 return {...draft,
  edit:(name:keyof Values,value:string)=>setDraft(current=>({...current,values:{...current.values,[name]:value},dirty:true})),
  acknowledge:(savedVersion:number)=>setDraft(current=>({...current,version:savedVersion,dirty:false})),
 };
}
