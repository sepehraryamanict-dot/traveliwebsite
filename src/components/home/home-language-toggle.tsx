'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const slideDuration = 550;
const locales = {
  fa: { href: '/fa' },
  en: { href: '/en/coming-soon' },
} as const;

export function HomeLanguageToggle({ locale }: { locale: keyof typeof locales }) {
  const router = useRouter();
  const [selected, setSelected] = useState(locale);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const target = locale === 'fa' ? 'en' : 'fa';

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  return (
    <Link
      className="home-language-toggle"
      data-locale={selected}
      href={locales[target].href}
      hrefLang={target}
      aria-label={locale === 'fa' ? 'رفتن به نسخهٔ انگلیسی' : 'Switch to Persian'}
      onNavigate={event => {
        if (timer.current !== null) {
          event.preventDefault();
          return;
        }
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        event.preventDefault();
        setSelected(target);
        timer.current = setTimeout(() => router.push(locales[target].href), slideDuration);
      }}
    >
      <span className="home-theme-landscape home-language-landscape" aria-hidden="true">
        <span className="home-language-scene home-language-scene--fa" />
        <span className="home-language-scene home-language-scene--en" />
        <span className="home-theme-orb home-language-orb" lang={selected}>{selected.toUpperCase()}</span>
      </span>
    </Link>
  );
}
