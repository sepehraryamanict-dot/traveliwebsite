'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireRole } from '../../../../lib/auth/guards';
import { productService } from '../../../../modules/products/infrastructure';
import { readProductForm, productFormError, type ProductFormState } from '../../../../modules/products/application/form-state';
import type { ContentState } from '../../../../modules/content/domain/workflow';
async function actor() { const user = await requireRole('Admin'); return { id: user.id, roles: user.roles.map(role => role.role) }; }
function revalidateManager(id: string) { revalidatePath('/fa/admin/products'); revalidatePath(`/fa/admin/products/${id}`); }
export async function createProduct(_previous: ProductFormState, data: FormData): Promise<ProductFormState> {
  let id: string;
  try { const current = await actor(); const product = await productService.create(current, readProductForm(data, process.env.SETTLEMENT_CURRENCY ?? 'IRR', 'create')); id = product.id; }
  catch (error) { return productFormError(error, data); }
  revalidateManager(id);
  redirect(`/fa/admin/products/${id}`);
}
export async function editProduct(id: string, expectedVersion: number, _previous: ProductFormState, data: FormData): Promise<ProductFormState> {
  try { const current = await actor(); const product = await productService.get(current, id); await productService.edit(current, id, expectedVersion, readProductForm(data, process.env.SETTLEMENT_CURRENCY ?? 'IRR', 'edit', product.storefront)); }
  catch (error) { return productFormError(error, data); }
  revalidateManager(id);
  return { status: 'idle' };
}
export async function moveProduct(id: string, expectedVersion: number, next: ContentState, _previous: ProductFormState, data: FormData): Promise<ProductFormState> {
  try { await productService.move(await actor(), id, expectedVersion, next); }
  catch (error) { return productFormError(error, data); }
  revalidateManager(id);
  return { status: 'idle' };
}
