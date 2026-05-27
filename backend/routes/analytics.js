const express = require('express');

const router = express.Router();

router.post('/analytics', (req, res) => {
  const { event, durationMs, success } = req.body || {};

  if (!event || typeof event !== 'string') {
    return res.status(400).json({ error: 'event is required' });
  }

  console.log('[analytics]', {
    event,
    durationMs: durationMs ?? null,
    success: success ?? null,
    at: new Date().toISOString(),
  });

  res.status(204).send();
});

module.exports = router;
