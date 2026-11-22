'use client';

import { toggleTheme, useHomeDark } from './home-theme';
import { HomeLanguageToggle } from './home-language-toggle';

export function HomeHeroPreferences() {
  const dark = useHomeDark();
  return (
    <div className="home-hero-preferences" dir="ltr">
      <HomeLanguageToggle locale="fa" />
      <button className="home-theme-toggle" type="button" aria-label="حالت شب" aria-pressed={dark} onClick={toggleTheme} dir="rtl">
        <span className="home-theme-landscape" aria-hidden="true">
          <span className="home-theme-night-sky" />
          <span className="home-theme-sun" />
          <span className="home-theme-moon" />
          <span className="home-theme-hill home-theme-hill--back" />
          <span className="home-theme-hill home-theme-hill--front" />
          <span className="home-theme-river" />
          <span className="home-theme-tree home-theme-tree--near" />
          <span className="home-theme-tree home-theme-tree--far" />
          <span className="home-theme-orb" />
        </span>
      </button>
    </div>
  );
}
