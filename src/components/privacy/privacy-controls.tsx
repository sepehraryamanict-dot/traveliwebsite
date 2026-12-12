'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export function PrivacyControls({ initial, version }: { initial: Record<string, boolean>; version: string }) {
  const router = useRouter();
  const [preferences, setPreferences] = useState(initial);
  const [message, setMessage] = useState('');
  const [download, setDownload] = useState('');
  const [busy, setBusy] = useState(false);
  async function act(body: object) {
    setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/account/privacy', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      if (!response.ok) throw new Error('انجام درخواست ممکن نشد. دوباره تلاش کنید.');
      return await response.json();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'خطا'); }
    finally { setBusy(false); }
  }
  return <section className="mt-8 space-y-6"><p>نسخه رضایت: {version}. رضایت اختیاری است و هر زمان قابل لغو است.</p>
    {([['analytics', 'تحلیل استفاده از سایت'], ['travel_notifications', 'اطلاع‌رسانی سفر']] as const).map(([purpose, label]) => <div key={purpose} id={purpose === 'travel_notifications' ? 'travel-notifications' : undefined}><label><input type="checkbox" checked={preferences[purpose] ?? false} onChange={event => setPreferences({ ...preferences, [purpose]: event.target.checked })} /> {label}</label><button className="ms-4 rounded border px-4 py-2" disabled={busy} onClick={async () => { if (await act({ action: 'consent', purpose, granted: preferences[purpose] ?? false })) setMessage('انتخاب شما ثبت شد.'); }}>ثبت انتخاب {label}</button></div>)}
    <div><button disabled={busy} className="rounded border px-4 py-2" onClick={async () => { const result = await act({ action: 'EXPORT' }); if (result) setDownload(`/api/account/privacy/export/${result.id}`); }}>درخواست خروجی اطلاعات</button>{download && <a className="ms-4 underline" href={download}>دریافت اطلاعات حساب</a>}</div>
    <p>با حذف حساب، نشست‌ها و مشخصات شخصی حذف می‌شوند. متن نظرات و متن نسخه‌های قبلی آن‌ها نیز پاک می‌شود و امتیازهای این حساب دیگر در نمایش و میانگین عمومی شرکت نمی‌کنند. سوابق فنی ضروری، مالی و حسابرسی با شناسه مستعار نگهداری می‌شوند.</p>
    <button disabled={busy} className="rounded border border-red-700 px-4 py-2" onClick={async () => { if (await act({ action: 'DELETE' })) { router.push('/fa/login'); router.refresh(); } }}>حذف حساب و مشخصات شخصی</button><p role="status">{message}</p>
  </section>;
}
