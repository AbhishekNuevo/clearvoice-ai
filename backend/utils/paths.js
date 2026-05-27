const path = require('path');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
const PROCESSED_DIR = path.join(__dirname, '..', 'processed');

module.exports = {
  UPLOADS_DIR,
  PROCESSED_DIR,
};
