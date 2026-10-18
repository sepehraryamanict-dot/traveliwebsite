import { lstat, readFile, realpath } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
export interface AccommodationMediaProvider {
  supports(key: string): boolean;
  read(key: string): Promise<{ body: Uint8Array; mimeType: string }>;
}
// Provision public, rights-cleared files here, NOT under the publicly served directory.
export class LocalAccommodationMediaProvider implements AccommodationMediaProvider {
  constructor(private root = resolve('.local/accommodation-media')) {}
  supports(key: string) { return /^stays\/[a-z0-9][a-z0-9_-]{0,119}\.(webp|png|jpg)$/.test(key); }
  async read(key: string) {
    if (!this.supports(key)) throw new Error('NOT_FOUND');
    const root = await realpath(this.root); const path = resolve(root, key.slice(6));
    const info = await lstat(path); const actual = await realpath(path);
    if (!actual.startsWith(root + sep) || info.isSymbolicLink() || !info.isFile() || info.size > 10 * 1024 * 1024) throw new Error('NOT_FOUND');
    return { body: new Uint8Array(await readFile(path)), mimeType: key.endsWith('.webp') ? 'image/webp' : key.endsWith('.png') ? 'image/png' : 'image/jpeg' };
  }
}
export const accommodationMediaProvider = new LocalAccommodationMediaProvider();
