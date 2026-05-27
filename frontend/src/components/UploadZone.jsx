import { useRef, useState, useCallback } from 'react';
import { ACCEPT_ATTRIBUTE, SUPPORTED_FORMATS } from '../constants/limits';

export default function UploadZone({
  onFileSelect,
  disabled = false,
  selectedFileName = '',
  status = 'empty',
}) {
  const inputRef = useRef(null);
  const [isDragActive, setIsDragActive] = useState(false);

  const handleFiles = useCallback(
    (files) => {
      const file = files?.[0];
      if (file && onFileSelect) onFileSelect(file);
    },
    [onFileSelect]
  );

  const onDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragActive(true);
  };

  const onDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  };

  const onDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const onDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (disabled) return;
    handleFiles(e.dataTransfer.files);
  };

  const borderClass = isDragActive
    ? 'border-indigo-500 bg-indigo-50'
    : 'border-slate-300 bg-white hover:border-indigo-400';

  const hint =
    status === 'processing'
      ? 'Processing locally...'
      : status === 'ready'
        ? 'File ready — click Enhance Voice'
        : 'Drag & drop your audio here';

  return (
    <div
      className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${borderClass} ${
        disabled ? 'pointer-events-none opacity-60' : 'cursor-pointer'
      }`}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onClick={() => !disabled && inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!disabled) inputRef.current?.click();
        }
      }}
      aria-label="Upload audio file"
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        className="hidden"
        disabled={disabled}
        onChange={(e) => handleFiles(e.target.files)}
      />

      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
        <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
          />
        </svg>
      </div>

      <p className="text-lg font-semibold text-slate-800">{hint}</p>
      <p className="mt-1 text-sm text-slate-500">or click to browse</p>
      <p className="mt-3 text-xs text-slate-400">
        {SUPPORTED_FORMATS.join(', ')} · max 50MB · max 15 min · enhanced output: WAV
      </p>

      {selectedFileName && status !== 'empty' && (
        <p className="mt-4 truncate text-sm font-medium text-indigo-700">{selectedFileName}</p>
      )}
    </div>
  );
}
