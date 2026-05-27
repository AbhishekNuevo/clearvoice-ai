import { useRef, useCallback, useEffect } from 'react';
import UploadZone from '../components/UploadZone';
import ErrorBanner from '../components/ErrorBanner';
import Loader from '../components/Loader';
import ResultSection from '../components/ResultSection';
import ToastContainer from '../components/ToastContainer';
import { useLocalFile } from '../hooks/useLocalFile';
import { useDenoise } from '../hooks/useDenoise';
import { useToast } from '../hooks/useToast';
import { checkBrowserSupport } from '../utils/browserSupport';
import { checkHealth } from '../services/api';

export default function HomePage() {
  const uploadRef = useRef(null);
  const toast = useToast();
  const fileState = useLocalFile();
  const denoise = useDenoise({
    onToast: {
      info: toast.showInfo,
      success: toast.showSuccess,
      error: toast.showError,
    },
  });
  const browser = checkBrowserSupport();

  useEffect(() => {
    checkHealth().catch(() => {});
  }, []);

  const scrollToUpload = useCallback(() => {
    uploadRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);

  const handleEnhance = async () => {
    if (!fileState.selectedFile) return;
    toast.clearAll();
    fileState.setStatus('processing');
    try {
      await denoise.enhance(fileState.selectedFile, fileState.previewUrl);
      fileState.setStatus('success');
    } catch {
      fileState.setStatus('ready');
    }
  };

  const handleRetry = () => {
    toast.clearAll();
    denoise.reset();
    fileState.reset();
  };

  const displayError = fileState.error || denoise.error;
  const isProcessing = denoise.status === 'processing';
  const isReady = fileState.status === 'ready' && denoise.status !== 'success';
  const showResults = denoise.status === 'success' && denoise.enhancedAudioUrl;

  const disableUpload = isProcessing || showResults;

  if (!browser.supported) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <ErrorBanner message={browser.message} />
        <ToastContainer toasts={toast.toasts} onDismiss={toast.dismiss} />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto max-w-3xl px-4 py-4 flex items-center justify-between">
          <span className="text-lg font-bold text-indigo-600">ClearVoice AI</span>
          <span className="text-xs text-slate-500">On-device · DeepFilterNet3</span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 pb-24">
        <section className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Remove Background Noise From Voice Recordings Instantly
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 sm:text-lg">
            AI-powered voice enhancement for podcasts, meetings, interviews, and voice notes.
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Processed locally in your browser — audio never leaves your device.
          </p>
          {!showResults && (
            <button
              type="button"
              onClick={scrollToUpload}
              className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-indigo-600 px-8 py-3 text-base font-semibold text-white shadow-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Upload Audio
            </button>
          )}
        </section>

        <section
          ref={uploadRef}
          className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8"
        >
          {!showResults && (
            <>
              <UploadZone
                onFileSelect={fileState.selectFile}
                disabled={disableUpload}
                selectedFileName={fileState.selectedFile?.name}
                status={fileState.status}
              />

              {displayError && (
                <div className="mt-4">
                  <ErrorBanner message={displayError} onRetry={handleRetry} />
                </div>
              )}

              {isReady && !isProcessing && (
                <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
                  <button
                    type="button"
                    onClick={handleEnhance}
                    className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-indigo-600 px-8 py-3 text-base font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:w-auto"
                  >
                    Enhance Voice
                  </button>
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-slate-300 px-6 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 sm:w-auto"
                  >
                    Choose another file
                  </button>
                </div>
              )}

              {isProcessing && (
                <div className="mt-6 space-y-3">
                  <Loader label={denoise.progressText || 'Processing...'} />
                  {denoise.progressPercent > 0 && (
                    <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                        style={{ width: `${denoise.progressPercent}%` }}
                        role="progressbar"
                        aria-valuenow={denoise.progressPercent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      />
                    </div>
                  )}
                  <p className="text-center text-xs text-slate-500">
                    Toast notifications show each step and estimated time. Press F12 → Console for
                    detailed logs.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      denoise.cancel();
                      fileState.setStatus('ready');
                    }}
                    className="mx-auto block text-sm font-medium text-red-600 hover:text-red-800"
                  >
                    Cancel processing
                  </button>
                </div>
              )}
            </>
          )}

          {showResults && (
            <>
              <ResultSection
                originalAudioUrl={fileState.previewUrl}
                enhancedAudioUrl={denoise.enhancedAudioUrl}
                originalFileName={fileState.selectedFile?.name}
              />
              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
                >
                  Enhance another file
                </button>
              </div>
            </>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        ClearVoice AI · DeepFilterNet3 ONNX · onnxruntime-web
      </footer>

      <ToastContainer toasts={toast.toasts} onDismiss={toast.dismiss} />
    </div>
  );
}
