import { requireUser } from './guards';
export async function viewerId() {
  try { return (await requireUser()).id; } catch (error) { if (error instanceof Error && error.message === 'AUTH_REQUIRED') return null; throw error; }
}
