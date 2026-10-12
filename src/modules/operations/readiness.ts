import { loadEnvironment } from '../../lib/env';
export async function checkReadiness(env: Record<string, string | undefined>, probe: () => Promise<boolean>): Promise<{ ready: boolean }> {
  try {
    const config = loadEnvironment(env);
    // No external adapter is selected yet. Production must remain unavailable until it is wired.
    if (config.paymentProvider === 'external') return { ready: false };
    return { ready: await probe() };
  } catch { return { ready: false }; }
}
