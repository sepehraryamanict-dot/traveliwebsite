import Link from 'next/link';
import {ArrowLeftIcon} from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import {sleepEquipmentCollection} from '../../modules/products/domain/equipment-collections';
import {EquipmentStoryArt} from './equipment-story-art';

export function TravelEquipmentSleepCard() {
  return <section id="equipment-sleep" className="equipment-sleep-section store-container" aria-labelledby="equipment-sleep-title">
    <Link className="equipment-sleep-card" href={`/fa/travel-shop?category=${sleepEquipmentCollection.slug}#store-catalog`} aria-labelledby="equipment-sleep-title" aria-describedby="equipment-sleep-description">
      <EquipmentStoryArt name="sleep" className="equipment-sleep-scene equipment-rest-scene" viewBox="640 222 1528 274" roundedFrame={{top:227,bottom:491}} softLeftEdge/>
      <div className="equipment-sleep-copy">
        <div><h2 id="equipment-sleep-title">{sleepEquipmentCollection.title}</h2><p id="equipment-sleep-description">کیسه‌خواب، زیرانداز و بالش سفری</p></div>
        <span className="equipment-sleep-link"><span>مشاهده</span><ArrowLeftIcon size={30} aria-hidden="true"/></span>
      </div>
    </Link>
  </section>;
}

