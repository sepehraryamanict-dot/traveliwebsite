import Link from 'next/link';
import {ArrowLeftIcon} from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import {packingEquipmentCollection} from '../../modules/products/domain/equipment-collections';
import {EquipmentStoryArt} from './equipment-story-art';

export function TravelEquipmentPackingCard() {
  return <section id="equipment-packing" className="equipment-sleep-section equipment-packing-section store-container" aria-labelledby="equipment-packing-title">
    <Link className="equipment-sleep-card equipment-cooking-card equipment-packing-card" href={`/fa/travel-shop?category=${packingEquipmentCollection.slug}#store-catalog`} aria-labelledby="equipment-packing-title" aria-describedby="equipment-packing-description">
      <EquipmentStoryArt name="packing" className="equipment-sleep-scene equipment-packing-scene" viewBox="620 75 1548 580" roundedFrame={{top:227,bottom:651}} softLeftEdge cleanHair/>
      <div className="equipment-sleep-copy">
        <div><h2 id="equipment-packing-title">{packingEquipmentCollection.title}</h2><p id="equipment-packing-description">کوله، کیف نظم‌دهنده و کیسهٔ فشرده‌سازی</p></div>
        <span className="equipment-sleep-link"><span>مشاهده</span><ArrowLeftIcon size={30} aria-hidden="true"/></span>
      </div>
    </Link>
  </section>;
}
