import {AccountNavigation} from '../../../components/account/navigation';
import {ProtectedAccountLinks} from '../../../components/protected-commerce/account-links';
export default function AccountLayout({children}:{children:React.ReactNode}){return <><AccountNavigation/><ProtectedAccountLinks/>{children}</>;}
