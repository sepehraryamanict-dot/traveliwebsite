import { AuthPanel } from '../../../components/identity/auth-panel';
import { pageMetadata } from '../../../modules/seo/metadata';
export const metadata = pageMetadata('/fa/login', 'ورود');
export default function Login() { return <AuthPanel />; }
