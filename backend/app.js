const express = require('express');
const cors = require('cors');
const requestRoutes = require('./routes/requestRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:3000';
app.use(
  cors({
    origin: corsOrigin.split(',').map((origin) => origin.trim()),
  })
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.status(200).json({ ok: true });
});

app.use('/api/requests', requestRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
