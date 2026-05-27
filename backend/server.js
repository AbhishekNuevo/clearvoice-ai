require('dotenv').config();

const express = require('express');
const cors = require('cors');
const healthRoutes = require('./routes/health');
const analyticsRoutes = require('./routes/analytics');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3001;

function getAllowedOrigins() {
  const fromEnv = process.env.FRONTEND_URL || 'http://localhost:5173';
  const origins = fromEnv
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  origins.push('http://localhost:5173', 'http://127.0.0.1:5173');
  return [...new Set(origins)];
}

app.use(
  cors({
    origin: getAllowedOrigins(),
    methods: ['GET', 'POST', 'OPTIONS'],
  })
);

app.use(express.json());
app.use(healthRoutes);
app.use(analyticsRoutes);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`ClearVoice AI backend running on http://localhost:${PORT}`);
});
