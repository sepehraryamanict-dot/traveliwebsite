'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
export function AuthForm({ registration = false }: { registration?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [visible, setVisible] = useState(false);
  return <form className="mt-8 grid gap-6" aria-busy={pending} onSubmit={async event => {
    event.preventDefault(); setPending(true); setError('');
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/auth/${registration ? 'sign-up' : 'sign-in'}/email`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: data.get('name'), email: data.get('email'), password: data.get('password') }) });
      if (!response.ok) { setError('اطلاعات ورود یا ثبت‌نام معتبر نیست. دوباره بررسی کنید.'); return; }
      router.push('/fa'); router.refresh();
    } catch { setError('ارتباط برقرار نشد. دوباره تلاش کنید.'); } finally { setPending(false); }
  }}>
    {registration && <label className="text-sm font-bold">نام<input className="field-input mt-2 font-normal" name="name" required autoComplete="name" disabled={pending} /></label>}
    <label className="text-sm font-bold">ایمیل<input className="field-input mt-2 font-normal" name="email" type="email" required autoComplete="email" placeholder="you@example.com" dir="ltr" disabled={pending} /></label>
    <div><label className="text-sm font-bold" htmlFor="auth-password">رمز عبور</label><div className="relative mt-2"><input id="auth-password" className="field-input password-input" name="password" type={visible ? 'text' : 'password'} minLength={12} required autoComplete={registration ? 'new-password' : 'current-password'} dir="ltr" disabled={pending} aria-describedby={registration ? 'password-help' : undefined} /><button className="absolute inset-y-1 right-1 rounded-lg px-3 text-xs font-bold" type="button" aria-label={visible ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? 'پنهان' : 'نمایش'}</button></div>{registration && <p id="password-help" className="mt-2 text-xs text-muted">حداقل ۱۲ نویسه</p>}</div>
    {error && <p role="alert" className="rounded-xl border border-ink/20 bg-surface p-4 text-sm leading-7">{error}</p>}
    <button className="button-primary w-full" disabled={pending}>{pending ? (registration ? 'در حال ثبت‌نام…' : 'در حال ورود…') : (registration ? 'ثبت‌نام' : 'ورود')}</button>
    <p className="text-center text-sm text-muted">{registration ? 'حساب دارید؟ ' : 'هنوز همراه TRAVELI نیستید؟ '}<Link className="font-bold text-ink underline underline-offset-4" href={registration ? '/fa/login' : '/fa/register'}>{registration ? 'ورود به حساب' : 'ساخت حساب رایگان'}</Link></p>
  </form>;
}
