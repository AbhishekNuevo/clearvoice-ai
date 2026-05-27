import { ERROR_MESSAGES } from '../constants/errors';

export function checkBrowserSupport() {
  const issues = [];

  if (typeof AudioContext === 'undefined' && typeof webkitAudioContext === 'undefined') {
    issues.push('AudioContext');
  }

  if (typeof WebAssembly === 'undefined') {
    issues.push('WebAssembly');
  }

  if (typeof Worker === 'undefined') {
    issues.push('Web Workers');
  }

  if (issues.length > 0) {
    return {
      supported: false,
      message: ERROR_MESSAGES.UNSUPPORTED_BROWSER,
      missing: issues,
    };
  }

  const simdSupported =
    typeof WebAssembly !== 'undefined' &&
    WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 0, 3, 2, 1, 0, 10, 10, 1, 7, 0, 65, 0, 253, 15, 26, 11]));

  return {
    supported: true,
    simdSupported,
    message: null,
    missing: [],
  };
}
