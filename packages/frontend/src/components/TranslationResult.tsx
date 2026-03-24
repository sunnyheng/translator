import { useState, useCallback } from 'react';

interface TranslationResultProps {
  translatedText: string;
  sourceText?: string;
  sourceLanguage: string;
  targetLanguage: string;
  modelUsed: string;
  processingTime?: number;
}

/**
 * Translation Result Component
 * Requirements: 4.3, 4.5, 7.3, 7.5
 */
export function TranslationResult({
  translatedText,
  sourceText,
  sourceLanguage,
  targetLanguage,
  modelUsed,
  processingTime,
}: TranslationResultProps) {
  const [copySuccess, setCopySuccess] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [viewMode, setViewMode] = useState<'translated' | 'bilingual'>(sourceText ? 'bilingual' : 'translated');

  const handleCopyToClipboard = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(translatedText);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  }, [translatedText]);

  const handleDownload = useCallback(() => {
    try {
      const blob = new Blob([translatedText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `translation_${targetLanguage}_${Date.now()}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 2000);
    } catch (err) {
      console.error('Failed to download:', err);
    }
  }, [translatedText, targetLanguage]);

  return (
    <div className="card p-4 sm:p-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
        <h2 className="text-lg sm:text-xl font-semibold text-gray-800">Translation Result</h2>
        {processingTime && (
          <span className="text-xs sm:text-sm text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
            Completed in {(processingTime / 1000).toFixed(1)}s
          </span>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <span className="inline-flex items-center px-2.5 py-1 bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-800 rounded-full text-xs sm:text-sm font-medium">
          <svg className="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
          </svg>
          {sourceLanguage} → {targetLanguage}
        </span>
        <span className="inline-flex items-center px-2.5 py-1 bg-gray-100 text-gray-700 rounded-full text-xs sm:text-sm font-medium">
          <svg className="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          {modelUsed}
        </span>
      </div>

      {sourceText && (
        <div className="flex mb-4 bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setViewMode('bilingual')}
            className={`flex-1 py-1.5 px-3 rounded-md text-sm font-medium transition-all ${
              viewMode === 'bilingual'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Bilingual
          </button>
          <button
            onClick={() => setViewMode('translated')}
            className={`flex-1 py-1.5 px-3 rounded-md text-sm font-medium transition-all ${
              viewMode === 'translated'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Translation Only
          </button>
        </div>
      )}

      {viewMode === 'bilingual' && sourceText ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div
            className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl p-4 sm:p-5 max-h-80 sm:max-h-96 overflow-y-auto border border-blue-200/50"
            role="region"
            aria-label="Original text content"
          >
            <div className="flex items-center mb-3">
              <span className="text-xs font-semibold text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full">{sourceLanguage}</span>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-gray-800 leading-relaxed text-sm sm:text-base">
              {sourceText}
            </pre>
          </div>
          <div
            className="bg-gradient-to-br from-green-50 to-green-100/50 rounded-xl p-4 sm:p-5 max-h-80 sm:max-h-96 overflow-y-auto border border-green-200/50"
            role="region"
            aria-label="Translated text content"
          >
            <div className="flex items-center mb-3">
              <span className="text-xs font-semibold text-green-600 bg-green-100 px-2 py-0.5 rounded-full">{targetLanguage}</span>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-gray-800 leading-relaxed text-sm sm:text-base">
              {translatedText}
            </pre>
          </div>
        </div>
      ) : (
        <div
          className="bg-gradient-to-br from-gray-50 to-gray-100/50 rounded-xl p-4 sm:p-5 mb-4 max-h-80 sm:max-h-96 overflow-y-auto border border-gray-200/50"
          role="region"
          aria-label="Translated text content"
        >
          <pre className="whitespace-pre-wrap font-sans text-gray-800 leading-relaxed text-sm sm:text-base">
            {translatedText}
          </pre>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={handleDownload}
          className={`flex-1 sm:flex-none inline-flex items-center justify-center px-4 py-2.5 rounded-lg font-medium text-sm transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 ${
            downloadSuccess 
              ? 'bg-green-600 text-white focus:ring-green-500' 
              : 'bg-gradient-to-r from-green-600 to-emerald-600 text-white hover:from-green-700 hover:to-emerald-700 shadow-sm hover:shadow focus:ring-green-500'
          }`}
          aria-label="Download translated text as file"
        >
          {downloadSuccess ? (
            <>
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Downloaded!
            </>
          ) : (
            <>
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download
            </>
          )}
        </button>

        <button
          onClick={handleCopyToClipboard}
          className={`flex-1 sm:flex-none inline-flex items-center justify-center px-4 py-2.5 rounded-lg font-medium text-sm transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 ${
            copySuccess 
              ? 'bg-blue-600 text-white focus:ring-blue-500' 
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200 focus:ring-gray-400'
          }`}
          aria-label="Copy translated text to clipboard"
        >
          {copySuccess ? (
            <>
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Copy to Clipboard
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default TranslationResult;
