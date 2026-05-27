export const ERROR_MESSAGES = {
  UNSUPPORTED_FORMAT: 'Unsupported audio format',
  FILE_TOO_LARGE: 'Maximum file size is 50MB',
  EMPTY_FILE: 'File is empty',
  DURATION_EXCEEDED: 'Maximum audio duration is 15 minutes',
  DECODE_FAILED: 'Could not read audio file',
  MODEL_LOAD_FAILED: 'Failed to load AI model. Refresh and try again.',
  UNSUPPORTED_BROWSER: 'Your browser does not support local AI processing.',
  PROCESSING_FAILED: 'Failed to enhance audio',
  MEMORY_OVERFLOW: 'File too large to process in browser. Try a shorter clip.',
  WORKER_CRASH: 'Processing crashed. Please retry.',
  TIMEOUT: 'Processing timed out. Try a shorter file.',
  NETWORK_ERROR: 'Network error. Please check your connection and try again.',
  GENERIC: 'Something went wrong. Please try again.',
};

export function mapWorkerError(code, message) {
  switch (code) {
    case 'MODEL_LOAD_FAILED':
      return message || ERROR_MESSAGES.MODEL_LOAD_FAILED;
    case 'UNSUPPORTED_BROWSER':
      return ERROR_MESSAGES.UNSUPPORTED_BROWSER;
    case 'PROCESSING_FAILED':
      return ERROR_MESSAGES.PROCESSING_FAILED;
    case 'MEMORY_OVERFLOW':
      return ERROR_MESSAGES.MEMORY_OVERFLOW;
    case 'WORKER_CRASH':
      return ERROR_MESSAGES.WORKER_CRASH;
    case 'TIMEOUT':
      return ERROR_MESSAGES.TIMEOUT;
    default:
      return message || ERROR_MESSAGES.GENERIC;
  }
}
