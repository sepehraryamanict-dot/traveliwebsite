'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export function UpgradeForm({ planVersionId }: { planVersionId: string }) {
  const router = useRouter(); const [pending, setPending] = useState(false); const [error, setError] = useState('');
  return <><button className="mt-8 rounded bg-emerald-950 px-6 py-4 text-white" disabled={pending} onClick={async () => {
    setPending(true); setError('');
    try {
      const response = await fetch('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ planVersionId, idempotencyKey: crypto.randomUUID() }) });
      if (!response.ok) throw new Error();
      const order = await response.json();
      const paid = await fetch('/api/payments/local/complete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ orderId: order.id, outcome: 'success' }) });
      if (!paid.ok) throw new Error();
      router.push('/fa/gallery'); router.refresh();
    } catch { setError('پرداخت انجام نشد. دوباره بررسی کنید.'); } finally { setPending(false); }
  }}>پرداخت آزمایشی محلی</button>{error && <p role="alert">{error}</p>}</>;
}
