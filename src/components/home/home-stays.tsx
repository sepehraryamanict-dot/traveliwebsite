import Image from 'next/image';
import Link from 'next/link';
import {ArrowRightIcon} from '@phosphor-icons/react/dist/ssr/ArrowRight';
import {BuildingsIcon} from '@phosphor-icons/react/dist/ssr/Buildings';
import {LeafIcon} from '@phosphor-icons/react/dist/ssr/Leaf';
import {HouseLineIcon} from '@phosphor-icons/react/dist/ssr/HouseLine';
import {HomeGearScene} from './home-gear-scene';

const categories = [['هتل‌ها', 'HOTEL', BuildingsIcon], ['بوم‌گردی', 'ECO_LODGE', LeafIcon], ['ویلاها', 'VILLA', HouseLineIcon]] as const;

export function HomeStays() {
  return <section className="home-store-section home-store-stays home-gear-editorial home-stay-gateway" aria-labelledby="home-store-stays">
    <div className="home-container home-stay-layout">
      <HomeGearScene variant="stay">
        <div className="home-stay-clouds"><Image src="/images/home/stay-clouds-v1.webp" alt="" fill sizes="(max-width: 700px) 70vw, 550px"/></div>
        <div className="home-stay-building"><div className="home-stay-courtyard-art">
          <Image src="/images/home/stay-courtyard-clean-v4.webp" alt="نمای مفهومی اقامتگاه ایرانی با حیاط و حوض؛ تصویر اقامتگاه واقعی نیست" fill sizes="(max-width: 700px) 100vw, (max-width: 1100px) 60vw, 850px"/>
          <div className="home-stay-foliage home-stay-foliage--tree" aria-hidden="true">
            <span className="home-stay-tree-trunk"><Image src="/images/home/stay-pomegranate-v1.webp" alt="" fill sizes="(max-width: 700px) 100vw, 850px"/></span>
            <span className="home-stay-tree-crown"><Image src="/images/home/stay-pomegranate-v1.webp" alt="" fill sizes="(max-width: 700px) 100vw, 850px"/></span>
          </div>
          <span className="home-stay-foliage home-stay-foliage--shrub" aria-hidden="true"><Image src="/images/home/stay-shrub-v1.webp" alt="" fill sizes="(max-width: 700px) 20vw, 180px"/></span>
          <span className="home-stay-pot-front" aria-hidden="true"><Image src="/images/home/stay-courtyard-clean-v4.webp" alt="" fill sizes="(max-width: 700px) 100vw, (max-width: 1100px) 60vw, 850px"/></span>
        </div></div>
        <div className="home-stay-water" aria-hidden="true"/>
        <div className="home-stay-eli"><Image src="/images/home/stay-eli-v1.webp" alt="الی در لباس محلی" fill sizes="(max-width: 700px) 28vw, 240px"/></div>
      </HomeGearScene>
      <div className="home-gear-copy home-stay-copy">
        <h2 id="home-store-stays">اقامتگاه‌ها<span>جایی برای ماندن<br/>فرصتی برای کشف</span></h2>
        <Link href="/fa/stays" className="home-gear-primary"><span><ArrowRightIcon size={22} aria-hidden="true"/></span>دیدن اقامتگاه‌ها</Link>
        <nav className="home-gear-categories" aria-label="دسته‌های اقامتگاه">{categories.map(([label, type, Icon]) => <Link key={type} href={`/fa/stays?type=${type}`}><Icon size={23} aria-hidden="true"/>{label}</Link>)}</nav>
      </div>
    </div>
  </section>;
}
