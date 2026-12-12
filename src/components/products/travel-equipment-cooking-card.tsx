import Link from 'next/link';
import {ArrowLeftIcon} from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import {EquipmentStoryArt} from './equipment-story-art';

export function TravelEquipmentCookingCard() {
  return <section id="equipment-cooking" className="equipment-sleep-section equipment-cooking-section store-container" aria-labelledby="equipment-cooking-title">
    <Link className="equipment-sleep-card equipment-cooking-card equipment-cookware-card" href="/fa/travel-shop?category=cookware#store-catalog" aria-labelledby="equipment-cooking-title" aria-describedby="equipment-cooking-description">
      <EquipmentStoryArt name="cooking" className="equipment-sleep-scene equipment-cooking-scene" viewBox="640 222 1528 361" roundedFrame={{top:227,bottom:580}} softLeftEdge/>
      <div className="equipment-sleep-copy">
        <div><h2 id="equipment-cooking-title">آشپزخانهٔ کمپ</h2><p id="equipment-cooking-description">اجاق، ظروف و ابزار پخت‌وپز</p></div>
        <span className="equipment-sleep-link"><span>مشاهده</span><ArrowLeftIcon size={30} aria-hidden="true"/></span>
      </div>
    </Link>
  </section>;
}
