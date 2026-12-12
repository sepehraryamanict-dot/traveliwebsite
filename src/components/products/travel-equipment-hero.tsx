import Image from 'next/image';
import Link from 'next/link';
import {ArrowLeftIcon} from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import {MountainsIcon} from '@phosphor-icons/react/dist/ssr/Mountains';
import {TentIcon} from '@phosphor-icons/react/dist/ssr/Tent';
import {WavesIcon} from '@phosphor-icons/react/dist/ssr/Waves';
import {BarbellIcon} from '@phosphor-icons/react/dist/ssr/Barbell';
import {WrenchIcon} from '@phosphor-icons/react/dist/ssr/Wrench';
const categoryIcons={hiking:MountainsIcon,camping:TentIcon,'water-sports':WavesIcon,'yoga-sports':BarbellIcon,'gadgets-tools':WrenchIcon};

export function TravelEquipmentHero({categories}:{categories:{id:string;slug:string;name:string}[]}){
 return <section className="equipment-photo-hero" aria-labelledby="equipment-heading">
  <div className="equipment-photo-stage">
   <Image className="equipment-photo-image" src="/images/travel-shop/eli-mountain-hero-v1.png" alt="الی در کوهستان، کنار تجهیزات کمپینگ و آبشارهای پلکانی فیروزه‌ای" width={1672} height={941} sizes="100vw" preload unoptimized/>
   <div className="equipment-photo-copy">
    <p className="equipment-eyebrow" dir="ltr" lang="en">TRAVEL SHOP <span>/</span> EQUIPMENT</p>
    <h1 id="equipment-heading">تجهیزات سفر<br/><span>برای مسیرِ پیش رو</span></h1>
    <p className="equipment-description">همراه‌های مسیرت را آگاهانه انتخاب کن.</p>
   </div>
   <div className="equipment-photo-actions">
    <a className="equipment-secondary" style={{backdropFilter:'blur(var(--equipment-guide-blur))',WebkitBackdropFilter:'blur(var(--equipment-guide-blur))'}} href="#store-guide">راهنمای انتخاب</a>
    <a className="equipment-primary" href="#store-catalog">تجهیزات سفر <ArrowLeftIcon size={23} aria-hidden="true"/></a>
   </div>
  </div>
  <nav className="equipment-categories store-container" aria-label="انتخاب دستهٔ محصول">{categories.map(category=>{const Icon=categoryIcons[category.slug as keyof typeof categoryIcons]??WrenchIcon;return <Link key={category.id} href={`/fa/travel-shop?category=${category.slug}#store-catalog`}><Icon size={23} aria-hidden="true"/>{category.name}</Link>;})}</nav>
 </section>;
}


