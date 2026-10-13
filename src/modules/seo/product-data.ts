import type { PublicProduct } from '../products/domain/types';
import { storefrontPaths } from '../products/domain/types';
export function catalogStructuredData(products: PublicProduct[], origin: string) {
  return JSON.stringify({ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: products.map((product, index) => ({ '@type': 'ListItem', position: index + 1, name: product.title, url: new URL(`${storefrontPaths[product.storefront]}/${product.slug}`, origin).href })) }).replace(/</g, '\\u003c');
}
export function formatProductPrice(price: string | undefined, currency: string) {
  return price === undefined ? null : `${new Intl.NumberFormat('fa-IR').format(BigInt(price))} ${currency === 'IRR' ? 'ریال' : currency}`;
}
