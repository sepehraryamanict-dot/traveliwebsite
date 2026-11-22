import Image from 'next/image';
import Link from 'next/link';
import {ArrowLeftIcon} from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import {PaintBrushIcon} from '@phosphor-icons/react/dist/ssr/PaintBrush';
import {GiftIcon} from '@phosphor-icons/react/dist/ssr/Gift';
import {SealCheckIcon} from '@phosphor-icons/react/dist/ssr/SealCheck';
import {HomeGearScene} from './home-gear-scene';

const artwork = '/images/home/souvenir-bazaar-v1.webp';
const sizes = '(max-width: 700px) 100vw, (max-width: 1100px) 62vw, 900px';

export function HomeSouvenirs() {
  return <section className="home-store-section home-store-souvenirs home-gear-editorial home-souvenir-gateway" aria-labelledby="home-store-souvenirs">
    <div className="home-container home-souvenir-layout">
      <div className="home-gear-copy home-souvenir-copy">
        <h2 id="home-store-souvenirs">سوغات</h2>
        <p>یادگاری‌هایی از مقصد،<br/>فرهنگ و دست‌های سازنده.</p>
        <Link href="/fa/souvenirs" className="home-gear-primary">کشف سوغات<span><ArrowLeftIcon size={23} aria-hidden="true"/></span></Link>
        <nav className="home-gear-categories" aria-label="دسته‌های سوغات">
          <Link href="/fa/souvenirs?category=handcraft#souvenir-catalog"><PaintBrushIcon size={23} aria-hidden="true"/>صنایع دستی</Link>
          <Link href="/fa/souvenirs#souvenir-catalog"><GiftIcon size={23} aria-hidden="true"/>سوغات</Link>
          <Link href="/fa/souvenirs#eli-picks"><SealCheckIcon size={23} aria-hidden="true"/>منتخب الی</Link>
        </nav>
      </div>
      <HomeGearScene variant="souvenir">
        <div className="home-souvenir-art">
          <Image src={artwork} alt="الی در پیش‌زمینه بازارچه مفهومی سوغات ایران؛ صنایع دستی، پارچه‌های دست‌باف و خوراکی‌های محلی" fill sizes={sizes}/>
          <span className="home-souvenir-tassels" aria-hidden="true"><Image src={artwork} alt="" fill sizes={sizes}/></span>
          <span className="home-souvenir-blink" aria-hidden="true"><Image src="/images/home/souvenir-blink-v1.webp" alt="" fill sizes={sizes}/></span>
          {[1, 2, 3, 4].map(lamp => <span key={lamp} className={`home-souvenir-lamp home-souvenir-lamp--${lamp}`} aria-hidden="true"><Image src="/images/home/souvenir-lamps-off-v2.webp" alt="" fill sizes={sizes}/></span>)}
        </div>
      </HomeGearScene>
    </div>
  </section>;
}
