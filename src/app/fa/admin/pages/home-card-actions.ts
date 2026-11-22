'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireRole } from '../../../../lib/auth/guards';
import { homeCardDefaults } from '../../../../components/home/home-card-defaults';
import { saveHomeCardCopy } from '../../../../modules/content/home-card-copy';

export async function updateHomeCard(data: FormData) {
  await requireRole('Admin');
  const id = data.get('id');
  const title = data.get('title');
  const subtitle = data.get('subtitle');
  if (
    typeof id !== 'string' || !homeCardDefaults.some(card => card.id === id) ||
    typeof title !== 'string' || !title.trim() || title.trim().length > 60 ||
    typeof subtitle !== 'string' || subtitle.trim().length > 100
  ) redirect('/fa/admin/pages/home-cards?status=invalid');

  await saveHomeCardCopy({ id, title: title.trim(), subtitle: subtitle.trim() });
  revalidatePath('/fa');
  redirect('/fa/admin/pages/home-cards?status=saved');
}
