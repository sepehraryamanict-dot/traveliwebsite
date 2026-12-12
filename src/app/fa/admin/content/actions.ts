'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireRole } from '../../../../lib/auth/guards';
import { contentService, previewService } from '../../../../modules/content/infrastructure';
import { states } from '../../../../modules/content/domain/workflow';
import { z } from 'zod';
import { encodeTravelNews } from '../../../../modules/content/domain/travel-news';
import { db } from '../../../../lib/db';
import { contentEditInput } from '../../../../modules/content/application/service';
import { pageFormError, type PageFormState } from '../../../../modules/content/application/page-form';
async function actor() { const user = await requireRole('Admin'); return { id: user.id, roles: user.roles.map(item => item.role) }; }
export async function createContent(data: FormData) {
  const current=await actor();const kind=z.enum(['news','tours']).parse(data.get('kind'));
  if(kind==='tours')redirect('/fa/admin/tours');
  const result = await contentService.create(current, { title: String(data.get('title')), body: String(data.get('body')), slug: String(data.get('slug')), kind, locale: 'fa', mediaId: String(data.get('mediaId') ?? '') || undefined });
  redirect(`/fa/admin/content/${result.id}`);
}
export async function createNewsControlled(_previous: PageFormState, data: FormData): Promise<PageFormState> {
  let id: string;
  try {
    const current = await actor();
    const input = { kind: 'news' as const, locale: 'fa' as const, slug: String(data.get('slug') ?? ''), title: String(data.get('title') ?? ''), body: encodeTravelNews(data) };
    id = (await contentService.create(current, input)).id;
  } catch (error) { return newsFormError(error, data); }
  redirect('/fa/admin/content/' + id);
}
function newsFormError(error: unknown, data: FormData): PageFormState {
  return { ...pageFormError(error, data), values: Object.fromEntries([...data].flatMap(([name, value]) => typeof value === 'string' && !name.startsWith('$') ? [[name, value]] : [])) };
}
export async function moveContent(id: string, version: number, state: string) {
  await contentService.move(await actor(), id, version, z.enum(states).parse(state));
  revalidatePath(`/fa/admin/content/${id}`); revalidatePath('/fa');
  revalidatePath('/fa/admin/pages/about-eli'); revalidatePath('/fa/news');
}
export async function editContent(id: string, version: number, data: FormData) {
  await contentService.edit(await actor(), id, version, { title: String(data.get('title')), body: String(data.get('body')) });
  revalidatePath(`/fa/admin/content/${id}`);
}
export async function issuePreview(id: string) {
  const token = await previewService.issue(await actor(), id);
  redirect(`/fa/admin/content/${id}?preview=${token}`);
}
export async function editContentControlled(id: string, version: number, _previous: PageFormState, data: FormData): Promise<PageFormState> {
  try {
    const current = await actor();
    const item = await db.content.findUniqueOrThrow({ where: { id }, select: { kind: true } });
    const body = item.kind === 'news' && data.has('placement') ? encodeTravelNews(data) : data.get('body');
    await contentService.edit(current, id, version, contentEditInput.parse({ title: data.get('title'), body }));
  } catch(error) { return newsFormError(error, data); }
  revalidatePath(`/fa/admin/content/${id}`); revalidatePath('/fa/admin/pages');
  return {status:'idle'};
}
export async function moveContentControlled(id: string, version: number, state: string, _previous: PageFormState, data: FormData): Promise<PageFormState> {
  try { await moveContent(id,version,state); }
  catch(error) { return pageFormError(error,data); }
  revalidatePath('/fa/admin/pages');
  return {status:'idle'};
}
export async function issuePreviewControlled(id: string, _previous: PageFormState, data: FormData): Promise<PageFormState> {
  let token: string;
  try { token = await previewService.issue(await actor(),id); }
  catch(error) { return pageFormError(error,data); }
  redirect(`/fa/admin/content/${id}?${new URLSearchParams({preview:token})}`);
}
