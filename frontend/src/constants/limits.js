export const MAX_FILE_SIZE = 50 * 1024 * 1024;
export const MAX_DURATION_SECONDS = 15 * 60;
export const SUPPORTED_FORMATS = ['mp3', 'wav', 'm4a', 'ogg', 'webm'];
export const ACCEPT_ATTRIBUTE = SUPPORTED_FORMATS.map((f) => `.${f}`).join(',');
