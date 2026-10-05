import { viewerId } from '../../../../../lib/auth/viewer';
import { apiError } from '../../../../../lib/http';
import { protectedMediaKey } from '../../../../../modules/gallery/service';
import { LocalMediaProvider } from '../../../../../modules/gallery/media';
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const key = await protectedMediaKey(await viewerId(), (await params).id);
    const media = await new LocalMediaProvider().read(key);
    return new Response(media.body, { headers: { 'content-type': media.mimeType, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" } });
  } catch (error) { return apiError(error); }
}
