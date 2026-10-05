import { processDataRequest, expireExports } from '../src/modules/privacy/service';
import { db } from '../src/lib/db';
try { const id = process.argv[2]; if (id) await processDataRequest(id); else await expireExports(); }
finally { await db.$disconnect(); }
