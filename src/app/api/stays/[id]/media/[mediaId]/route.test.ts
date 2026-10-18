import { expect, it, vi } from 'vitest';
vi.mock('../../../../../../modules/accommodations/infrastructure/published', () => ({ publishedStayMedia: async (_id: string, mediaId: string) => mediaId === 'approved' ? { body: new Uint8Array([82, 73, 70, 70]), mimeType: 'image/webp' } : null }));
import { GET } from './route';
it('returns published raster bytes with no-store and no-sniff headers', async () => {
  const reply = await GET(new Request('http://localhost/api/stays/a/media/approved?key=protected/vip'), { params: Promise.resolve({ id: 'a', mediaId: 'approved' }) });
  expect(reply.status).toBe(200); expect(reply.headers.get('content-type')).toBe('image/webp');
  expect(reply.headers.get('cache-control')).toBe('no-store'); expect(reply.headers.get('x-content-type-options')).toBe('nosniff');
  expect(reply.headers.get('content-security-policy')).toContain("default-src 'none'");
  expect([...new Uint8Array(await reply.arrayBuffer())]).toEqual([82, 73, 70, 70]);
});
it('does not return a body or storage information for rejected media', async () => {
  const reply = await GET(new Request('http://localhost/api/stays/a/media/private'), { params: Promise.resolve({ id: 'a', mediaId: 'private' }) });
  expect(reply.status).toBe(404); expect(await reply.text()).toBe(''); expect(reply.headers.get('cache-control')).toBe('no-store');
});
