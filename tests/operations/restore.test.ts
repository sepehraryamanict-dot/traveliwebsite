import { test, expect, vi } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { arch, platform,tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { startTestDatabase } from '../integration/setup';

// Catch missing rows/tables after restore, including immutable evidence and migrations.
async function fingerprint(database: PrismaClient) {
  const tables = await database.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`;
  const result: Record<string, { rows: number; sha256: string }> = {};
  for (const { tablename } of tables) {
    const quoted = `"${tablename.replaceAll('"', '""')}"`;
    const rows = await database.$queryRawUnsafe<{ row: string }[]>(
      `SELECT to_jsonb(t)::text AS row FROM public.${quoted} t ORDER BY to_jsonb(t)::text`);
    result[tablename] = { rows: rows.length, sha256: createHash('sha256').update(JSON.stringify(rows)).digest('hex') };
  }
  return result;
}

test('cold physical backup restores paid access, Persian snapshots and immutable records without losing table data', async () => {
  const cluster = await startTestDatabase();
  process.env.DATABASE_URL = cluster.url;
  const { db } = await import('../../src/lib/db');
  const { createAuth } = await import('../../src/lib/auth/config');
  const { createOrder } = await import('../../src/modules/orders/service');
  const { DevelopmentFinancialPolicy } = await import('../../src/modules/orders/policy');
  const { LocalPaymentProvider } = await import('../../src/modules/payments/local');
  const { handleWebhook } = await import('../../src/modules/payments/service');
  const { hasEntitlement } = await import('../../src/modules/membership/infrastructure');
  const { recordConsent } = await import('../../src/modules/privacy/service');
  const { publishedProducts, publishedProductMediaKey } = await import('../../src/modules/products/infrastructure/published');
  const { LocalCatalogMediaProvider } = await import('../../src/modules/products/media');
  const restoreRoot=resolve(tmpdir(),'traveli-restore-drills');
  mkdirSync(restoreRoot, { recursive: true });
  const runDirectory = mkdtempSync(resolve(restoreRoot,'run-'));
  const backupDirectory = resolve(runDirectory, 'backup');
  const restoredDirectory = resolve(runDirectory, 'restored');
  const bundled = await import(`@embedded-postgres/${platform() === 'win32' ? 'windows' : platform()}-${arch()}`);
  const pg_ctl=process.env.TRAVELI_TEST_POSTGRES_BIN?resolve(process.env.TRAVELI_TEST_POSTGRES_BIN,platform()==='win32'?'pg_ctl.exe':'pg_ctl'):bundled.pg_ctl;
  let sourceRunning = true;
  let restoredRunning = false;
  try {
    const user = (await createAuth(db).api.signUpEmail({ body: {
      name: 'مسافر بازیابی', email: 'restore@example.test', password: 'Local-user-password-123',
    } })).user;
    const provider = new LocalPaymentProvider('restore-payment-test-secret-at-least-32-characters');
    const order = await createOrder(user.id, 'vip-v1', 'restore-order', provider, new DevelopmentFinancialPolicy());
    const webhook = provider.simulate({ orderId: order.id, currency: order.currency, amountMinor: order.amountMinor.toString(), outcome: 'success' });
    await handleWebhook(provider, webhook.body, webhook.signature);
    const consent = await recordConsent(user.id, 'analytics', true);
    const published = await db.content.findMany({ where: { publishedAt: { not: null } } });
    expect(published.length).toBeGreaterThan(0);
    expect(published.some(content => /[\u0600-\u06ff]/.test(content.publishedTitle ?? ''))).toBe(true);
    const products = [...await publishedProducts('JEWELI'), ...await publishedProducts('TRAVEL_SHOP')];
    expect(products).toHaveLength(2);
    expect(products.every(product => product.seedOnly && /[\u0600-\u06ff]/.test(product.title))).toBe(true);
    const providerMedia = new LocalCatalogMediaProvider();
    const productMedia = await Promise.all(products.map(async product => {
      const key = await publishedProductMediaKey(product.id);
      expect(key).not.toBeNull();
      return { id: product.id, key, media: await providerMedia.read(key!) };
    }));
    const productRevisions = await db.productRevision.findMany({ orderBy: { id: 'asc' } });
    const {PrismaNarrativeRepository}=await import('../../src/modules/narrative/infrastructure/repository');
    const {NarrativeService}=await import('../../src/modules/narrative/application/service');
    const {readPublishedNarratives}=await import('../../src/modules/narrative/infrastructure/published');
    const administrator=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'},include:{roles:true}});
    const narrativeActor={id:administrator.id,roles:administrator.roles.map(role=>role.role)};
    const narrativeService=new NarrativeService(new PrismaNarrativeRepository(db));
    let journey=await narrativeService.create(narrativeActor,{kind:'JOURNEY',locale:'fa',slug:'restore-journey',title:'روایت آزمون بازیابی',body:'PUBLIC_RESTORE_JOURNEY',journeyIds:[],links:[]});
    for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)journey=await narrativeService.move(narrativeActor,journey.id,journey.version,next);
    let experience=await narrativeService.create(narrativeActor,{kind:'EXPERIENCE',locale:'fa',slug:'restore-experience',title:'تجربه آزمون بازیابی',body:'PUBLIC_RESTORE_EXPERIENCE',journeyIds:[journey.id],links:[{kind:'product',id:products[0].id}]});
    for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)experience=await narrativeService.move(narrativeActor,experience.id,experience.version,next);
    await narrativeService.edit(narrativeActor,journey.id,journey.version,{...journey,body:'PRIVATE_RESTORE_DRAFT'});
    const narrativeSnapshots=await readPublishedNarratives();expect(narrativeSnapshots).toHaveLength(2);expect(JSON.stringify(narrativeSnapshots)).not.toContain('PRIVATE_RESTORE_DRAFT');
    const narrativeRevisions=await db.narrativeRevision.findMany({orderBy:{id:'asc'}});
    const {PrismaCommerceRepository}=await import('../../src/modules/commerce/infrastructure/repository');
    const commerce=new PrismaCommerceRepository(db);
    await commerce.adjustStock(administrator.id,products[0].id,0,5,'آزمون بازیابی موجودی');
    await commerce.add(user.id,products[0].id,2);
    const {PhysicalCheckoutRepository}=await import('../../src/modules/commerce/infrastructure/checkout');
    const {localCommercePolicy}=await import('../../src/modules/commerce/domain/checkout');
    const physicalCheckout=new PhysicalCheckoutRepository(db,localCommercePolicy());
    const review=await physicalCheckout.review(user.id);
    const physicalOrder=await physicalCheckout.confirm(user.id,{cartVersion:review.cartVersion,quoteDigest:review.digest,idempotencyKey:'restore-physical-order-key',shipping:{recipient:'مسافر بازیابی',phone:'09123456789',city:'تهران',address:'خیابان آزمون بازیابی پلاک یک',postalCode:'1234567890'}});
    const physicalEvent=provider.simulate({orderId:physicalOrder.id,amountMinor:physicalOrder.amountMinor,currency:physicalOrder.currency,outcome:'success'});
    await physicalCheckout.settle(provider,physicalEvent.body,physicalEvent.signature);
    const paidPhysical=await physicalCheckout.read(user.id,physicalOrder.id);
    const {PhysicalOperationsRepository}=await import('../../src/modules/commerce/infrastructure/operations');
    const operations=new PhysicalOperationsRepository(db);
    await operations.move(administrator.id,physicalOrder.id,{next:'PROCESSING',expectedVersion:0,reason:'Prepare restored order'});
    await operations.requestRefund(user.id,physicalOrder.id,{reason:'Restore full refund request'});
    const operationalSnapshot=await operations.reviewRefund(administrator.id,physicalOrder.id,{decision:'APPROVED',expectedVersion:0,reason:'Restore approved local refund'});

    const {PhotoOffersRepository}=await import('../../src/modules/gallery/photo-offers');
    const {LocalOriginalStorage}=await import('../../src/modules/gallery/original-storage');
    const originalStorage=new LocalOriginalStorage();const photoOffers=new PhotoOffersRepository(db,originalStorage,'IRR');
    const original=await photoOffers.registerOriginal(administrator.id,originalStorage.candidates()[0].key);
    const photoDefinition={title:'مجوز عکس آزمون بازیابی',description:'فقط فایل نمونهٔ محلی برای آزمون.',licenseName:'مجوز غیرانحصاری نمونه',licenseVersion:'restore-v1',terms:'این شرایط آزمایشی فقط برای فایل نمونهٔ محلی است و حق استفاده از عکس واقعی را منتقل نمی‌کند.',originalMediaId:original.id,currency:'IRR',priceMinor:'1000000'};
    let photo=await photoOffers.create(administrator.id,'public-sample',photoDefinition);
    for(const next of ['Review','Published'])photo=await photoOffers.move(administrator.id,photo.id,{next,expectedVersion:photo.version,reason:'Publish restored photo license'});
    const photoSnapshot=await photoOffers.publicList();expect(photoSnapshot).toHaveLength(1);
    await photoOffers.edit(administrator.id,photo.id,photo.version,{...photoDefinition,title:'PRIVATE_RESTORE_PHOTO_DRAFT'});
    const photoRevisions=await db.photoOfferRevision.findMany({orderBy:{id:'asc'}});
    const originalKey=(await db.mediaAsset.findUniqueOrThrow({where:{id:original.id}})).storageKey;
    const originalBytes=await originalStorage.read(originalKey);
    const {PhotoCheckoutRepository}=await import('../../src/modules/commerce/infrastructure/photo-checkout');
    const {PhotoDownloadRepository}=await import('../../src/modules/commerce/infrastructure/photo-download');
    const photoCheckout=new PhotoCheckoutRepository(db,localCommercePolicy());
    const photoReview=await photoCheckout.review(user.id,photo.id);
    const photoOrder=await photoCheckout.confirm(user.id,photo.id,{quoteDigest:photoReview.digest,idempotencyKey:'restore-photo-order-key'});
    const photoEvent=provider.simulate({orderId:photoOrder.id,amountMinor:photoOrder.amountMinor,currency:photoOrder.currency,outcome:'success'});
    await photoCheckout.settle(provider,photoEvent.body,photoEvent.signature);
    await photoCheckout.requestRefund(user.id,photoOrder.id,{reason:'Restore photo refund request'});
    const photoOrderSnapshot=await photoCheckout.reviewRefund(administrator.id,photoOrder.id,{decision:'APPROVED',expectedVersion:0,reason:'Restore approved photo refund'});
    expect(photoOrderSnapshot.license?.status).toBe('ACTIVE');

    await commerce.add(user.id,products[0].id,1);
    const cartSnapshot=await commerce.read(user.id);
    const stockSnapshot=await db.stock.findMany({orderBy:{productId:'asc'}});
    expect(cartSnapshot.items).toHaveLength(1);expect(cartSnapshot.subtotalMinor).not.toBeNull();
    const before = await fingerprint(db);
    expect(before._prisma_migrations.rows).toBeGreaterThanOrEqual(20);
    expect(before.PhotoOffer.rows).toBe(1);expect(before.PhotoOfferRevision.rows).toBe(4);
    for(const table of ['PhotoOrder','PhotoLicense','PhotoPaymentEvent','PhotoRefund'])expect(before[table].rows).toBe(1);
    expect(before.PhysicalOrderOperation.rows).toBe(1);expect(before.PhysicalRefund.rows).toBe(1);expect(before.PhysicalOperationEvent.rows).toBe(3);
    expect(before.PhysicalOrder.rows).toBe(1);expect(before.PhysicalOrderItem.rows).toBe(1);expect(before.PhysicalPaymentEvent.rows).toBe(1);
    expect(before.Stock.rows).toBe(1);
    expect(before.Cart.rows).toBe(1);
    expect(before.CartItem.rows).toBe(1);
    expect(before.Narrative.rows).toBe(2);
    expect(before.Order.rows).toBe(1);
    expect(before.ProviderEvent.rows).toBe(1);
    expect(before.ProductRevision.rows).toBeGreaterThan(0);
    expect(before.ProductCategory.rows).toBeGreaterThanOrEqual(4);
    await db.$disconnect();
    await cluster.stop();
    sourceRunning = false;
    const recoverableAt = new Date().toISOString();
    const backupStarted = performance.now();
    // Only copy a fully stopped disposable cluster; never a live data directory.
    cpSync(cluster.directory, backupDirectory, { recursive: true, errorOnExist: true, force: false });
    const backupMs = performance.now() - backupStarted;
    const restoreStarted = performance.now();
    cpSync(backupDirectory, restoredDirectory, { recursive: true, errorOnExist: true, force: false });
    const port = new URL(cluster.url).port;
    execFileSync(pg_ctl, ['-D', restoredDirectory, '-l', resolve(runDirectory, 'restored.log'), '-o', `-p ${port} -h 127.0.0.1`, '-w', 'start'], { windowsHide: true, stdio: 'ignore', timeout: 30000 });
    restoredRunning = true;
    const restoreMs = performance.now() - restoreStarted;
    expect((await db.$queryRaw<{ data_directory: string }[]>`SHOW data_directory`)[0].data_directory.replaceAll('\\', '/')).toBe(restoredDirectory.replaceAll('\\', '/'));
    expect(await fingerprint(db)).toEqual(before);
    expect(await hasEntitlement(user.id, 'gallery.vip')).toBe(true);
    expect(await hasEntitlement(null, 'gallery.vip')).toBe(false);
    expect(await db.content.findMany({ where: { publishedAt: { not: null } } })).toEqual(published);
    expect([...await publishedProducts('JEWELI'), ...await publishedProducts('TRAVEL_SHOP')]).toEqual(products);
    expect(await db.productRevision.findMany({ orderBy: { id: 'asc' } })).toEqual(productRevisions);
    expect(await readPublishedNarratives()).toEqual(narrativeSnapshots);
    expect(await db.narrativeRevision.findMany({orderBy:{id:'asc'}})).toEqual(narrativeRevisions);
    expect(await operations.read(user.id,physicalOrder.id)).toEqual(operationalSnapshot);
    expect(await commerce.read(user.id)).toEqual(cartSnapshot);
    expect(await physicalCheckout.read(user.id,physicalOrder.id)).toEqual(paidPhysical);
    expect(await db.stock.findMany({orderBy:{productId:'asc'}})).toEqual(stockSnapshot);
    for (const asset of productMedia) {
      expect(await publishedProductMediaKey(asset.id)).toBe(asset.key);
      expect(await providerMedia.read(asset.key!)).toEqual(asset.media);
    }
    expect(await db.order.findUniqueOrThrow({ where: { id: order.id } })).toMatchObject({ status: 'PAID', amountMinor: 2000000n, currency: 'IRR' });
    expect(await db.subscription.count({ where: { orderId: order.id, status: 'ACTIVE' } })).toBe(1);
    expect(await db.userEntitlement.count({ where: { subscription: { orderId: order.id } } })).toBe(3);
    expect(await photoOffers.publicList()).toEqual(photoSnapshot);expect(JSON.stringify(await photoOffers.publicList())).not.toContain('PRIVATE_RESTORE_PHOTO_DRAFT');
    expect(await db.photoOfferRevision.findMany({orderBy:{id:'asc'}})).toEqual(photoRevisions);
    expect((await db.mediaAsset.findUniqueOrThrow({where:{id:original.id}})).visibility).toBe('private');
    expect(await originalStorage.read(originalKey)).toEqual(originalBytes);
    expect(await photoCheckout.read(user.id,photoOrder.id)).toEqual(photoOrderSnapshot);
    await expect(new PhotoDownloadRepository(db,originalStorage).read(user.id,photoOrderSnapshot.license!.id)).rejects.toThrow('FORBIDDEN');
    await expect(db.photoOrder.update({where:{id:photoOrder.id},data:{amountMinor:1n}})).rejects.toThrow('immutable');
    await expect(db.photoPaymentEvent.deleteMany({where:{orderId:photoOrder.id}})).rejects.toThrow();
    await expect(db.photoRefund.update({where:{orderId:photoOrder.id},data:{amountMinor:1n}})).rejects.toThrow('immutable');
    await expect(db.photoOfferRevision.updateMany({data:{state:'Archived'}})).rejects.toThrow('append-only');
    await expect(db.auditEvent.updateMany({ where: { actorId: user.id }, data: { action: 'tampered' } })).rejects.toThrow('append-only');
    await expect(db.consentRecord.delete({ where: { id: consent.id } })).rejects.toThrow('append-only');
    await expect(db.productRevision.updateMany({ data: { state: 'Archived' } })).rejects.toThrow('append-only');
    await expect(db.order.update({ where: { id: order.id }, data: { userId: 'missing-user' } })).rejects.toThrow('Foreign key constraint');
    await expect(db.narrativeRevision.updateMany({data:{state:'Archived'}})).rejects.toThrow('append-only');
    await expect(db.narrative.update({where:{id:journey.id},data:{kind:'EXPERIENCE'}})).rejects.toThrow('immutable');
    await expect(db.stock.update({where:{productId:products[0].id},data:{onHand:-1}})).rejects.toThrow();
    await expect(db.physicalOrder.update({where:{id:physicalOrder.id},data:{amountMinor:1n}})).rejects.toThrow('immutable');
    await expect(db.physicalPaymentEvent.deleteMany({where:{orderId:physicalOrder.id}})).rejects.toThrow('immutable');
    await expect(db.cartItem.updateMany({where:{productId:products[0].id},data:{quantity:100}})).rejects.toThrow();
    // Also prove rejected writes left every table unchanged.
    expect(await fingerprint(db)).toEqual(before);
    await expect(db.physicalOperationEvent.deleteMany({where:{orderId:physicalOrder.id}})).rejects.toThrow('append-only');
    await expect(db.physicalRefund.update({where:{orderId:physicalOrder.id},data:{amountMinor:1n}})).rejects.toThrow('immutable');
    const {LocalRefundProvider}=await import('../../src/modules/commerce/infrastructure/local-refund');
    vi.stubEnv('PAYMENT_PROVIDER','local');
    try{
      const refundProvider=new LocalRefundProvider('restore-refund-secret-with-at-least-32-characters');
      expect((await operations.executeRefund(administrator.id,physicalOrder.id,refundProvider)).refund?.status).toBe('SUCCEEDED');
      const refundedPhoto=await photoCheckout.executeRefund(administrator.id,photoOrder.id,refundProvider);
      expect(refundedPhoto.refund?.status).toBe('SUCCEEDED');expect(refundedPhoto.license?.status).toBe('REVOKED');expect(refundedPhoto.status).toBe('PAID');
      expect((await photoCheckout.executeRefund(administrator.id,photoOrder.id,refundProvider)).refund?.status).toBe('SUCCEEDED');
      await expect(new PhotoDownloadRepository(db,originalStorage).read(user.id,photoOrderSnapshot.license!.id)).rejects.toThrow('FORBIDDEN');
    }
    finally{vi.unstubAllEnvs();}
    expect(await db.stock.findUnique({where:{productId:products[0].id}})).toMatchObject({reserved:0,committed:0});

    const evidence = { passed: true, method: 'offline-physical-cluster-copy', recoverableAt, backupMs, restoreMs,
      postgresVersion: await db.$queryRaw`SELECT version()`, tables: before,
      checks: ['all-table fingerprints', 'twelve migrations', 'published photo snapshot/private original references and append-only photo revisions', 'operation/refund/event fingerprints and immutability', 'approved refund resumes after restore and releases committed stock once', 'paid physical order/items/verified event and committed stock', 'immutable physical financial snapshots/events', 'Stock/Cart/CartItem rows and approved cart subtotal', 'stock and cart quantity SQL bounds', 'paid subscription order and financial amount', 'VIP authorized/guest denied', 'Persian content and product snapshots', 'catalog media', 'Journey/Experience publication snapshots and parent references', 'narrative identity/revisions immutable', 'audit, consent and product revisions append-only', 'financial foreign key'],
      limits: ['disposable local fixtures only', 'not pg_dump/pg_restore', 'not managed encrypted backups or WAL/PITR', 'not production RPO/RTO or deployment smoke'],
    };
    writeFileSync(resolve(runDirectory, 'result.json'), `${JSON.stringify(evidence, null, 2)}\n`);
    console.log(`Restore drill evidence: ${resolve(runDirectory, 'result.json')}`);
  } finally {
    await db.$disconnect();
    if (restoredRunning) execFileSync(pg_ctl, ['-D', restoredDirectory, '-m', 'fast', '-w', 'stop'], { windowsHide: true, stdio: 'ignore', timeout: 30000 });
    if (sourceRunning) await cluster.stop();
  }
});
