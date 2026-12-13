import { Message } from '../models/Message.js';
import { Subscriber } from '../models/Subscriber.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex, getPagination, getSort, paginated } from '../utils/query.js';

/** POST /api/contact — public. */
export async function createMessage(req, res) {
  const message = await Message.create(req.body);
  res.status(201).json({ success: true, message: 'Thanks! Your message has been received — we reply within one business day.', data: { message } });
}

/** GET /api/contact?page=&limit=&search=&status=&sort= — admin. */
export async function listMessages(req, res) {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const filter = {};
  if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
  if (req.query.search) {
    const rx = { $regex: escapeRegex(req.query.search), $options: 'i' };
    filter.$or = [{ name: rx }, { email: rx }, { subject: rx }, { message: rx }];
  }
  const [items, total, counts] = await Promise.all([
    Message.find(filter).sort(getSort(req.query.sort, ['createdAt', 'status', 'name'])).skip(skip).limit(limit).populate('handledBy', 'name'),
    Message.countDocuments(filter),
    Message.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  res.json({ success: true, data: { ...paginated(items, total, { page, limit }), statusCounts: Object.fromEntries(counts.map((c) => [c._id, c.count])) } });
}

/** PATCH /api/contact/:id — admin. { status } */
export async function updateMessage(req, res) {
  const message = await Message.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status, handledBy: req.user._id },
    { returnDocument: 'after', runValidators: true }
  ).populate('handledBy', 'name');
  if (!message) throw ApiError.notFound('Message not found');
  res.json({ success: true, message: `Message marked ${message.status}`, data: { message } });
}

/** DELETE /api/contact/:id — admin. */
export async function deleteMessage(req, res) {
  const message = await Message.findByIdAndDelete(req.params.id);
  if (!message) throw ApiError.notFound('Message not found');
  res.json({ success: true, message: 'Message deleted' });
}

/** POST /api/newsletter — public. Idempotent: subscribing twice is not an error for the visitor. */
export async function subscribe(req, res) {
  const existing = await Subscriber.findOne({ email: req.body.email });
  if (existing) return res.json({ success: true, message: 'You are already on the list — thank you!', data: { subscriber: existing } });
  const subscriber = await Subscriber.create(req.body);
  res.status(201).json({ success: true, message: 'Subscribed! Watch your inbox for new arrivals.', data: { subscriber } });
}

/** GET /api/newsletter?page=&limit=&search= — admin. */
export async function listSubscribers(req, res) {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const filter = req.query.search ? { email: { $regex: escapeRegex(req.query.search), $options: 'i' } } : {};
  const [items, total] = await Promise.all([
    Subscriber.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Subscriber.countDocuments(filter),
  ]);
  res.json({ success: true, data: paginated(items, total, { page, limit }) });
}

/** DELETE /api/newsletter/:id — admin. */
export async function deleteSubscriber(req, res) {
  const s = await Subscriber.findByIdAndDelete(req.params.id);
  if (!s) throw ApiError.notFound('Subscriber not found');
  res.json({ success: true, message: `${s.email} unsubscribed` });
}
