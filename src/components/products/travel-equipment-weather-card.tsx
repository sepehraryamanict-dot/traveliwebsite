import Link from 'next/link';
import {ArrowLeftIcon} from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import {weatherEquipmentCollection} from '../../modules/products/domain/equipment-collections';
import {EquipmentStoryArt} from './equipment-story-art';

export function TravelEquipmentWeatherCard() {
  return <section id="equipment-weather" className="equipment-sleep-section equipment-weather-section store-container" aria-labelledby="equipment-weather-title">
    <Link className="equipment-sleep-card equipment-cooking-card equipment-weather-card" href={`/fa/travel-shop?category=${weatherEquipmentCollection.slug}#store-catalog`} aria-labelledby="equipment-weather-title" aria-describedby="equipment-weather-description">
      <EquipmentStoryArt name="weather" className="equipment-sleep-scene equipment-weather-scene" viewBox="640 135 1528 538" assetVersion="v2" roundedFrame={{top:227,bottom:669}} softLeftEdge cleanHair/>
      <div className="equipment-sleep-copy">
        <div><h2 id="equipment-weather-title">{weatherEquipmentCollection.title}</h2><p id="equipment-weather-description">بادگیر، پوشاک لایه‌ای و کاور</p></div>
        <span className="equipment-sleep-link"><span>مشاهده</span><ArrowLeftIcon size={30} aria-hidden="true"/></span>
      </div>
    </Link>
  </section>;
}
