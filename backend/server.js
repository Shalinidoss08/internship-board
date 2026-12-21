
// Starts the API securely.
const express = require('express');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');
const routes = require('./routes');
const { ApiError, errorHandler } = require('./errors');

const app = express();

// Security headers
app.use(cors({
  origin: true
}));

// Hide Express information
app.disable('x-powered-by');

// Limit JSON request size
app.use(express.json({ limit: '20kb' }));

// Rate limit API requests
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests. Please try again later.'
    }
  }
});

app.use('/api', apiLimiter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/internships', routes);

app.use((req) => {
  throw new ApiError(
    404,
    'ROUTE_NOT_FOUND',
    `No route for ${req.method} ${req.path}`
  );
});

app.use(errorHandler);

if (require.main === module) {
  const port = process.env.PORT || 3000;
  const host = process.env.HOST || '127.0.0.1';

  app.listen(port, host, (error) => {
    if (error) throw error;
    console.log(`API running at http://localhost:${port}/api/internships`);
  });
}

module.exports = app;
