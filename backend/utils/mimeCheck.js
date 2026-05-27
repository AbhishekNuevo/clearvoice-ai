const ALLOWED_EXTENSIONS = ['mp3', 'wav', 'm4a', 'ogg', 'webm'];

const ALLOWED_MIME_TYPES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/ogg',
  'audio/webm',
  'video/webm',
];

function getExtension(filename) {
  const parts = (filename || '').toLowerCase().split('.');
  return parts.length > 1 ? parts.pop() : '';
}

const GENERIC_MIME_TYPES = ['application/octet-stream', 'binary/octet-stream'];

function isAllowedAudioFile(filename, mimetype) {
  const ext = getExtension(filename);
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return false;
  }
  if (!mimetype || GENERIC_MIME_TYPES.includes(mimetype)) {
    return true;
  }
  if (!ALLOWED_MIME_TYPES.includes(mimetype)) {
    return false;
  }
  return true;
}

module.exports = {
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  getExtension,
  isAllowedAudioFile,
};
