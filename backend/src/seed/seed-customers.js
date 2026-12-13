/**
 * Adds the demo shopper accounts to an EXISTING database without touching anything else.
 *   npm run seed:customers
 * Safe to run more than once: accounts whose email already exists are skipped.
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import { Customer } from '../models/Customer.js';
import { DEMO_CUSTOMERS } from './customers.js';

if (!process.env.MONGODB_URI) {
  console.error('✖ MONGODB_URI is not set — copy .env.example to .env first');
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI);
await Customer.init(); // make sure the unique indexes exist
let added = 0;
for (const { address, ...c } of DEMO_CUSTOMERS) {
  if (await Customer.exists({ email: c.email })) continue;
  await Customer.create(c);
  added++;
}
console.log(`✔ ${added} demo customer(s) added, ${DEMO_CUSTOMERS.length - added} already present`);
console.log('  Customer login:', DEMO_CUSTOMERS[0].email, '/', DEMO_CUSTOMERS[0].password);
await mongoose.disconnect();
