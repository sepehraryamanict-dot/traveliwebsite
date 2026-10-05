'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireRole } from '../../../../lib/auth/guards';
import { contentService, previewService } from '../../../../modules/content/infrastructure';
import { states } from '../../../../modules/content/domain/workflow';
import { z } from 'zod';
async function actor() { const user = await requireRole('Admin'); return { id: user.id, roles: user.roles.map(item => item.role) }; }
export async function createContent(data: FormData) {
  const result = await contentService.create(await actor(), { title: String(data.get('title')), body: String(data.get('body')), slug: String(data.get('slug')), kind: z.enum(['news', 'tours']).parse(data.get('kind')), locale: 'fa', mediaId: String(data.get('mediaId') ?? '') || undefined });
  redirect(`/fa/admin/content/${result.id}`);
}
export async function moveContent(id: string, version: number, state: string) {
  await contentService.move(await actor(), id, version, z.enum(states).parse(state));
  revalidatePath(`/fa/admin/content/${id}`); revalidatePath('/fa');
}
export async function editContent(id: string, version: number, data: FormData) {
  await contentService.edit(await actor(), id, version, { title: String(data.get('title')), body: String(data.get('body')) });
  revalidatePath(`/fa/admin/content/${id}`);
}
export async function issuePreview(id: string) {
  const token = await previewService.issue(await actor(), id);
  redirect(`/fa/admin/content/${id}?preview=${token}`);
}
