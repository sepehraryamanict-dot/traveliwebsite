import { createAuth } from './config';
import { db } from '../db';
export const auth = createAuth(db);
