import { publishedStayMedia } from '../../../../../../modules/accommodations/infrastructure/published';
export const dynamic = 'force-dynamic';
export async function GET(_request: Request, { params }: { params: Promise<{ id: string; mediaId: string }> }) {
  const { id, mediaId } = await params; const file = await publishedStayMedia(id, mediaId);
  const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox" };
  if (!file) return new Response(null, { status: 404, headers });
  return new Response(new Uint8Array(file.body), { headers: { ...headers, 'Content-Type': file.mimeType, 'Content-Disposition': 'inline' } });
}
