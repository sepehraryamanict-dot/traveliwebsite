import React from 'react';
import Image from 'next/image';
import s from './experience-pages.module.css';
export const experiencePhotoSlots=['experience-hero','experience-nature','experience-food','experience-culture','experience-walking','experience-photography','experience-closeup-wide','experience-closeup-detail','experience-closeup-moment','experience-closing'] as const;
export type ExperiencePhotoSlot=typeof experiencePhotoSlots[number];
export type ExperienceAssets=Partial<Record<ExperiencePhotoSlot,string>>;
export function ExperiencePhoto({slot,src,alt,priority=false}:{slot:ExperiencePhotoSlot|'experience-cover';src?:string;alt:string;priority?:boolean}){
 return <figure className={s.photo} data-experience-photo={slot}>{src?<Image src={src} alt={alt} width={1600} height={1100} unoptimized loading={priority?'eager':'lazy'} fetchPriority={priority?'high':undefined}/>:<div className={s.photoEmpty} role="img" aria-label={`قاب تصویر ${alt}؛ در انتظار عکس`}><span className={s.frameMark} aria-hidden="true"/><span>قاب تصویر</span><strong>{alt}</strong><small>در انتظار عکس</small></div>}</figure>;
}
