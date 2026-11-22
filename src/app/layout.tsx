import type { Metadata } from 'next';
import './globals.css';
import './storefronts.css';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/600.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/vazirmatn/800.css';
import './home.css';
import './stays.css';
import './tours.css';
import './navigation-layout.css';
import './home-responsive.css';
import './home-gear.css';
import './home-stays.css';
import './home-souvenirs.css';
import './home-tours.css';
import './home-preferences.css';
import './destinations.css';
import 'leaflet/dist/leaflet.css';
export const metadata: Metadata = { title: 'TRAVELI', description: 'سفر، تجربه و روایت' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="fa" dir="rtl"><body>{children}</body></html>;
}
