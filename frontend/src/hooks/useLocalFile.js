import { useState, useCallback } from 'react';
import { validateAudioFile } from '../utils/fileValidation';

export function useLocalFile() {
  const [status, setStatus] = useState('empty');
  const [error, setError] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const reset = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setStatus('empty');
    setError(null);
    setSelectedFile(null);
    setPreviewUrl(null);
  }, [previewUrl]);

  const selectFile = useCallback(
    (file) => {
      const validation = validateAudioFile(file);
      if (!validation.valid) {
        setError(validation.error);
        setStatus('error');
        return;
      }

      if (previewUrl) URL.revokeObjectURL(previewUrl);

      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setError(null);
      setStatus('ready');
    },
    [previewUrl]
  );

  return {
    status,
    error,
    selectedFile,
    previewUrl,
    selectFile,
    reset,
    setStatus,
    setError,
  };
}
