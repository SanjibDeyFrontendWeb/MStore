import { assertEnv, env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

assertEnv();

async function start() {
  await connectDB(env.mongoUri);
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`✔ MStore API listening on http://localhost:${env.port}  (allowed origins: ${env.clientUrls.join(', ')})`);
  });
}

process.on('unhandledRejection', (err) => {
  console.error('✖ Unhandled rejection:', err);
});

start().catch((err) => {
  console.error('✖ Failed to start server:', err.message);
  process.exit(1);
});
