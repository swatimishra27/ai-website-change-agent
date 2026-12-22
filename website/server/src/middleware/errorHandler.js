export function notFound(req, res, next) {
  if (!req.path.startsWith('/api')) return next();
  res.status(404).json({ ok: false, message: 'Not found' });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  const status = err.type === 'entity.parse.failed' ? 400 : err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ ok: false, message: status === 500 ? 'Internal server error' : err.message });
}
