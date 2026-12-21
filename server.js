// Starts the API. Run with: npm start
const express = require('express');
const routes = require('./routes');
const { ApiError, errorHandler } = require('./errors');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/internships', routes);
app.use((req) => { throw new ApiError(404, 'ROUTE_NOT_FOUND', `No route for ${req.method} ${req.path}`); });
app.use(errorHandler);

if (require.main === module) {
  const port = process.env.PORT || 3000;
  const host = process.env.HOST || '127.0.0.1'; // only this computer, as there is no login yet
  app.listen(port, host, (error) => {
    if (error) throw error;
    console.log(`API running at http://localhost:${port}/api/internships`);
  });
}

module.exports = app;
