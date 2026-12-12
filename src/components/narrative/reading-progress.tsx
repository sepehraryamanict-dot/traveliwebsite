'use client';
import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import s from './reading-progress.module.css';
type Position={version:string;ratio:number};
const updated='traveli-reading-position';
export function parseReadingPosition(raw:string|null,version:string):Position|null{
 try{const value:unknown=raw?JSON.parse(raw):null;if(typeof value==='object'&&value!==null&&'version' in value&&value.version===version&&'ratio' in value&&typeof value.ratio==='number'&&Number.isFinite(value.ratio)&&value.ratio>=0&&value.ratio<=1)return {version,ratio:value.ratio};}catch{}
 return null;
}
function subscribe(callback:()=>void){window.addEventListener('storage',callback);window.addEventListener(updated,callback);return ()=>{window.removeEventListener('storage',callback);window.removeEventListener(updated,callback);};}
export function ReadingProgress({narrativeId,version,targetId='journey-reading-content'}:{narrativeId:string;version:string;targetId?:string}){
 const key=`traveli:reading:v1:${narrativeId}`;
 const raw=useSyncExternalStore(subscribe,()=>{try{return localStorage.getItem(key);}catch{return null;}},()=>null);
 const saved=parseReadingPosition(raw,version);const [ratio,setRatio]=useState(0);const [started,setStarted]=useState(false);const latest=useRef<number|null>(null);
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>|undefined;
  const store=()=>{if(latest.current===null)return;try{localStorage.setItem(key,JSON.stringify({version,ratio:latest.current}));window.dispatchEvent(new Event(updated));}catch{/* Reading remains usable without browser storage. */}};
  const scroll=()=>{clearTimeout(timer);timer=setTimeout(()=>{const target=document.getElementById(targetId);if(!target)return;const top=target.getBoundingClientRect().top+window.scrollY;const next=Math.min(1,Math.max(0,(window.scrollY-top)/Math.max(1,target.scrollHeight-window.innerHeight)));setRatio(next);if(next>.02){setStarted(true);latest.current=next;store();}},180);};
  window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('pagehide',store);
  return ()=>{clearTimeout(timer);store();window.removeEventListener('scroll',scroll);window.removeEventListener('pagehide',store);};
 },[key,version,targetId]);
 const resume=()=>{const target=document.getElementById(targetId);if(!target||!saved)return;setStarted(true);const top=target.getBoundingClientRect().top+window.scrollY;window.scrollTo({top:top+saved.ratio*Math.max(1,target.scrollHeight-window.innerHeight),behavior:'instant'});};
 const clear=()=>{try{localStorage.removeItem(key);window.dispatchEvent(new Event(updated));}catch{}setStarted(true);};
 return <div className={s.widget}><div className={s.progress} role="progressbar" aria-label="پیشرفت مطالعه" aria-valuenow={Math.round(ratio*100)} aria-valuemin={0} aria-valuemax={100}><span style={{width:`${ratio*100}%`}}/></div>{!started&&saved&&saved.ratio>.02&&saved.ratio<.98&&<div className={s.resume}><button type="button" onClick={resume}>ادامه از {Math.round(saved.ratio*100).toLocaleString('fa-IR')}٪ روایت</button><button type="button" onClick={clear}>پاک کردن نشان مطالعه</button><small>نشان مطالعه فقط در همین مرورگر نگهداری می‌شود.</small></div>}</div>;
}
