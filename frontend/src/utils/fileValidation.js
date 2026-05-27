import { MAX_FILE_SIZE, SUPPORTED_FORMATS } from '../constants/limits';
import { ERROR_MESSAGES } from '../constants/errors';

function getExtension(filename) {
  const parts = (filename || '').toLowerCase().split('.');
  return parts.length > 1 ? parts.pop() : '';
}

export function validateAudioFile(file) {
  if (!file) {
    return { valid: false, error: ERROR_MESSAGES.UPLOAD_FAILED };
  }

  if (file.size === 0) {
    return { valid: false, error: ERROR_MESSAGES.EMPTY_FILE };
  }

  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: ERROR_MESSAGES.FILE_TOO_LARGE };
  }

  const ext = getExtension(file.name);
  if (!SUPPORTED_FORMATS.includes(ext)) {
    return { valid: false, error: ERROR_MESSAGES.UNSUPPORTED_FORMAT };
  }

  return { valid: true, error: null };
}
