import { requireUser } from '../../../../lib/auth/guards';
import { privacySummary } from '../../../../modules/privacy/service';
import { PrivacyControls } from '../../../../components/privacy/privacy-controls';
import { pageMetadata } from '../../../../modules/seo/metadata';
import { redirect } from 'next/navigation';
export const metadata = pageMetadata('/fa/account/privacy', 'حریم خصوصی حساب');
export default async function PrivacyPage() {
  const user = await requireUser().catch(error => { if (error instanceof Error && error.message === 'AUTH_REQUIRED') redirect('/fa/login'); throw error; });
  const summary = await privacySummary(user.id);
  return <main className="mx-auto max-w-3xl px-6 py-14"><h1 className="text-4xl font-bold">حریم خصوصی حساب</h1><PrivacyControls initial={summary.preferences} version={summary.version} /></main>;
}
