export interface MediaProvider { read(key: string): Promise<{ body: string; mimeType: string }>; }
export class LocalMediaProvider implements MediaProvider {
  async read(key: string) {
    if (!['protected/public', 'protected/exclusive', 'protected/vip'].includes(key)) throw new Error('NOT_FOUND');
    return { body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="#18372f"/><circle cx="610" cy="150" r="70" fill="#e9c58e"/><path d="M0 600L240 260L480 600L650 340L800 600" fill="#527569"/><text x="40" y="70" fill="#fff" font-size="28">TRAVELI local sample</text></svg>', mimeType: 'image/svg+xml' };
  }
}
