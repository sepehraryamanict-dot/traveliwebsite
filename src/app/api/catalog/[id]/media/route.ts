import { publishedProductMediaKey } from '../../../../../modules/products/infrastructure/published';
import { LocalCatalogMediaProvider } from '../../../../../modules/products/media';
import { apiError } from '../../../../../lib/http';
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const key = await publishedProductMediaKey(id);
    if (!key) return new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } });
    const media = await new LocalCatalogMediaProvider().read(key);
    return new Response(media.body, { headers: { 'content-type': media.mimeType, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" } });
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') return new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } });
    return apiError(error);
  }
}
