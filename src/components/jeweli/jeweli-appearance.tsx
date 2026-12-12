'use client';
import type {ReactNode} from 'react';
import {toggleTheme,useHomeDark} from '../home/home-theme';
import {MoonIcon} from '@phosphor-icons/react/dist/ssr/Moon';
import {SunIcon} from '@phosphor-icons/react/dist/ssr/Sun';

export function JeweliAppearance({children}:{children:ReactNode}){
 const dark=useHomeDark();
 return <div className="jeweli-appearance" data-jeweli-theme={dark?'dark':'light'}>{children}</div>;
}
export function JeweliThemeToggle(){
 const dark=useHomeDark();
 return <button type="button" className="jeweli-theme-toggle" aria-label={dark?'فعال کردن حالت روز':'فعال کردن حالت شب'} aria-pressed={dark} onClick={toggleTheme} title={dark?'حالت روز':'حالت شب'}>{dark?<SunIcon size={20} aria-hidden="true"/>:<MoonIcon size={20} aria-hidden="true"/>}<span className="sr-only">تغییر حالت روز و شب</span></button>;
}
