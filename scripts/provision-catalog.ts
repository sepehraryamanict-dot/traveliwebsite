import { readFile } from 'node:fs/promises';
import { db } from '../src/lib/db';
import { provisionCatalogCategories } from '../src/modules/products/infrastructure/categories';
import {catalogTaxonomy} from '../src/modules/products/domain/taxonomy';
try {
  const path = process.argv[2];
  if (!path || !process.env.DATABASE_URL) throw new Error('Configuration required');
  const result = await provisionCatalogCategories(db, path==='--approved-storefronts'?catalogTaxonomy:JSON.parse(await readFile(path, 'utf8')));
  console.info(`Catalog categories: ${result.configured} configured, ${result.changed} changed.`);
} catch { console.error('Category provisioning failed; supply a validated JSON configuration and DATABASE_URL.'); process.exitCode = 1; }
finally { await db.$disconnect(); }
