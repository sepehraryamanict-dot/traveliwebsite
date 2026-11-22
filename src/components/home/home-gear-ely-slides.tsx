'use client';
import Image from 'next/image';
import {useEffect,useRef,useState} from 'react';
const slides=['ely-clean-final1.webp','ely-clean-final2.webp','ely-clean-final3.webp','ely-clean-final4.webp'];
export function HomeGearElySlides(){
 const ref=useRef<HTMLDivElement>(null); const [active,setActive]=useState(0);
 useEffect(()=>{const el=ref.current;if(!el)return; const motion=matchMedia('(prefers-reduced-motion: reduce)');const timer=setInterval(()=>{const scene=el.closest('.home-gear-visual');if(!motion.matches&&!document.hidden&&scene?.getAttribute('data-in-view')==='true'&&scene.getAttribute('data-paused')==='false')setActive(n=>(n+1)%slides.length);},4000);return()=>clearInterval(timer);},[]);
 return <div ref={ref} className="home-ely-layer home-ely-ely" style={{left:'33.51286654697786%',top:'28.161530286928798%',width:'32.31597845601436%',height:'71.83846971307119%'}}>{slides.map((src,i)=><Image key={src} src={'/images/home/ely-gear-v1/'+src} alt="" fill loading="eager" sizes="(max-width:700px) 33vw, 20vw" className={'home-ely-pose'+(i===active?' is-active':'')} data-slide={i+1} />)}</div>;
}
