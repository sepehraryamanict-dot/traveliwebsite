import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import { homeCardDefaults, type HomeCardCopy } from './home-card-defaults';

const artSizes = '(max-width: 600px) 32vw, (max-width: 900px) 22vw, 15vw';

export function HomeShortcuts({ copy = [] }: { copy?: HomeCardCopy[] }) {
  return (
    <nav className="home-container home-shortcuts" aria-label="میانبرهای تراولی" dir="rtl">
      {homeCardDefaults.map(card => {
        const { title, subtitle } = copy.find(item => item.id === card.id) ?? card;
        return (
          <Link key={card.id} href={card.href} data-card={card.id} className={`home-shortcut home-shortcut--${card.color}`}>
            <span className="home-shortcut-copy">
              <strong>{title}</strong>
              {subtitle && <small>{subtitle}</small>}
            </span>
            <span className="home-shortcut-art" aria-hidden="true">
              <Image className="home-shortcut-art-base" src={`/images/home/shortcuts/${card.id}.webp`} alt="" width={384} height={384} sizes={artSizes} />
              {(card.id === 'stays' || card.id === 'gallery') && (
                <Image className="home-shortcut-art-next" src={`/images/home/shortcuts/${card.id}-hover.webp`} alt="" width={384} height={384} sizes={artSizes} loading="eager" />
              )}
            </span>
            <ArrowLeftIcon className="home-shortcut-arrow" size={20} weight="bold" aria-hidden="true" />
          </Link>
        );
      })}
    </nav>
  );
}
