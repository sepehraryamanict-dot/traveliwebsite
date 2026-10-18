import { expect, it, vi } from 'vitest';
vi.mock('../../../lib/db', () => ({ db: { accommodation: { count: () => { throw new Error('DATABASE_MUST_NOT_BE_QUERIED'); } } } }));
import { parseStayQuery } from '../domain/validation';
import { readPublishedStays } from './published';
it('rejects PostgreSQL-incompatible search before executing any listing query', async () => {
  const result = await readPublishedStays(parseStayQuery({ q: '\u0000' }));
  expect(result).toEqual({ items: [], total: 0, page: 1, pageSize: 12 });
});
