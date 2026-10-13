import { PublicNavigation } from '../../components/navigation/public-navigation';
import { PublicFooter } from '../../components/navigation/public-footer';
export default function PersianLayout({ children }: { children: React.ReactNode }) { return <><PublicNavigation />{children}<PublicFooter /></>; }
