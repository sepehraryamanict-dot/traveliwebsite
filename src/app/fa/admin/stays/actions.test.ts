import { expect, it, vi } from 'vitest';
const stubs = vi.hoisted(() => ({ user: vi.fn(), create: vi.fn() }));
vi.mock('../../../../lib/auth/guards', () => ({ requireRole: stubs.user }));
vi.mock('../../../../modules/accommodations/infrastructure', () => ({ accommodationService: { create: stubs.create } }));
vi.mock('next/cache', () => ({ revalidatePath: () => {} }));
import { createStay } from './actions';
it('unauthenticated and unauthorized direct action calls fail without exposing database errors', async () => {
  for (const code of ['AUTH_REQUIRED', 'FORBIDDEN']) { stubs.user.mockRejectedValueOnce(new Error(code)); expect(await createStay({ status: 'idle' }, new FormData())).toMatchObject({ status: 'error', code }); }
});
it('invalid admin input preserves the draft title instead of returning success', async () => {
  stubs.user.mockResolvedValueOnce({ id: 'admin', roles: [{ role: 'Admin' }] });
  const data = new FormData(); data.set('title', 'متن محفوظ');
  expect(await createStay({ status: 'idle' }, data)).toMatchObject({ status: 'error', code: 'INVALID_INPUT', values: { title: 'متن محفوظ' } });
});
