'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export function AuthForm({ registration = false }: { registration?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  return <form className="mt-8 grid gap-5" onSubmit={async event => {
    event.preventDefault(); setPending(true); setError('');
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/auth/${registration ? 'sign-up' : 'sign-in'}/email`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: data.get('name'), email: data.get('email'), password: data.get('password') }) });
      if (!response.ok) { setError('اطلاعات ورود یا ثبت‌نام معتبر نیست. دوباره بررسی کنید.'); return; }
      router.push('/fa'); router.refresh();
    } catch { setError('ارتباط برقرار نشد. دوباره تلاش کنید.'); } finally { setPending(false); }
  }}>
    {registration && <label>نام<input className="mt-2 w-full rounded-lg border p-3" name="name" required autoComplete="name" /></label>}
    <label>ایمیل<input className="mt-2 w-full rounded-lg border p-3" name="email" type="email" required autoComplete="email" dir="ltr" /></label>
    <label>رمز عبور<input className="mt-2 w-full rounded-lg border p-3" name="password" type="password" minLength={12} required autoComplete={registration ? 'new-password' : 'current-password'} dir="ltr" /></label>
    {error && <p role="alert">{error}</p>}<button className="rounded-lg bg-emerald-950 p-4 text-white disabled:opacity-50" disabled={pending}>{registration ? 'ثبت‌نام' : 'ورود'}</button>
  </form>;
}
