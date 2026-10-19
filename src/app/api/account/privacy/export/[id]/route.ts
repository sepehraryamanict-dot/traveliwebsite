import { requireUser } from '../../../../../../lib/auth/guards';
import { apiError } from '../../../../../../lib/http';
import { downloadExport } from '../../../../../../modules/privacy/service';
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    return Response.json(await downloadExport((await params).id, user.id), { headers: { 'cache-control': 'private, no-store', 'content-disposition': 'attachment; filename="traveli-account.json"', 'x-content-type-options': 'nosniff' } });
  } catch (error) { return apiError(error); }
}
