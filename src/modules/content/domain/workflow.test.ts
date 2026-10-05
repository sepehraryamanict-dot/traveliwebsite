import { describe, expect, it } from 'vitest';
import { transition } from './workflow';
describe('editorial workflow', () => {
  it('requires review and approval before publication', () => {
    expect(() => transition('Draft', 'Published', ['Admin'])).toThrow('INVALID_TRANSITION');
    expect(transition('Draft', 'Internal Review', ['Admin'])).toBe('Internal Review');
    expect(transition('Internal Review', 'Approved', ['Admin'])).toBe('Approved');
    expect(transition('Approved', 'Published', ['Admin'])).toBe('Published');
  });
  it('rejects non-admin changes even with a paid membership', () => {
    expect(() => transition('Approved', 'Published', ['VIP'])).toThrow('FORBIDDEN');
  });
});
