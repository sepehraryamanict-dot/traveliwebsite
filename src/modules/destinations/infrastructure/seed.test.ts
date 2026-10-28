import {expect,test,vi} from 'vitest';
import {seedDestinationPreview} from './seed';
import type {PrismaClient} from '@prisma/client';
test('production fixture seeding is refused before any database operation',async()=>{vi.stubEnv('NODE_ENV','production');try{await expect(seedDestinationPreview({} as PrismaClient)).rejects.toThrow('PREVIEW_ONLY');}finally{vi.unstubAllEnvs();}});
