'use client';
import {MoonIcon} from '@phosphor-icons/react/dist/ssr/Moon';
import {SunIcon} from '@phosphor-icons/react/dist/ssr/Sun';
import {toggleTheme,useHomeDark} from '../home/home-theme';

export function TravelThemeToggle(){
 const dark=useHomeDark();
 return <button type="button" className="travel-theme-toggle" aria-label={dark?'فعال کردن حالت روز':'فعال کردن حالت شب'} aria-pressed={dark} onClick={toggleTheme}>{dark?<SunIcon size={21} aria-hidden="true"/>:<MoonIcon size={21} aria-hidden="true"/>}<span className="sr-only">{dark?'حالت روز':'حالت شب'}</span></button>;
}
