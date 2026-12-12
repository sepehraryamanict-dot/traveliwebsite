import Link from 'next/link';
import Image from 'next/image';
import {MapPinIcon} from '@phosphor-icons/react/dist/ssr/MapPin';
import {ArrowLeftIcon} from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import type {PublicDestination} from '../../modules/destinations/infrastructure/published';

export function DestinationCard({item, selected, onSelect}: {item: PublicDestination; selected?: boolean; onSelect?: () => void}) {
  return <article id={onSelect ? 'destination-' + item.id : undefined} tabIndex={-1} className={'destination-card' + (selected ? ' is-selected' : '')}>
    {item.media[0] ? <figure>
      <Image src={'/api/destinations/' + item.id + '/media/' + item.media[0].mediaId} alt={item.media[0].alt} width={640} height={480} unoptimized />
      <figcaption>{item.media[0].attribution}</figcaption>
    </figure> : <div className="destination-card-art" aria-hidden="true"><MapPinIcon size={40} /></div>}
    <div className="destination-card-content">
      <p className="destination-kicker">{item.geography.country.name}{item.geography.region ? ' / ' + item.geography.region.name : ''}</p>
      <h3><Link href={item.href}>{item.title}</Link></h3>
      <p className="destination-card-description">{item.introduction}</p>
      {item.photographyNotes && item.categories.includes('PHOTOGRAPHY') && <p className="destination-card-note">{item.photographyNotes}</p>}
      {item.accessNotes && item.categories.includes('PRISTINE') && <p className="destination-card-note">{item.accessNotes}</p>}
      <div className="destination-card-actions">
        <Link href={item.href}>کشف مقصد<ArrowLeftIcon size={18} aria-hidden="true" /></Link>
        {onSelect && item.location.mode !== 'HIDDEN' && <button type="button" onClick={onSelect}><MapPinIcon size={18} aria-hidden="true" />روی نقشه</button>}
      </div>
      {item.location.mode === 'APPROXIMATE' && <small>موقعیت عمومی تقریبی است</small>}
    </div>
  </article>;
}
