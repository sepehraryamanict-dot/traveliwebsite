import Image from 'next/image';
import Link from 'next/link';
import {ArrowLeftIcon} from '@phosphor-icons/react/dist/ssr/ArrowLeft';
const collections=[
 {slug:'tents',title:'چادرهای کمپینگ',copy:'برای شب‌های بیرون از خانه',image:'tent',label:'CAMP / 01'},
 {slug:'lighting',title:'روشنایی مسیر',copy:'همراهِ مسیر، پس از غروب',image:'headlamp',label:'EXPLORE / 02'},
 {slug:'hiking-boots',title:'کفش‌های کوهنوردی',copy:'قدم بعدی را مطمئن‌تر بردار',image:'boots',label:'TRAIL / 03'},
];
export function TravelEquipmentCollections(){return <nav className="equipment-collections store-container" aria-label="مجموعه‌های منتخب تجهیزات">{collections.map(item=><Link href={`/fa/travel-shop?category=${item.slug}#store-catalog`} className="equipment-collection" key={item.slug}><div className="equipment-collection-copy"><p lang="en" dir="ltr">{item.label}</p><h2>{item.title}</h2><span>{item.copy}</span><strong>مشاهدهٔ مجموعه <ArrowLeftIcon size={16} aria-hidden="true"/></strong></div><div className="equipment-collection-image"><Image src={`/images/travel-shop/technical-${item.image}-v1.png`} alt="" fill sizes="(max-width: 767px) 45vw, 18vw"/></div></Link>)}</nav>;}
