'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireRole } from '../../../../lib/auth/guards';
import { contentService } from '../../../../modules/content/infrastructure';
import { readPageForm, pageFormError, type PageFormState } from '../../../../modules/content/application/page-form';
export async function createPage(_previous: PageFormState, data: FormData): Promise<PageFormState> {
  let id: string;
  try {
    const user = await requireRole('Admin');
    const result = await contentService.create({ id:user.id, roles:user.roles.map(item=>item.role) }, readPageForm(data));
    id = result.id;
  } catch(error) { return pageFormError(error,data); }
  revalidatePath('/fa/admin/pages');
  redirect(`/fa/admin/content/${id}`);
}
