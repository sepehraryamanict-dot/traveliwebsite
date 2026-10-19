import { BrandLogo } from '../navigation/brand-logo';
import { AuthForm } from './auth-form';
export function AuthPanel({ registration = false }: { registration?: boolean }) {
  return <main className="mx-auto grid max-w-6xl gap-12 px-6 py-10 sm:py-16 lg:grid-cols-2 lg:items-center">
    <section className="surface-card mx-auto w-full max-w-lg p-6 sm:p-10" aria-labelledby="auth-title"><p className="mb-5 inline-flex rounded-full bg-primary-soft px-3 py-2 text-xs font-bold">{registration ? 'شروع یک همراهی تازه' : 'خوش آمدید'}</p><h1 id="auth-title" className="text-3xl font-bold">{registration ? 'ثبت‌نام' : 'ورود'}</h1><p className="mt-4 text-sm leading-7 text-muted">{registration ? 'حساب خود را بسازید و روایت‌های سفر را دنبال کنید.' : 'به حساب خود وارد شوید و کشف را ادامه دهید.'}</p><AuthForm registration={registration} /></section>
    <aside className="hidden px-6 lg:block"><div aria-hidden="true" className="relative mb-10 flex h-44 items-center"><span className="absolute right-0 h-40 w-40 rounded-full bg-primary" /><span className="absolute right-28 h-28 w-28 rounded-full bg-secondary" /><span className="absolute right-48 top-3 h-16 w-16 rounded-full bg-accent" /></div><BrandLogo /><h2 className="mt-5 max-w-md text-4xl font-bold leading-relaxed">روایت بعدی شما از اینجا شروع می‌شود.</h2><p className="mt-6 max-w-md leading-8 text-muted">تصویرها، داستان‌ها و پیشنهادهای تازه؛ برای هر قدم از سفر.</p></aside>
  </main>;
}
