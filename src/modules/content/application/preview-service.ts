import { createHash, randomBytes } from 'node:crypto';
import { previewAuthorized, type PreviewRecord } from './preview';
import { requireContentAdmin, type Actor } from './service';
export interface PreviewTokenRepository {
  store(hash: string, contentId: string, expiresAt: Date): Promise<void>;
  get(hash: string): Promise<PreviewRecord | null>;
  revoke(hash: string): Promise<void>;
}
const digest = (token: string) => createHash('sha256').update(token).digest('hex');
export class PreviewTokenService {
  constructor(private repository: PreviewTokenRepository) {}
  async issue(actor: Actor, contentId: string) {
    requireContentAdmin(actor);
    const token = randomBytes(32).toString('hex');
    await this.repository.store(digest(token), contentId, new Date(Date.now() + 15 * 60000));
    return token;
  }
  async verify(token: string, contentId: string) { return previewAuthorized(await this.repository.get(digest(token)), contentId, new Date()); }
  async revoke(actor: Actor, token: string) { requireContentAdmin(actor); await this.repository.revoke(digest(token)); }
}
