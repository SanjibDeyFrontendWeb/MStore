/**
 * Shared helpers for list endpoints: ?page=&limit=&search=&sort=
 */
export function getPagination(query, { defaultLimit = 12, maxLimit = 100 } = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

/**
 * Turns "?sort=-price,name" into { price: -1, name: 1 } — only whitelisted fields are allowed.
 */
export function getSort(sortParam, allowed, fallback = { createdAt: -1 }) {
  if (!sortParam) return fallback;
  const sort = {};
  for (const raw of String(sortParam).split(',')) {
    const field = raw.trim().replace(/^-/, '');
    if (allowed.includes(field)) sort[field] = raw.trim().startsWith('-') ? -1 : 1;
  }
  return Object.keys(sort).length ? sort : fallback;
}

export function escapeRegex(str = '') {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function paginated(items, total, { page, limit }) {
  return {
    items,
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  };
}

/** Parse "YYYY-MM-DD" style ranges into a Mongo createdAt filter. `to` is inclusive. */
export function dateRange(from, to) {
  const range = {};
  if (from) {
    const d = new Date(from);
    if (!Number.isNaN(d.getTime())) range.$gte = d;
  }
  if (to) {
    const d = new Date(to);
    if (!Number.isNaN(d.getTime())) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(to)) d.setUTCHours(23, 59, 59, 999);
      range.$lte = d;
    }
  }
  return Object.keys(range).length ? range : null;
}
