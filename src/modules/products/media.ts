import type { Storefront } from './domain/types';
export interface CatalogMediaProvider { storefrontFor(key: string): Storefront | null; read(key: string): Promise<{ body: string; mimeType: string }> }
export class LocalCatalogMediaProvider implements CatalogMediaProvider {
  storefrontFor(key: string): Storefront | null { return ['catalog/jeweli-sample', 'catalog/jeweli-alt-sample'].includes(key) ? 'JEWELI' : key === 'catalog/travel-sample' ? 'TRAVEL_SHOP' : null; }
  async read(key: string) {
    const artwork = key === 'catalog/jeweli-sample'
      ? '<circle cx="240" cy="170" r="78" fill="none" stroke="#fbc448" stroke-width="22"/><path d="M210 95 L240 58 L270 95 L240 119Z" fill="#f579d8"/>'
      : key === 'catalog/jeweli-alt-sample'
        ? '<path d="M240 65 L330 165 L240 258 L150 165Z" fill="#f579d8"/><circle cx="240" cy="165" r="38" fill="#5ee6ed"/>'
      : key === 'catalog/travel-sample'
        ? '<path d="M95 238 L240 65 L385 238Z" fill="#5ee6ed"/><path d="M197 238 L240 147 L283 238Z" fill="white"/><path d="M240 65 L385 238 L325 238Z" fill="#f579d8"/>'
        : null;
    if (!artwork) throw new Error('NOT_FOUND');
    return { body: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320"><title>طرح نمونه آزمایشی؛ تصویر محصول واقعی نیست</title><rect width="480" height="320" fill="white"/>${artwork}<text x="240" y="292" text-anchor="middle" font-size="18" fill="#26383b">نمونه آزمایشی TRAVELI</text></svg>`, mimeType: 'image/svg+xml' };
  }
}
export const catalogMediaProvider: CatalogMediaProvider = new LocalCatalogMediaProvider();
