import {HomeGearElySlides} from './home-gear-ely-slides';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowLeftIcon} from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import {BackpackIcon} from '@phosphor-icons/react/dist/ssr/Backpack';
import {MountainsIcon} from '@phosphor-icons/react/dist/ssr/Mountains';
import {TentIcon} from '@phosphor-icons/react/dist/ssr/Tent';
import {WrenchIcon} from '@phosphor-icons/react/dist/ssr/Wrench';
import {HomeGearScene} from './home-gear-scene';

const routes = [
  ['کوهنوردی', 'hiking', MountainsIcon],
  ['کمپینگ', 'camping', TentIcon],
  ['ابزار', 'gadgets-tools', WrenchIcon],
] as const;

export function HomeGear() {
  return <section className="home-store-section home-store-gear home-gear-editorial" aria-labelledby="home-store-gear">
    <div className="home-container home-gear-shell">
      <div className="home-gear-layout">
        <div className="home-gear-copy">
          <p className="home-gear-kicker"><BackpackIcon size={20} aria-hidden="true"/>برای مسیر بعدی تو</p>
          <h2 id="home-store-gear">تجهیزات سفر<span>سبک‌تر برو.<br/>بیشتر کشف کن.</span></h2>
          <Link className="home-gear-primary" href="/fa/travel-shop">دیدن تجهیزات<span><ArrowLeftIcon size={22} aria-hidden="true"/></span></Link>
          <nav className="home-gear-categories" aria-label="دسته‌های تجهیزات سفر">
            {routes.map(([label, slug, Icon]) => <Link key={slug} href={`/fa/travel-shop?category=${slug}`}><Icon size={23} aria-hidden="true"/>{label}</Link>)}
          </nav>
        </div>
        <HomeGearScene>
          <div className="home-ely-composition" role="img" aria-label="الی در میان تجهیزات سفر؛ کوله، کیسه خواب، قمقمه و زیرانداز">
          <div className="home-ely-layer home-ely-camp" style={{left: '28.426092160383003%', top: '0%', width: '43.08797127468581%', height: '31.34962805526036%'}}><Image src="/images/home/ely-gear-v1/camp-clean.webp" alt="" fill sizes="(max-width: 700px) 100vw, 60vw" /></div>
          <HomeGearElySlides />
          <div className="home-ely-layer home-ely-backpack home-ely-product" style={{left: '15.559545182525433%', top: '22.316684378320936%', width: '18.2525433871933%', height: '40.38257173219979%'}}><Image src="/images/home/ely-gear-v1/backpack-clean.webp" alt="" fill sizes="(max-width: 700px) 100vw, 60vw" /></div>
          <div className="home-ely-layer home-ely-sleeping-bag home-ely-product" style={{left: '64.33273488928786%', top: '21.253985122210413%', width: '18.850987432675044%', height: '42.507970244420825%'}}><Image src="/images/home/ely-gear-v1/sleeping-bag-clean.webp" alt="" fill sizes="(max-width: 700px) 100vw, 60vw" /></div>
          <div className="home-ely-layer home-ely-stanley home-ely-product" style={{left: '3.5906642728904847%', top: '43.57066950053135%', width: '7.480550568521843%', height: '29.75557917109458%'}}><Image src="/images/home/ely-gear-v1/stanley-clean.webp" alt="" fill sizes="(max-width: 700px) 100vw, 60vw" /></div>
          <div className="home-ely-layer home-ely-mat home-ely-product" style={{left: '84.08138839018552%', top: '43.57066950053135%', width: '12.268102932375822%', height: '29.75557917109458%'}}><Image src="/images/home/ely-gear-v1/mat-clean.webp" alt="" fill sizes="(max-width: 700px) 100vw, 60vw" /></div>
          </div>
        </HomeGearScene>
      </div>
    </div>
  </section>;
}
