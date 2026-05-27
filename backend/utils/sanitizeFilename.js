const path = require('path');

function sanitizeFilename(filename) {
  const base = path.basename(filename || 'audio');
  return base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 200);
}

module.exports = { sanitizeFilename };
