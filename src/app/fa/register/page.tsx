import { AuthPanel } from '../../../components/identity/auth-panel';
import { pageMetadata } from '../../../modules/seo/metadata';
export const metadata = pageMetadata('/fa/register', 'ثبت‌نام');
export default function Register() { return <AuthPanel registration />; }
