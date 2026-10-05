export const states = ['Draft', 'Internal Review', 'Approved', 'Published', 'Archived'] as const;
export type ContentState = typeof states[number];
export function transition(current: ContentState, next: ContentState, roles: string[]): ContentState {
  if (!roles.includes('Admin') && !roles.includes('Super Admin')) throw new Error('FORBIDDEN');
  const allowed: Record<ContentState, ContentState[]> = { Draft: ['Internal Review'], 'Internal Review': ['Draft', 'Approved'], Approved: ['Draft', 'Published'], Published: ['Archived'], Archived: ['Draft'] };
  if (!allowed[current].includes(next)) throw new Error('INVALID_TRANSITION');
  return next;
}
