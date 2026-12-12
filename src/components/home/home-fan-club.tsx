'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import { ArrowRightIcon } from '@phosphor-icons/react/dist/ssr/ArrowRight';
import { UsersThreeIcon } from '@phosphor-icons/react/dist/ssr/UsersThree';
import { LeafIcon } from '@phosphor-icons/react/dist/ssr/Leaf';
import { PlantIcon } from '@phosphor-icons/react/dist/ssr/Plant';
import { BookOpenIcon } from '@phosphor-icons/react/dist/ssr/BookOpen';
import { StorefrontIcon } from '@phosphor-icons/react/dist/ssr/Storefront';
import { HeartIcon } from '@phosphor-icons/react/dist/ssr/Heart';

const responsibilityAnchors = ['club', 'nature-cleanup', 'tree-planting', 'education', 'local-businesses', 'join'] as const;

const slides = [
  { id: 'welcome', label: 'باشگاه', title: 'جای تو در جمع ما خالی‌ست', body: 'کنار الی، برای طبیعت و مردم قدم برمی‌داریم.', action: 'آشنایی با باشگاه', chips: ['دورهمی‌ها', 'همراهی داوطلبانه', 'مزایای اعضا'], icon: UsersThreeIcon, alt: 'الی و اعضای باشگاه، در حال دعوت به همراهی', details: 'باشگاه هواداران الی، جمعی برای تجربه‌های مشترک، دوستی‌های تازه و همراهی در مسئولیت‌های اجتماعی است. اعضا می‌توانند در دورهمی‌ها و برنامه‌های داوطلبانه همراه شوند و از برنامه‌ها و خدمات ویژه باشگاه باخبر شوند.' },
  { id: 'cleanup', label: 'طبیعت پاک', title: 'خاطره ببریم؛ زباله نگذاریم', body: 'کنار هم، برای طبیعتی پاک‌تر قدم برمی‌داریم.', action: 'برنامه‌های پاکسازی', chips: ['جمع‌آوری', 'تفکیک پسماند', 'همراهی داوطلبانه'], icon: LeafIcon, alt: 'الی و اعضای باشگاه در حال جمع‌آوری زباله کنار رودخانه', details: 'پاکسازی طبیعت با حضور الی و اعضای باشگاه، همراه با جمع‌آوری، تفکیک و تحویل درست پسماند انجام می‌شود. برای هر برنامه تلاش می‌کنیم حامی هزینه رفت‌وآمد، تغذیه، لباس، دستکش و ماسک پیدا کنیم. زمان، محل، امکانات و حامی هر برنامه پس از نهایی‌شدن اعلام می‌شود.' },
  { id: 'planting', label: 'درختکاری', title: 'با هم ریشه می‌گیریم', body: 'نهال می‌کاریم و برای مراقبت از آن همراه می‌مانیم.', action: 'برنامه‌های کاشت و مراقبت', chips: ['کاشت آگاهانه', 'آبیاری', 'پیگیری رشد'], icon: PlantIcon, alt: 'الی و اعضای باشگاه در حال کاشت و آبیاری نهال', details: 'درختکاری با مشارکت اعضای باشگاه و تلاش برای جذب حامی مرتبط برگزار می‌شود. انتخاب گونه متناسب با منطقه و برنامه آبیاری و مراقبت، بخشی از هر فعالیت است تا همراهی ما پس از روز کاشت هم ادامه پیدا کند.' },
  { id: 'education', label: 'یادگیری', title: 'فرصت یادگیری را بیشتر کنیم', body: 'برای تهیه تبلت و لوازم‌التحریر، با گزارشی روشن همراه می‌شویم.', action: 'پویش‌ها و گزارش‌های مالی', chips: ['تبلت آموزشی', 'لوازم‌التحریر', 'گزارش شفاف'], icon: BookOpenIcon, alt: 'الی و اعضای باشگاه در حال آماده‌سازی تبلت و لوازم‌التحریر', details: 'هدف این پویش‌ها تهیه تبلت و لوازم‌التحریر موردنیاز کودکان مناطق کم‌برخوردار است. پیش از آغاز هر پویش، نیاز و هدف خرید مشخص می‌شود و گزارش مبالغ دریافت‌شده، خریدها، هزینه‌ها و تحویل منتشر خواهد شد. راه‌اندازی خیریه ثبت‌شده، برنامه آینده این مسیر است.' },
  { id: 'local', label: 'رونق محلی', title: 'کنار دست‌های سازنده', body: 'با کاهش کمیسیون فروش و آموزش برندینگ، همراه کسب‌وکارهای کوچک هستیم.', action: 'شرایط حمایت از کسب‌وکارها', chips: ['۳۰٪ کاهش کمیسیون', '۶۰٪ کاهش کمیسیون', 'آموزش برندینگ'], icon: StorefrontIcon, alt: 'الی در حال کمک به عکاسی محصولات یک کسب‌وکار محلی', details: 'حمایت از کسب‌وکارهای خانگی و مشاغل کوچک روستایی در دو مسیر پیش می‌رود: کاهش ۳۰ یا ۶۰ درصدی کمیسیون فروش و همراهی با مشاوره و آموزش برندینگ. شرایط، مدت و سطح حمایت برای هر کسب‌وکار مشخص می‌شود. برای معرفی کسب‌وکار خود با تراولی در ارتباط باشید.' },
  { id: 'join', label: 'همراه شو', title: 'با هم، ادامه‌اش می‌دهیم', body: 'به جمع هواداران الی بپیوند؛ تجربه بساز و در اتفاق‌های خوب همراه شو.', action: 'عضویت در باشگاه الی', chips: ['اولویت دورهمی‌ها', 'کارگاه‌های اختصاصی', 'پیشنهادهای ویژه'], icon: HeartIcon, alt: 'الی و جمع ایستاده اعضای باشگاه در حال دعوت به عضویت', details: 'برای درخواست عضویت و اطلاع از برنامه‌های پیش‌روی باشگاه با تراولی در ارتباط باش. علاقه‌مندی‌ها و شیوه همراهی خود را معرفی کن تا درباره برنامه‌ها و خدمات اعضا گفت‌وگو کنیم.' },
];

/** The window keeps its native vertical scroll; only this sticky viewport moves rightward through the panels. */
export function HomeFanClub() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const root = section.current, rail = track.current;
    if (!root || !rail) return;
    const desktop = window.matchMedia('(min-width: 961px) and (min-height: 680px)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let enabled = false;
    const update = () => {
      frame = 0;
      if (!enabled) return;
      const distance = rail.scrollWidth - rail.clientWidth;
      const offset = Math.max(0, Math.min(distance, -root.getBoundingClientRect().top));
      rail.scrollLeft = offset;
      setActive(Math.min(slides.length - 1, Math.round(offset / rail.clientWidth)));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const resize = () => {
      enabled = desktop.matches && !reduced.matches;
      root.dataset.pinned = String(enabled);
      setPinned(enabled);
      root.style.height = enabled ? `${window.innerHeight + rail.clientWidth * (slides.length - 1)}px` : '';
      if (!enabled) rail.scrollLeft = 0;
      schedule();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(rail);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', resize);
    desktop.addEventListener('change', resize);
    reduced.addEventListener('change', resize);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', resize);
      desktop.removeEventListener('change', resize);
      reduced.removeEventListener('change', resize);
    };
  }, []);


  function goTo(index: number) {
    const root = section.current, rail = track.current;
    if (!root || !rail) return;
    if (pinned) window.scrollTo({ top: window.scrollY + root.getBoundingClientRect().top + index * rail.clientWidth, behavior: 'instant' });
    else document.getElementById(`fanclub-${slides[index].id}`)?.scrollIntoView({ behavior: 'instant', block: 'start' });
    setActive(index);
  }

  return <section id="home-fan-club" className="home-fanclub" ref={section} aria-labelledby="home-fanclub-title" data-pinned={pinned}>
    <h2 id="home-fanclub-title" className="sr-only">مسئولیت اجتماعی و باشگاه هواداران الی</h2>
    <div className="home-fanclub-stage">
      <div className="home-fanclub-track" ref={track} dir="ltr">
        {slides.map((slide, index) => {
          const Icon = slide.icon;
          return <article id={`fanclub-${slide.id}`} key={slide.id} className="home-fanclub-slide" dir="rtl" aria-labelledby={`fanclub-title-${slide.id}`} inert={pinned && active !== index}>
            <div className="home-fanclub-copy">
              <p className="home-fanclub-kicker"><span><Icon size={25} aria-hidden="true" /></span>باشگاه هواداران الی</p>
              <h3 id={`fanclub-title-${slide.id}`}>{slide.title}</h3>
              <p className="home-fanclub-description">{slide.body}</p>
              <Link className="home-fanclub-primary" href={`/fa/social-responsibility#${responsibilityAnchors[index]}`}>{slide.action}<span><ArrowLeftIcon size={28} aria-hidden="true" /></span></Link>
              {index === 5 && <Link className="home-fanclub-sponsor" href="/fa/social-responsibility#sponsors">حامی یک برنامه می‌شوم</Link>}
              <ul className="home-fanclub-chips" aria-label="حوزه‌های همراهی">{slide.chips.map(chip => <li key={chip}>{chip}</li>)}</ul>
            </div>
            <div className="home-fanclub-art"><Image src={`/images/home/fanclub/${index + 1}.webp`} alt={slide.alt} width={index === 0 ? 1513 : index === 1 ? 1463 : 1000} height={index === 0 ? 1040 : index === 1 ? 1075 : 941} sizes="(max-width: 960px) 95vw, 60vw" className="home-fanclub-image" loading="lazy" /></div>
          </article>;
        })}
      </div>
      <div className="home-fanclub-controls" dir="rtl">
        <nav className="home-fanclub-steps" aria-label="برگه‌های مسئولیت اجتماعی">
          {slides.map((slide, index) => <button key={slide.id} type="button" aria-label={`نمایش ${slide.label}`} aria-current={active === index ? 'step' : undefined} onClick={() => goTo(index)}><span>{String(index + 1).padStart(2, '۰').replace(/[0-9]/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)])}</span><span className="home-fanclub-step-label">{slide.label}</span></button>)}
        </nav>
        <div className="home-fanclub-move">
          <button type="button" onClick={() => goTo(Math.max(0, active - 1))} disabled={active === 0} aria-label="برگه قبلی"><ArrowLeftIcon size={22} /></button>
          <button type="button" onClick={() => goTo(Math.min(slides.length - 1, active + 1))} disabled={active === slides.length - 1} aria-label="برگه بعدی"><ArrowRightIcon size={22} /></button>
          <a href="#home-contact">ارتباط با ما <span aria-hidden="true">↓</span></a>
        </div>
      </div>
    </div>
  </section>;
}
