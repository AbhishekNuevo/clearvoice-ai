import AudioPlayer from './AudioPlayer';

function getEnhancedDownloadName(originalFileName) {
  if (!originalFileName) return 'audio-enhanced.wav';
  const dot = originalFileName.lastIndexOf('.');
  const base = dot > 0 ? originalFileName.slice(0, dot) : originalFileName;
  return `${base}-enhanced.wav`;
}

export default function ResultSection({
  originalAudioUrl,
  enhancedAudioUrl,
  originalFileName,
}) {
  const downloadName = getEnhancedDownloadName(originalFileName);

  return (
    <section className="mt-2 space-y-6" aria-label="Enhancement results">
      <h2 className="text-center text-xl font-bold text-slate-900">Your enhanced audio is ready</h2>

      <AudioPlayer label="Original" audioUrl={originalAudioUrl} />
      <AudioPlayer
        label="Enhanced"
        audioUrl={enhancedAudioUrl}
        downloadName={downloadName}
      />

      <div className="sticky bottom-4 z-10 flex justify-center pt-2 md:static">
        <a
          href={enhancedAudioUrl}
          download={downloadName}
          className="inline-flex min-h-12 items-center justify-center rounded-full bg-indigo-600 px-8 py-3 text-base font-semibold text-white shadow-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          Download Enhanced Audio
        </a>
      </div>
    </section>
  );
}
