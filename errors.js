// One error shape for the whole API: { error: { code, message, details? } }
class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    Object.assign(this, { status, code, details });
  }
}

// Express recognises an error handler by its four parameters.
function errorHandler(err, req, res, next) {
  let { status, code, message, details } = err;
  if (err.type === 'entity.parse.failed') {
    [status, code, message] = [400, 'INVALID_JSON', 'The request body is not valid JSON'];
  } else if (err.type === 'entity.too.large') {
    [status, code, message] = [413, 'PAYLOAD_TOO_LARGE', 'The request body is too large'];
  } else if (!(err instanceof ApiError)) {
    if (status >= 400 && status < 500) {
      [code, message] = ['BAD_REQUEST', 'The request could not be read'];
    } else {
      console.error(err); // full details stay in the server log only
      [status, code, message, details] = [500, 'SERVER_ERROR', 'Something went wrong on the server', undefined];
    }
  }
  if (res.headersSent) return next(err);
  res.status(status).json({ error: { code, message, details } });
}

module.exports = { ApiError, errorHandler };
