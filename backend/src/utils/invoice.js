import PDFDocument from 'pdfkit';

/**
 * Streams an A4 PDF invoice for an order straight to the response (nothing is written to disk).
 * Built-in PDF fonts have no ₹ glyph, so amounts are printed as "Rs. 1,299.00".
 */
const INK = '#141311';
const MUTED = '#6f6a62';
const CLAY = '#b5532a';
const LINE = '#e6e1d8';

const inr = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rs = (n) => `Rs. ${inr.format(Number(n) || 0)}`;
const day = (d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

const STATUS_LABEL = { pending: 'Order placed', processing: 'Processing', shipped: 'Shipped', completed: 'Delivered', cancelled: 'Cancelled' };
const PAY_LABEL = { cod: 'Cash on Delivery', card: 'Card (demo)' };
const PAY_STATUS = { pending: 'Due on delivery', paid: 'Paid', refunded: 'Refunded', failed: 'Not collected' };

function addressLines(a) {
  if (!a) return [];
  return [
    a.fullName,
    a.line1,
    a.line2,
    a.landmark && `Near ${a.landmark}`,
    `${a.city}, ${a.state} - ${a.pincode}`,
    a.country || 'India',
    a.phone && `Phone: ${a.phone}`,
  ].filter(Boolean);
}

export function invoiceFilename(order) {
  return `MStore-Invoice-${order.orderNumber}.pdf`;
}

export function sendInvoice(res, order) {
  const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: `Invoice ${order.orderNumber}`, Author: 'MStore' } });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${invoiceFilename(order)}"`);
  res.setHeader('Cache-Control', 'private, no-store');
  doc.pipe(res);

  const left = 50;
  const right = doc.page.width - 50;
  const width = right - left;

  // ---- header ----
  doc.fillColor(INK).font('Helvetica-Bold').fontSize(26).text('MStore', left, 50, { continued: true }).fillColor(CLAY).text('.');
  doc.fillColor(MUTED).font('Helvetica').fontSize(9)
    .text('Considered goods for everyday living', left, 82)
    .text('support@mstore.dev  ·  www.mstore.dev', left, 95);

  doc.fillColor(INK).font('Helvetica-Bold').fontSize(18).text('TAX INVOICE', left, 50, { width, align: 'right' });
  doc.font('Helvetica').fontSize(9).fillColor(MUTED);
  const meta = [
    ['Invoice no.', `INV-${order.orderNumber.replace(/^MS-/, '')}`],
    ['Order no.', order.orderNumber],
    ['Order date', day(order.createdAt)],
    ['Status', STATUS_LABEL[order.status] ?? order.status],
  ];
  meta.forEach(([k, v], i) => {
    doc.fillColor(MUTED).text(k, right - 220, 76 + i * 13, { width: 90, align: 'right' });
    doc.fillColor(INK).font('Helvetica-Bold').text(v, right - 125, 76 + i * 13, { width: 125, align: 'right' }).font('Helvetica');
  });

  doc.moveTo(left, 140).lineTo(right, 140).lineWidth(1).strokeColor(LINE).stroke();

  // ---- addresses ----
  let y = 155;
  const ship = order.shippingAddress;
  const bill = order.billingAddress || ship;
  const blocks = ship
    ? [['BILL TO', addressLines(bill)], ['SHIP TO', addressLines(ship)]]
    : [['PLACED BY', [order.user?.name, order.user?.email, order.customerName && `For: ${order.customerName}`].filter(Boolean)]];
  const colW = width / 2 - 10;
  let tallest = 0;
  blocks.forEach(([title, lines], i) => {
    const x = left + i * (colW + 20);
    doc.fillColor(CLAY).font('Helvetica-Bold').fontSize(8).text(title, x, y, { characterSpacing: 1 });
    doc.fillColor(INK).font('Helvetica').fontSize(10);
    let yy = y + 14;
    lines.forEach((l, j) => {
      doc.font(j === 0 ? 'Helvetica-Bold' : 'Helvetica').text(l, x, yy, { width: colW });
      yy = doc.y + 1;
    });
    tallest = Math.max(tallest, yy - y);
  });
  y += tallest + 18;

  // ---- items table ----
  const cols = [
    { key: '#', x: left, w: 24, align: 'left' },
    { key: 'Item', x: left + 24, w: 235, align: 'left' },
    { key: 'Qty', x: left + 259, w: 50, align: 'right' },
    { key: 'Rate', x: left + 309, w: 90, align: 'right' },
    { key: 'Amount', x: left + 399, w: width - 399, align: 'right' },
  ];
  doc.rect(left, y, width, 24).fill('#f4f1ec');
  doc.fillColor(MUTED).font('Helvetica-Bold').fontSize(8);
  cols.forEach((c) => doc.text(c.key.toUpperCase(), c.x + 6, y + 8, { width: c.w - 12, align: c.align, characterSpacing: 0.5 }));
  y += 30;

  doc.font('Helvetica').fontSize(10).fillColor(INK);
  order.items.forEach((it, i) => {
    if (y > doc.page.height - 200) { doc.addPage(); y = 50; }
    const rowTop = y;
    doc.fillColor(INK).font('Helvetica-Bold').text(it.name, cols[1].x + 6, rowTop, { width: cols[1].w - 12 });
    const nameBottom = doc.y;
    doc.font('Helvetica').fontSize(8).fillColor(MUTED).text(`SKU ${it.sku}`, cols[1].x + 6, nameBottom + 1, { width: cols[1].w - 12 });
    const bottom = doc.y;
    doc.fontSize(10).fillColor(INK);
    doc.text(String(i + 1), cols[0].x + 6, rowTop, { width: cols[0].w - 6 });
    doc.text(String(it.quantity), cols[2].x + 6, rowTop, { width: cols[2].w - 12, align: 'right' });
    doc.text(rs(it.price), cols[3].x + 6, rowTop, { width: cols[3].w - 12, align: 'right' });
    doc.font('Helvetica-Bold').text(rs(it.subtotal), cols[4].x + 6, rowTop, { width: cols[4].w - 12, align: 'right' }).font('Helvetica');
    y = bottom + 10;
    doc.moveTo(left, y - 5).lineTo(right, y - 5).strokeColor(LINE).lineWidth(0.5).stroke();
  });

  // ---- totals ----
  y += 6;
  const totals = [
    ['Subtotal', rs(order.subtotal)],
    ['Shipping', order.shippingFee ? rs(order.shippingFee) : 'Free'],
    ['Tax (GST)', order.tax ? rs(order.tax) : 'Included in price'],
  ];
  const tx = right - 230;
  totals.forEach(([k, v]) => {
    doc.fillColor(MUTED).fontSize(10).text(k, tx, y, { width: 110 });
    doc.fillColor(INK).text(v, tx + 110, y, { width: 120, align: 'right' });
    y += 17;
  });
  doc.rect(tx - 10, y + 2, 240, 32).fill(INK);
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(12).text('Total', tx, y + 12, { width: 110 })
    .text(rs(order.total), tx + 110, y + 12, { width: 120, align: 'right' });

  // payment (left of totals)
  if (order.payment) {
    const py = y - 51;
    doc.fillColor(CLAY).font('Helvetica-Bold').fontSize(8).text('PAYMENT', left, py, { characterSpacing: 1 });
    doc.fillColor(INK).font('Helvetica').fontSize(10)
      .text(PAY_LABEL[order.payment.method] ?? order.payment.method, left, py + 14)
      .fillColor(MUTED).fontSize(9);
    if (order.payment.cardLast4) doc.text(`${order.payment.cardBrand ?? 'Card'} ending ${order.payment.cardLast4}`);
    doc.text(`Status: ${PAY_STATUS[order.payment.status] ?? order.payment.status}`);
    if (order.payment.transactionId) doc.text(`Ref: ${order.payment.transactionId}`);
  }

  // ---- footer ----
  const fy = doc.page.height - 110;
  doc.moveTo(left, fy).lineTo(right, fy).strokeColor(LINE).lineWidth(1).stroke();
  doc.fillColor(INK).font('Helvetica-Bold').fontSize(10).text('Thank you for shopping with MStore!', left, fy + 14, { width, align: 'center' });
  doc.fillColor(MUTED).font('Helvetica').fontSize(8)
    .text('This is a computer-generated invoice and does not need a signature. Prices are inclusive of all taxes.', left, fy + 30, { width, align: 'center' })
    .text('Demo project — no real payment was taken.', left, fy + 42, { width, align: 'center' });

  doc.end();
}
