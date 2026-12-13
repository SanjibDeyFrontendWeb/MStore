import { ApiError } from '../utils/ApiError.js';

/**
 * validate({ body, params, query }) — each is a zod schema.
 * Bad input → 400 with a list of { field, message } so the UI can show exact errors.
 * Parsed (trimmed / coerced) values replace req.body; parsed query lives on req.validated.query.
 */
export function validate(schemas) {
  return (req, _res, next) => {
    const details = [];
    req.validated = {};

    for (const key of ['params', 'query', 'body']) {
      const schema = schemas[key];
      if (!schema) continue;
      const result = schema.safeParse(req[key] ?? {});
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({ field: issue.path.join('.') || key, message: issue.message });
        }
      } else {
        req.validated[key] = result.data;
        if (key === 'body') req.body = result.data;
      }
    }

    if (details.length) {
      throw ApiError.badRequest(details[0].message, details);
    }
    next();
  };
}
