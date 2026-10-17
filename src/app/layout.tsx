import type { Metadata } from 'next';
import './globals.css';
import './storefronts.css';
export const metadata: Metadata = { title: 'TRAVELI', description: 'سفر، تجربه و روایت' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="fa" dir="rtl"><body>{children}</body></html>;
}
