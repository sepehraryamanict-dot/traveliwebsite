'use client';

import { useState } from 'react';
import styles from './travel-news.module.css';

export function ShareTravelNews({ title }: { title: string }) {
  const [status, setStatus] = useState('');
  const [manualUrl, setManualUrl] = useState('');

  async function share() {
    const url = window.location.href;
    setStatus('');
    setManualUrl('');
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus('پیوند خبر کپی شد.');
    } catch {
      setManualUrl(url);
    }
  }

  return <div className={styles.share}>
    <button type="button" onClick={share}>اشتراک‌گذاری خبر</button>
    {status && <span role="status">{status}</span>}
    {manualUrl && <input aria-label="پیوند خبر" dir="ltr" readOnly value={manualUrl} onFocus={event => event.target.select()} />}
  </div>;
}

