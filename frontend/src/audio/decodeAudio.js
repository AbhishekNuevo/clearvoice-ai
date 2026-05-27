import { MAX_DURATION_SECONDS } from '../constants/limits';
import { ERROR_MESSAGES } from '../constants/errors';

export async function decodeAudioFile(file) {
  const arrayBuffer = await file.arrayBuffer();

  let audioContext;
  try {
    audioContext = new AudioContext();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer.slice(0));

    if (audioBuffer.duration > MAX_DURATION_SECONDS) {
      throw new Error(ERROR_MESSAGES.DURATION_EXCEEDED);
    }

    return audioBuffer;
  } catch (err) {
    if (err.message === ERROR_MESSAGES.DURATION_EXCEEDED) throw err;
    throw new Error(ERROR_MESSAGES.DECODE_FAILED);
  } finally {
    if (audioContext) {
      await audioContext.close().catch(() => {});
    }
  }
}
