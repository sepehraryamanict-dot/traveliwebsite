import Link from 'next/link';
import {ArrowLeftIcon} from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import {hydrationEquipmentCollection} from '../../modules/products/domain/equipment-collections';
import {EquipmentStoryArt} from './equipment-story-art';

export function TravelEquipmentHydrationCard() {
  return <section id="equipment-hydration" className="equipment-sleep-section equipment-hydration-section store-container" aria-labelledby="equipment-hydration-title">
    <Link className="equipment-sleep-card equipment-cooking-card equipment-hydration-card" href={`/fa/travel-shop?category=${hydrationEquipmentCollection.slug}#store-catalog`} aria-labelledby="equipment-hydration-title" aria-describedby="equipment-hydration-description">
      <EquipmentStoryArt name="hydration" className="equipment-sleep-scene equipment-hydration-scene" viewBox="640 140 1528 460" assetVersion="v2" roundedFrame={{top:227,bottom:597}} softLeftEdge cleanHair/>
      <div className="equipment-sleep-copy">
        <div><h2 id="equipment-hydration-title">{hydrationEquipmentCollection.title}</h2><p id="equipment-hydration-description">قمقمه، فلاسک و کیسهٔ آب</p></div>
        <span className="equipment-sleep-link"><span>مشاهده</span><ArrowLeftIcon size={30} aria-hidden="true"/></span>
      </div>
    </Link>
  </section>;
}
