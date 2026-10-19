import { expect, test } from 'vitest';
import { LocalCatalogMediaProvider } from './media';
test('catalog media is deterministic and cannot serve protected gallery originals', async () => {
  const provider = new LocalCatalogMediaProvider();
  await expect(provider.read('protected/vip')).rejects.toThrow('NOT_FOUND');
  await expect(provider.read('../protected/public')).rejects.toThrow('NOT_FOUND');
  await expect(provider.read('catalog/unknown')).rejects.toThrow('NOT_FOUND');
  expect(await provider.read('catalog/jeweli-sample')).toEqual(await provider.read('catalog/jeweli-sample'));
  expect((await provider.read('catalog/travel-sample')).mimeType).toBe('image/svg+xml');
});
