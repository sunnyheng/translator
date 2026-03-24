import type { Language } from '@document-translator/shared';

interface LanguageSelectorProps {
  languages: Language[];
  sourceLanguage: string;
  targetLanguage: string;
  availableTargetLanguages: Language[];
  onSourceChange: (code: string) => void;
  onTargetChange: (code: string) => void;
  validationErrors?: string[];
}

/**
 * Language Selector Component
 * Requirements: 2.1, 2.2, 2.3, 7.1, 7.2, 7.3
 */
export function LanguageSelector({
  languages,
  sourceLanguage,
  targetLanguage,
  availableTargetLanguages,
  onSourceChange,
  onTargetChange,
  validationErrors = [],
}: LanguageSelectorProps) {
  const handleSourceChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    onSourceChange(event.target.value);
  };

  const handleTargetChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    onTargetChange(event.target.value);
  };

  return (
    <div className="card p-4 sm:p-6 h-full transition-all duration-300">
      <h2 className="text-lg sm:text-xl font-semibold mb-4 text-gray-800">Language Selection</h2>
      
      {validationErrors.length > 0 && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg mb-4 text-sm animate-fade-in">
          {validationErrors.map((error, idx) => (
            <p key={idx} className="flex items-center">
              <svg className="w-4 h-4 mr-1.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </p>
          ))}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label htmlFor="source-language" className="block text-sm font-medium text-gray-700 mb-1.5">
            Source Language
          </label>
          <select
            id="source-language"
            value={sourceLanguage}
            onChange={handleSourceChange}
            className="select-field"
            aria-label="Select source language"
          >
            <option value="">Select source language</option>
            {languages.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.name} ({lang.nativeName})
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-center py-1">
          <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </div>
        </div>

        <div>
          <label htmlFor="target-language" className="block text-sm font-medium text-gray-700 mb-1.5">
            Target Language
          </label>
          <select
            id="target-language"
            value={targetLanguage}
            onChange={handleTargetChange}
            className="select-field"
            aria-label="Select target language"
            disabled={!sourceLanguage}
          >
            <option value="">Select target language</option>
            {availableTargetLanguages.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.name} ({lang.nativeName})
              </option>
            ))}
          </select>
          {!sourceLanguage && (
            <p className="text-xs text-gray-500 mt-1.5 flex items-center">
              <svg className="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Select a source language first
            </p>
          )}
        </div>
      </div>

      {sourceLanguage && targetLanguage && (
        <div className="mt-4 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-100 animate-fade-in">
          <p className="text-sm text-blue-700 flex items-center flex-wrap gap-1">
            <span className="font-medium">{languages.find(l => l.code === sourceLanguage)?.name}</span>
            <svg className="w-4 h-4 mx-1 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
            <span className="font-medium">{languages.find(l => l.code === targetLanguage)?.name}</span>
          </p>
        </div>
      )}
    </div>
  );
}

export default LanguageSelector;
