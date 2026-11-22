import type { PublicProduct } from '../products/domain/types';
import { storefrontPaths } from '../products/domain/types';
export function catalogStructuredData(products: PublicProduct[], origin: string) {
  return JSON.stringify({ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: products.map((product, index) => ({ '@type': 'ListItem', position: index + 1, name: product.title, url: new URL(`${storefrontPaths[product.storefront]}/${product.slug}`, origin).href })) }).replace(/</g, '\\u003c');
}
export function formatProductPrice(price: string | undefined, currency: string) {
  if (price === undefined) return null;
  const amount = BigInt(price);
  const formatter = new Intl.NumberFormat('fa-IR');
  if (currency !== 'IRR') return `${formatter.format(amount)} ${currency}`;
  const absolute = amount < 0n ? -amount : amount;
  const remainder = absolute % 10n;
  const fraction = remainder === 0n ? '' : `٫${formatter.format(remainder)}`;
  return `${amount < 0n ? '−' : ''}${formatter.format(absolute / 10n)}${fraction} تومان`;
}
export function productStructuredData(product: PublicProduct, origin: string) {
  return JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: product.title, description: product.body, sku: product.sku, url: new URL(`${storefrontPaths[product.storefront]}/${product.slug}`, origin).href,
    ...(product.mediaUrl ? { image: new URL(product.mediaUrl, origin).href } : {}), ...(product.brand ? { brand: { '@type': 'Brand', name: product.brand } } : {}),
    ...(product.specifications.length ? { additionalProperty: product.specifications.map(spec => ({ '@type': 'PropertyValue', name: spec.key, value: spec.value })) } : {}) }).replace(/</g, '\\u003c');
}
