import { viewerId } from '../../../lib/auth/viewer';
import { galleryItems } from '../../../modules/gallery/service';
export async function GET() { return Response.json(await galleryItems(await viewerId()), { headers: { 'cache-control': 'private, no-store' } }); }
