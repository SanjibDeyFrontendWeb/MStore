/**
 * Seeds demo data: users in every role, demo shoppers, categories, products, stock history and 14 days of orders.
 *   npm run seed           (uses MONGODB_URI from .env — WIPES the collections first)
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import { pathToFileURL } from 'node:url';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { StockMovement } from '../models/StockMovement.js';
import { Message } from '../models/Message.js';
import { Subscriber } from '../models/Subscriber.js';
import { Customer } from '../models/Customer.js';
import { DEMO_CUSTOMERS } from './customers.js';

const img = (id, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const CATEGORIES = [
  { name: 'Electronics', description: 'Audio, cameras and everyday tech.', image: img('1505740420928-5e560c06d30e') },
  { name: 'Fashion', description: 'Wardrobe staples cut from honest fabric.', image: img('1489987707025-afc232f7ea0f') },
  { name: 'Footwear', description: 'Sneakers and shoes built to be walked in.', image: img('1549298916-b41d501d3772') },
  { name: 'Accessories', description: 'Watches, jewellery, eyewear and carry goods.', image: img('1523275335684-37898b6baf30') },
  { name: 'Home & Living', description: 'Furniture and objects for a calmer home.', image: img('1484101403633-562f891dc89a') },
  { name: 'Beauty', description: 'Fragrance and skincare rituals.', image: img('1556228578-8c89e6adf883') },
  { name: 'Books', description: 'Stories, ideas and well-made paper.', image: img('1495446815901-a7297e633e8d') },
  { name: 'Coffee & Pantry', description: 'Small-batch beans and kitchen goods.', image: img('1447933601403-0c6688de566e') },
];

// [name, category, price, compareAt, stock, threshold, brand, imageIds[], featured, description]
const PRODUCTS = [
  ['Aurora Wireless Headphones', 'Electronics', 7499, 9999, 34, 8, 'Sonora', ['1505740420928-5e560c06d30e', '1484704849700-f032a568e944', '1583394838336-acd977736f90', '1550009158-9ebf69173e03'], true, 'Over-ear wireless headphones with adaptive noise cancelling and 40-hour battery life.'],
  ['Studio Monitor Headphones', 'Electronics', 5299, null, 6, 8, 'Sonora', ['1583394838336-acd977736f90', '1550009158-9ebf69173e03', '1484704849700-f032a568e944'], false, 'Flat-response closed-back headphones for mixing and long listening sessions.'],
  ['Heritage Instant Camera', 'Electronics', 18999, 21999, 4, 5, 'Lumen', ['1526170375885-4d8ecf77b99f', '1615655406736-b37c4fabf923'], true, 'A modern take on the classic instant camera — manual dials, sharp glass, timeless shape.'],
  ['Pulse Smartwatch S2', 'Electronics', 12999, 14999, 22, 6, 'Kairo', ['1546868871-7041f2a55e12', '1593344484962-796055d4a3a4', '1523275335684-37898b6baf30'], true, 'Always-on AMOLED display, heart-rate tracking and a week of battery.'],
  ['Nova Ultrabook 14"', 'Electronics', 84999, 92999, 9, 4, 'Arcline', ['1525547719571-a2d4ac8945e2', '1496181133206-80ce9b88a853', '1484807352052-23338990c6c6'], true, 'Aluminium unibody, 16 GB RAM, 1 TB SSD and an all-day battery.'],
  ['Orbit Phone 15', 'Electronics', 64999, null, 0, 5, 'Arcline', ['1610945415295-d9bbf067e59c', '1593344484962-796055d4a3a4'], false, 'Edge-to-edge OLED, triple camera system and a titanium frame.'],
  ['Mono Wireless Earbuds', 'Electronics', 3499, 4299, 41, 10, 'Sonora', ['1590658268037-6bf12165a8df', '1572569511254-d8f925fe2cbb'], false, 'True wireless earbuds with a pocketable charging case and 30-hour battery.'],
  ['Creator Desk Setup Kit', 'Electronics', 22999, 25999, 7, 3, 'Arcline', ['1542751371-adc38448a05e', '1593642632559-0c6d3fc62b89', '1587829741301-dc798b83add3', '1527814050087-3793815479db'], false, 'Monitor arm, low-profile keyboard and precision mouse for a clean, productive desk.'],

  ['Essential Cotton Tee', 'Fashion', 899, 1199, 120, 25, 'Common Thread', ['1521572163474-6864f9cf17ab', '1564584217132-2271feaeb3c5', '1554568218-0f1715e72254', '1618354691373-d851c5c3a990'], false, 'Heavyweight 220 GSM organic cotton tee with a relaxed fit.'],
  ['Weekend Fleece Sweatshirt', 'Fashion', 2499, 2999, 18, 15, 'Common Thread', ['1620799140408-edc6dcb6d633', '1556821840-3a63f95609a7', '1578587018452-892bacefd3f2'], true, 'Brushed-back fleece sweatshirt with ribbed cuffs and a relaxed drop shoulder.'],
  ['Denim Trucker Jacket', 'Fashion', 4499, 5299, 12, 5, 'Maison M', ['1611312449408-fcece27cdbb7', '1542272604-787c3835535d', '1523381210434-271e8be1f52b'], true, 'Rigid 13 oz denim that softens and fades with every wear.'],
  ['Utility Bomber Jacket', 'Fashion', 5999, null, 7, 10, 'Maison M', ['1591047139829-d91aecb6caea', '1556905055-8f358a7a47b2', '1489987707025-afc232f7ea0f'], false, 'Water-repellent shell with a quilted lining and brass hardware.'],
  ['Merino Rib Beanie', 'Fashion', 1199, 1499, 3, 10, 'Common Thread', ['1576871337632-b9aef4c17ab9', '1525507119028-ed4c629a60a3', '1556905055-8f358a7a47b2'], false, 'Soft extra-fine merino in a classic ribbed fold-over cut.'],

  ['Velocity Runner', 'Footwear', 6499, 7999, 27, 8, 'Stride', ['1600185365483-26d7a4cc7519', '1608231387042-66d1773070a5', '1491553895911-0055eca6402d'], true, 'Lightweight running shoe with responsive foam and a breathable knit upper.'],
  ['Classic Court Sneaker', 'Footwear', 4299, null, 3, 8, 'Stride', ['1608231387042-66d1773070a5', '1491553895911-0055eca6402d', '1600185365483-26d7a4cc7519'], false, 'Clean leather court sneaker that goes with everything.'],
  ['Heritage Suede Sneaker', 'Footwear', 5799, 6499, 15, 6, 'Stride', ['1549298916-b41d501d3772', '1560343090-f0409e92791a', '1525966222134-fcfa99b8ae77'], false, 'Tan suede upper, gum sole and cushioned insole for all-day wear.'],
  ['Everyday Canvas Low', 'Footwear', 2199, 2599, 44, 10, 'Stride', ['1525966222134-fcfa99b8ae77', '1560343090-f0409e92791a', '1491553895911-0055eca6402d'], false, 'Vulcanised canvas low-top, the original weekend shoe.'],

  ['Meridian Automatic Watch', 'Accessories', 15999, 18999, 11, 4, 'Kairo', ['1523275335684-37898b6baf30', '1585123334904-845d60e97b29', '1522312346375-d1a52e2b99b3', '1593998066526-65fcab3021a2'], true, 'Sapphire crystal, exhibition caseback and a 42-hour power reserve.'],
  ['Riviera Sunglasses', 'Accessories', 2899, 3499, 2, 6, 'Solis', ['1572635196237-14b3f281503f', '1511499767150-a48a237f0083'], false, 'Polarised lenses in a hand-polished acetate frame.'],
  ['Leather Top-Handle Bag', 'Accessories', 8999, 10999, 8, 5, 'Maison M', ['1584917865442-de89df76afd3', '1590874103328-eac38a683ce7', '1544816155-12df9643f363'], true, 'Full-grain leather bag with a structured body and detachable strap.'],
  ['Commuter Backpack', 'Accessories', 3999, null, 26, 8, 'Maison M', ['1553062407-98eeb64c6a62', '1622560480605-d83c853bc5c3', '1544816155-12df9643f363'], false, 'Water-resistant 22 L backpack with a padded 16" laptop sleeve.'],
  ['Gold Pendant Necklace', 'Accessories', 6499, 7499, 9, 4, 'Aurum', ['1599643478518-a784e5dc4c8f', '1606760227091-3dd870d97f1d'], false, '18k gold-plated sterling silver pendant on a fine 45 cm chain.'],

  ['Linen Lounge Sofa', 'Home & Living', 54999, 64999, 3, 2, 'Nordhaus', ['1555041469-a586c61ea9bc', '1484101403633-562f891dc89a', '1493663284031-b7e3aefcae8e', '1583847268964-b28dc8f51f92'], true, 'Deep-seated three-seater wrapped in washable stonewashed linen.'],
  ['Oslo Accent Chair', 'Home & Living', 12499, null, 6, 3, 'Nordhaus', ['1598300042247-d088f8ab3a91', '1517705008128-361805f42e86', '1519710164239-da123dc03ef4', '1567538096630-e0c55bd6374c'], false, 'Solid oak frame with a sculpted, upholstered seat.'],
  ['Arc Floor Lamp', 'Home & Living', 6999, 7999, 12, 4, 'Nordhaus', ['1507473885765-e6ed057f782c', '1513506003901-1e6a229e2d15', '1556228453-efd6c1ff04f6'], false, 'Warm dimmable light on a brushed metal arc.'],
  ['Stoneware Mug Set', 'Home & Living', 1299, 1599, 60, 15, 'Clay & Co', ['1514228742587-6b1558fcca3d', '1514432324607-a09d9b4aefdd'], false, 'Set of four hand-glazed stoneware mugs, 350 ml.'],
  ['Hand-Loomed Area Rug', 'Home & Living', 14999, 17999, 5, 3, 'Nordhaus', ['1600166898405-da9535204843', '1505693416388-ac5ce068fe85', '1616486338812-3dadae4b4ace'], false, 'Wool and cotton flat-weave rug, 160 × 230 cm.'],

  ['Noir Eau de Parfum', 'Beauty', 4999, 5999, 19, 6, 'Atelier Rose', ['1563170351-be82bc888aa4', '1608571423902-eed4a5ad8108', '1598440947619-2c35fc9aa908'], true, 'Amber, oud and black pepper — a warm evening fragrance.'],
  ['Bloom Eau de Toilette', 'Beauty', 3599, null, 5, 6, 'Atelier Rose', ['1608571423902-eed4a5ad8108', '1563170351-be82bc888aa4'], false, 'Bright florals with a soft musk base.'],
  ['Daily Ritual Skincare Kit', 'Beauty', 2799, 3299, 32, 8, 'Pure Form', ['1556228578-8c89e6adf883', '1631729371254-42c2892f0e6e', '1612817288484-6f916006741a'], true, 'Cleanser, serum and moisturiser for a simple three-step routine.'],
  ['Hydra Serum 30 ml', 'Beauty', 1499, null, 48, 10, 'Pure Form', ['1598440947619-2c35fc9aa908', '1617897903246-719242758050', '1620916566398-39f1143ab7be'], false, 'Hyaluronic acid serum for lasting hydration.'],
  ['Colour Edit Makeup Set', 'Beauty', 2299, 2799, 14, 5, 'Pure Form', ['1596462502278-27bfdc403348', '1586495777744-4413f21062fa', '1571781926291-c477ebfd024b'], false, 'Lip, cheek and brow essentials in six everyday shades.'],

  ['Notes on Design (Hardcover)', 'Books', 699, 899, 23, 5, 'Penmark', ['1544947950-fa07a98d237f', '1532012197267-da84d127e765', '1495446815901-a7297e633e8d'], false, 'Essays on human-centred design, in a durable cloth-bound edition.'],
  ['Reader’s Collection Box Set', 'Books', 2499, 2999, 9, 4, 'Penmark', ['1512820790803-83ca734da794', '1495446815901-a7297e633e8d', '1532012197267-da84d127e765'], false, 'Five modern classics in a cloth-bound slipcase.'],
  ['Studio Journal & Pen Set', 'Books', 999, 1299, 40, 10, 'Penmark', ['1631214524020-7e18db9a8f92', '1507925921958-8a62f3d1a50d', '1544947950-fa07a98d237f'], false, 'Lay-flat dotted journal with a weighted brass pen.'],

  ['Single-Origin Coffee Beans 1 kg', 'Coffee & Pantry', 1299, 1499, 75, 20, 'Roastery 9', ['1559056199-641a0ac8b55e', '1447933601403-0c6688de566e', '1514432324607-a09d9b4aefdd'], true, 'Medium roast Ethiopian beans with notes of cocoa and stone fruit.'],
  ['Pour-Over Brewing Kit', 'Coffee & Pantry', 2299, 2799, 14, 5, 'Roastery 9', ['1495474472287-4d71bcdd2085', '1509042239860-f550ce710b93', '1447933601403-0c6688de566e'], false, 'Glass dripper, carafe and filters for a clean, bright cup.'],
  ['Espresso Blend 500 g', 'Coffee & Pantry', 749, null, 1, 15, 'Roastery 9', ['1509042239860-f550ce710b93', '1447933601403-0c6688de566e', '1559056199-641a0ac8b55e'], false, 'Dark, syrupy espresso blend with a caramel finish.'],
  ['Tea & Treats Gift Box', 'Coffee & Pantry', 1899, 2199, 20, 6, 'Clay & Co', ['1597481499750-3e6b22637e12', '1514432324607-a09d9b4aefdd'], false, 'Loose-leaf teas, shortbread and a ceramic infuser, gift-wrapped.'],
  ['Chef’s Kitchen Essentials', 'Coffee & Pantry', 3999, 4599, 17, 5, 'Clay & Co', ['1556909114-f6e7ad7d3136', '1514228742587-6b1558fcca3d'], false, 'Knives, boards and utensils for the everyday cook.'],
];

const env = (k, d) => process.env[k] || d;

export async function seed({ disconnect = true } = {}) {
  if (mongoose.connection.readyState !== 1) await mongoose.connect(process.env.MONGODB_URI);
  console.log('… seeding', mongoose.connection.name);

  await Promise.all([User.deleteMany({}), Category.deleteMany({}), Product.deleteMany({}), Order.deleteMany({}), StockMovement.deleteMany({}), Message.deleteMany({}), Subscriber.deleteMany({}), Customer.deleteMany({})]);

  // ---- users (passwords are hashed by the pre-save hook) ----
  const superadmin = await User.create({ name: 'Sanya Rao', email: env('SEED_SUPERADMIN_EMAIL', 'super@mstore.dev'), password: env('SEED_SUPERADMIN_PASSWORD', 'Super@123'), role: 'superadmin', status: 'approved' });
  const admin = await User.create({ name: 'Arjun Mehta', email: env('SEED_ADMIN_EMAIL', 'admin@mstore.dev'), password: env('SEED_ADMIN_PASSWORD', 'Admin@123'), role: 'admin', status: 'approved', approvedBy: superadmin._id, approvedAt: new Date() });
  const staff = await User.create({ name: 'Priya Sharma', email: env('SEED_STAFF_EMAIL', 'staff@mstore.dev'), password: env('SEED_STAFF_PASSWORD', 'Staff@123'), role: 'staff', status: 'approved', approvedBy: admin._id, approvedAt: new Date(), phone: '+91 9876543210' });
  const staff2 = await User.create({ name: 'Rahul Verma', email: 'rahul@mstore.dev', password: 'Staff@123', role: 'staff', status: 'approved', approvedBy: admin._id, approvedAt: new Date() });
  await User.create([
    { name: 'Neha Kapoor', email: 'neha@mstore.dev', password: 'Staff@123', role: 'staff', status: 'pending' },
    { name: 'Vikram Singh', email: 'vikram@mstore.dev', password: 'Staff@123', role: 'staff', status: 'pending' },
    { name: 'Karan Malhotra', email: 'karan@mstore.dev', password: 'Staff@123', role: 'staff', status: 'blocked' },
  ]);

  // ---- shoppers ----
  const customers = await Customer.create(DEMO_CUSTOMERS.map(({ address, ...c }) => c));
  const addressOf = new Map(customers.map((c, i) => [c._id.toString(), DEMO_CUSTOMERS[i].address]));

  // ---- categories ----
  const cats = [];
  for (const c of CATEGORIES) cats.push(await Category.create(c));
  const catByName = new Map(cats.map((c) => [c.name, c]));

  // ---- products + opening stock (stock is set to the target AFTER the seeded orders below) ----
  const products = [];
  for (const [i, [name, cat, price, compareAtPrice, stock, lowStockThreshold, brand, imgs, isFeatured, description]] of PRODUCTS.entries()) {
    products.push({
      doc: await Product.create({
        name, sku: `MS-${String(1001 + i)}`, category: catByName.get(cat)._id, price,
        ...(compareAtPrice ? { compareAtPrice } : {}),
        stock: 0, lowStockThreshold, brand, images: imgs.map((id) => img(id)), isFeatured, description,
        tags: [cat.toLowerCase(), brand.toLowerCase()], createdBy: admin._id,
      }),
      target: stock,
    });
  }

  // ---- 14 days of historical orders ----
  const buyers = [staff, staff2, admin];
  const sold = new Map();
  const orders = [];
  let seq = 0;
  for (let day = 13; day >= 0; day--) {
    const perDay = 1 + ((day * 7) % 4);
    for (let n = 0; n < perDay; n++) {
      const when = new Date();
      when.setUTCDate(when.getUTCDate() - day);
      when.setUTCHours(4 + n * 3, (seq * 17) % 60, 0, 0);
      const lineCount = 1 + ((seq + day) % 3);
      const lines = [];
      for (let l = 0; l < lineCount; l++) {
        const { doc } = products[(seq * 5 + l * 11 + day) % products.length];
        if (lines.some((x) => x.product.equals(doc._id))) continue;
        const quantity = 1 + ((seq + l) % 3);
        lines.push({ product: doc._id, name: doc.name, sku: doc.sku, image: doc.images[0], price: doc.price, quantity, subtotal: doc.price * quantity });
      }
      const online = seq % 3 === 1; // every third order comes from the online store
      const status = day > 2 ? (seq % 9 === 0 ? 'cancelled' : 'completed') : (online ? ['pending', 'processing', 'shipped'] : ['pending', 'processing', 'completed'])[seq % 3];
      if (status !== 'cancelled') for (const ln of lines) sold.set(ln.product.toString(), (sold.get(ln.product.toString()) || 0) + ln.quantity);
      const subtotal = lines.reduce((s, x) => s + x.subtotal, 0);
      const number = `MS-${when.toISOString().slice(2, 10).replace(/-/g, '')}-${String(seq).padStart(4, '0')}`;
      const totalItems = lines.reduce((s, x) => s + x.quantity, 0);
      if (online) {
        const shopper = customers[Math.floor(seq / 3) % customers.length];
        const address = addressOf.get(shopper._id.toString());
        const shippingFee = subtotal >= 2999 ? 0 : 99; // same rule as checkout
        const card = seq % 2 === 0;
        const paid = card || status === 'completed';
        orders.push({
          orderNumber: number, channel: 'online', customer: shopper._id, items: lines, totalItems,
          subtotal, tax: 0, shippingFee, total: subtotal + shippingFee, status,
          customerName: address.fullName, shippingAddress: address, billingAddress: address,
          payment: card
            ? { method: 'card', status: status === 'cancelled' ? 'refunded' : 'paid', cardBrand: 'Visa', cardLast4: '1111', transactionId: `DEMO-${seq}`, paidAt: when }
            : { method: 'cod', status: status === 'cancelled' ? 'failed' : paid ? 'paid' : 'pending', ...(paid ? { paidAt: when } : {}) },
          statusHistory: [{ status: 'pending', at: when, note: card ? 'Order placed · paid by card' : 'Order placed · Cash on Delivery' }, ...(status !== 'pending' ? [{ status, by: admin._id, at: when }] : [])],
          createdAt: when, updatedAt: when,
        });
      } else {
        const buyer = buyers[seq % buyers.length];
        orders.push({
          orderNumber: number, channel: 'staff',
          user: buyer._id, items: lines, totalItems,
          subtotal, tax: 0, total: subtotal, status,
          customerName: ['Walk-in customer', 'Mr. Iyer', 'Ms. Das', 'Corporate order'][seq % 4],
          statusHistory: [{ status: 'pending', by: buyer._id, at: when, note: 'Order placed' }, ...(status !== 'pending' ? [{ status, by: admin._id, at: when }] : [])],
          createdAt: when, updatedAt: when,
        });
      }
      seq++;
    }
  }
  const insertedOrders = await Order.insertMany(orders, { timestamps: false });

  // opening stock = what's left now + what was sold → movements stay mathematically consistent
  const movements = [];
  for (const { doc, target } of products) {
    const soldQty = sold.get(doc._id.toString()) || 0;
    const opening = target + soldQty;
    const created = new Date();
    created.setUTCDate(created.getUTCDate() - 15);
    movements.push({ product: doc._id, type: 'initial', quantity: opening, stockAfter: opening, note: 'Opening stock', by: admin._id, createdAt: created, updatedAt: created });
    doc.stock = target;
    await doc.save();
  }
  let running = new Map(movements.map((m) => [m.product.toString(), m.stockAfter]));
  for (const o of insertedOrders) {
    if (o.status === 'cancelled') continue;
    for (const ln of o.items) {
      const key = ln.product.toString();
      const after = running.get(key) - ln.quantity;
      running.set(key, after);
      movements.push({ product: ln.product, type: 'sale', quantity: -ln.quantity, stockAfter: after, order: o._id, by: o.user, note: o.orderNumber, createdAt: o.createdAt, updatedAt: o.createdAt });
    }
  }
  await StockMovement.insertMany(movements, { timestamps: false });

  await Message.create([
    { name: 'Ananya Iyer', email: 'ananya@example.com', subject: 'Bulk order for office', message: 'Hi, we would like 40 Stoneware Mug Sets for our new office. Can you share a bulk price?' },
    { name: 'Rohit Das', email: 'rohit@example.com', subject: 'Restock date for Orbit Phone', message: 'The Orbit Phone 15 shows out of stock. When will it be available again?', status: 'read' },
    { name: 'Meera Nair', email: 'meera@example.com', subject: 'Return question', message: 'Can I exchange the Classic Court Sneaker for a different size within 7 days?' },
  ]);
  await Subscriber.create([{ email: 'hello@example.com' }, { email: 'deals@example.com', source: 'home' }]);

  console.log(`✔ Seeded ${await User.countDocuments()} users, ${cats.length} categories, ${products.length} products, ${customers.length} customers, ${insertedOrders.length} orders`);
  console.log('  Super admin:', superadmin.email, '/', env('SEED_SUPERADMIN_PASSWORD', 'Super@123'));
  console.log('  Admin      :', admin.email, '/', env('SEED_ADMIN_PASSWORD', 'Admin@123'));
  console.log('  Staff      :', staff.email, '/', env('SEED_STAFF_PASSWORD', 'Staff@123'));
  console.log('  Customer   :', DEMO_CUSTOMERS[0].email, '/', DEMO_CUSTOMERS[0].password);

  if (disconnect) await mongoose.disconnect();
}

// Run directly: `node src/seed/seed.js`
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.env.MONGODB_URI) {
    console.error('✖ MONGODB_URI is not set — copy .env.example to .env first');
    process.exit(1);
  }
  seed().catch((err) => {
    console.error('✖ Seed failed:', err);
    process.exit(1);
  });
}
