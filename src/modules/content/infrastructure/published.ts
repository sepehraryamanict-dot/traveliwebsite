import { cache } from 'react';
import { db } from '../../../lib/db';
import { PrismaContentRepository } from './repository';
export const publishedContent = cache(async () => new PrismaContentRepository(db).published('fa'));
