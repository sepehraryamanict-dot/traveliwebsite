import { AuthForm } from '../../../components/identity/auth-form';
import { pageMetadata } from '../../../modules/seo/metadata';
export const metadata = pageMetadata('/fa/register', 'ثبت‌نام');
export default function Register() { return <main className="mx-auto max-w-md px-6 py-14"><h1 className="text-3xl font-bold">ثبت‌نام</h1><AuthForm registration /></main>; }
