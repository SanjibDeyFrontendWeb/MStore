/**
 * Local-only: runs the API against an in-memory MongoDB (no Atlas needed) and seeds it.
 *   npm run dev:memory
 * Data is wiped every restart. For real use, set MONGODB_URI and run `npm start`.
 */
import { MongoMemoryServer } from 'mongodb-memory-server';

const mongod = await MongoMemoryServer.create({ instance: { launchTimeout: 120000 } });
process.env.MONGODB_URI = mongod.getUri('mstore');
process.env.JWT_ACCESS_SECRET ||= 'dev-access-secret-not-for-production';
process.env.JWT_REFRESH_SECRET ||= 'dev-refresh-secret-not-for-production';

const { seed } = await import('./seed/seed.js');
await seed({ disconnect: false });
await import('./server.js');
