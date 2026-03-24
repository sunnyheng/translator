import { useState, useEffect, useCallback } from 'react';
import type { ConfigResponse } from '@document-translator/shared';
import { useLanguageSelection, useTranslation, useFileUpload } from './hooks';
import { 
  FileUpload, 
  LanguageSelector, 
  ModelSelector, 
  TranslationResult,
  ProgressIndicator,
  ErrorDisplay,
} from './components';
import { api, parseApiError, ParsedError, getRetryDelayRemaining } from './utils';

interface BatchFileInfo {
  file: File;
  fileId: string;
  extractedText: string;
}

interface BatchResult {
  fileId: string;
  fileName: string;
  sourceText: string;
  translatedText: string;
  modelUsed: string;
  processingTime: number;
  success: boolean;
  error?: string;
}

function App() {
  const [selectedModel, setSelectedModel] = useState('nova-lite');
  const [config, setConfig] = useState<ConfigResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [configError, setConfigError] = useState<string | null>(null);
  const [batchMode, setBatchMode] = useState(false);
  const [batchFiles, setBatchFiles] = useState<BatchFileInfo[]>([]);
  const [batchResults, setBatchResults] = useState<BatchResult[]>([]);
  const [isBatchTranslating, setIsBatchTranslating] = useState(false);
  const [batchUploadingFiles, setBatchUploadingFiles] = useState<File[]>([]);

  const fileUpload = useFileUpload();
  const translation = useTranslation();

  const languageSelection = useLanguageSelection(
    config?.supportedLanguages || [],
    'en',
    'zh'
  );

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const configData = await api.getConfig();
        setConfig(configData);
      } catch (err) {
        setConfigError('Failed to load configuration. Please refresh the page.');
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  const handleFileSelect = useCallback(async (file: File | null) => {
    if (!file) {
      fileUpload.clearFile();
      translation.reset();
      return;
    }
    translation.reset();
    await fileUpload.uploadFile(file);
  }, [fileUpload, translation]);

  const handleTranslate = useCallback(async () => {
    if (!fileUpload.state.uploadedFile) return;
    await translation.translate({
      fileId: fileUpload.state.uploadedFile.fileId,
      sourceLanguage: languageSelection.sourceLanguage,
      targetLanguage: languageSelection.targetLanguage,
      modelId: selectedModel,
      text: fileUpload.state.uploadedFile.extractedText,
    });
  }, [fileUpload.state.uploadedFile, languageSelection, selectedModel, translation]);

  const handleBatchFilesSelect = useCallback(async (files: File[]) => {
    setBatchUploadingFiles(files);
    const uploaded: BatchFileInfo[] = [...batchFiles];
    for (const file of files) {
      try {
        const response = await api.uploadFile(file);
        if (response.success) {
          uploaded.push({
            file,
            fileId: response.fileId,
            extractedText: response.extractedText,
          });
        }
      } catch {
        // skip failed uploads
      }
    }
    setBatchFiles(uploaded);
    setBatchUploadingFiles([]);
  }, [batchFiles]);

  const handleBatchTranslate = useCallback(async () => {
    if (batchFiles.length === 0) return;
    setIsBatchTranslating(true);
    setBatchResults([]);
    try {
      const response = await api.batchTranslate({
        files: batchFiles.map(f => ({
          fileId: f.fileId,
          fileName: f.file.name,
          text: f.extractedText,
        })),
        sourceLanguage: languageSelection.sourceLanguage,
        targetLanguage: languageSelection.targetLanguage,
        modelId: selectedModel,
      });
      setBatchResults(response.results);
    } catch {
      // error handled by UI
    } finally {
      setIsBatchTranslating(false);
    }
  }, [batchFiles, languageSelection, selectedModel]);

  const canTranslate = translation.canTranslate({
    text: fileUpload.state.uploadedFile?.extractedText,
    sourceLanguage: languageSelection.sourceLanguage,
    targetLanguage: languageSelection.targetLanguage,
    modelId: selectedModel,
    isUploading: fileUpload.state.isUploading,
  }) && languageSelection.isValid;

  const getSourceLanguageName = useCallback(() => {
    return config?.supportedLanguages.find(
      (l) => l.code === languageSelection.sourceLanguage
    )?.name || languageSelection.sourceLanguage;
  }, [config, languageSelection.sourceLanguage]);

  const getTargetLanguageName = useCallback(() => {
    return config?.supportedLanguages.find(
      (l) => l.code === languageSelection.targetLanguage
    )?.name || languageSelection.targetLanguage;
  }, [config, languageSelection.targetLanguage]);

  const getModelName = useCallback(() => {
    return config?.availableModels.find(
      (m) => m.id === selectedModel
    )?.name || selectedModel;
  }, [config, selectedModel]);

  const currentError: ParsedError | null = 
    translation.state.error || 
    (fileUpload.state.error ? parseApiError(new Error(fileUpload.state.error)) : null) ||
    (configError ? parseApiError(new Error(configError)) : null);

  const handleRetry = useCallback(() => {
    if (translation.state.error) {
      translation.retry();
    } else if (fileUpload.state.error && fileUpload.state.uploadedFile?.file) {
      fileUpload.uploadFile(fileUpload.state.uploadedFile.file);
    }
  }, [translation, fileUpload]);

  const handleDismissError = useCallback(() => {
    if (translation.state.error) {
      translation.dismissError();
    }
  }, [translation]);

  const retryDelayRemaining = translation.state.error 
    ? getRetryDelayRemaining(translation.state.retryState)
    : 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center">
        <div className="flex flex-col items-center animate-fade-in">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-blue-200 rounded-full"></div>
            <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin absolute top-0 left-0"></div>
          </div>
          <p className="mt-6 text-xl font-medium text-gray-700">Loading...</p>
          <p className="mt-2 text-sm text-gray-500">Preparing your translation workspace</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <ProgressIndicator
        isVisible={translation.state.isTranslating || isBatchTranslating}
        message={batchMode ? `Translating ${batchFiles.length} document(s)...` : 'Translating your document...'}
      />

      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-40">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-center sm:justify-start">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Document Translator</h1>
                <p className="text-xs sm:text-sm text-gray-500 hidden sm:block">Powered by AWS Bedrock AI</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-5xl">
        {currentError && (
          <div className="animate-fade-in-up mb-6">
            <ErrorDisplay
              error={currentError}
              onRetry={currentError.retryable ? handleRetry : undefined}
              onDismiss={handleDismissError}
              autoRetryEnabled={false}
              retryCountdown={retryDelayRemaining}
            />
          </div>
        )}

        <section className="mb-4 animate-fade-in-up" style={{ animationDelay: '0.05s' }}>
          <div className="flex items-center bg-gray-100 rounded-lg p-1 max-w-xs">
            <button
              onClick={() => { setBatchMode(false); setBatchFiles([]); setBatchResults([]); }}
              className={`flex-1 py-1.5 px-3 rounded-md text-sm font-medium transition-all ${
                !batchMode ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Single File
            </button>
            <button
              onClick={() => { setBatchMode(true); translation.reset(); fileUpload.clearFile(); }}
              className={`flex-1 py-1.5 px-3 rounded-md text-sm font-medium transition-all ${
                batchMode ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Batch
            </button>
          </div>
        </section>

        <section className="mb-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          {config && !batchMode && (
            <FileUpload
              onFileSelect={handleFileSelect}
              acceptedFormats={config.supportedFormats}
              maxFileSize={config.maxFileSize}
              selectedFile={fileUpload.state.uploadedFile?.file || null}
              isDisabled={translation.state.isTranslating}
            />
          )}
          {config && batchMode && (
            <FileUpload
              onFileSelect={() => {}}
              onFilesSelect={handleBatchFilesSelect}
              acceptedFormats={config.supportedFormats}
              maxFileSize={config.maxFileSize}
              selectedFile={null}
              selectedFiles={batchFiles.map(f => f.file)}
              multiple={true}
              isDisabled={isBatchTranslating}
            />
          )}
          {(fileUpload.state.isUploading || batchUploadingFiles.length > 0) && (
            <div className="mt-3 flex items-center justify-center sm:justify-start text-blue-600 bg-blue-50 rounded-lg p-3 animate-pulse-soft">
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-600 border-t-transparent mr-3"></div>
              <span className="text-sm font-medium">Processing document{batchMode ? 's' : ''}...</span>
            </div>
          )}
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6">
          <div className="animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            {config && (
              <LanguageSelector
                languages={config.supportedLanguages}
                sourceLanguage={languageSelection.sourceLanguage}
                targetLanguage={languageSelection.targetLanguage}
                availableTargetLanguages={languageSelection.availableTargetLanguages}
                onSourceChange={languageSelection.setSourceLanguage}
                onTargetChange={languageSelection.setTargetLanguage}
                validationErrors={
                  languageSelection.sourceLanguage || languageSelection.targetLanguage
                    ? languageSelection.validationResult.errors.filter((e) => !e.includes('is required'))
                    : []
                }
              />
            )}
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
            {config && (
              <ModelSelector
                models={config.availableModels}
                selectedModel={selectedModel}
                onModelChange={setSelectedModel}
                isDisabled={translation.state.isTranslating}
              />
            )}
          </div>
        </section>

        <section className="animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
          <div className="card p-4 sm:p-6">
            <button
              onClick={batchMode ? handleBatchTranslate : handleTranslate}
              disabled={batchMode ? (batchFiles.length === 0 || isBatchTranslating || !languageSelection.isValid) : !canTranslate}
              className={`w-full py-3 sm:py-4 rounded-xl font-semibold text-base sm:text-lg transition-all duration-300 ease-out flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${(batchMode ? (batchFiles.length > 0 && !isBatchTranslating && languageSelection.isValid) : canTranslate) ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 active:from-blue-800 active:to-indigo-800 shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
              aria-busy={translation.state.isTranslating || isBatchTranslating}
            >
              {(translation.state.isTranslating || isBatchTranslating) ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-3"></div>
                  <span>Translating{batchMode ? ` ${batchFiles.length} file(s)` : ''}...</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
                  </svg>
                  <span>{batchMode ? `Translate ${batchFiles.length} File(s)` : 'Translate Document'}</span>
                </>
              )}
            </button>
            
            {!canTranslate && !translation.state.isTranslating && (
              <div className="mt-4 space-y-2">
                {!fileUpload.state.uploadedFile && (
                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="w-4 h-4 mr-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    <span>Upload a document to get started</span>
                  </div>
                )}
                {fileUpload.state.uploadedFile && !fileUpload.state.uploadedFile.extractedText && (
                  <div className="flex items-center text-sm text-amber-600">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <span>Document processing failed</span>
                  </div>
                )}
                {!languageSelection.isValid && (
                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="w-4 h-4 mr-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
                    </svg>
                    <span>Select source and target languages</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {translation.state.result && !batchMode && (
          <section className="mt-6 animate-fade-in-up">
            <TranslationResult
              translatedText={translation.state.result.translatedText}
              sourceText={fileUpload.state.uploadedFile?.extractedText}
              sourceLanguage={getSourceLanguageName()}
              targetLanguage={getTargetLanguageName()}
              modelUsed={getModelName()}
              processingTime={translation.state.result.processingTime}
            />
          </section>
        )}

        {batchResults.length > 0 && batchMode && (
          <section className="mt-6 space-y-6">
            {batchResults.map((result, index) => (
              <div key={result.fileId} className="animate-fade-in-up" style={{ animationDelay: `${index * 0.1}s` }}>
                <div className="mb-2 flex items-center">
                  <span className={`w-2 h-2 rounded-full mr-2 ${result.success ? 'bg-green-500' : 'bg-red-500'}`}></span>
                  <span className="text-sm font-medium text-gray-700">{result.fileName}</span>
                  {!result.success && (
                    <span className="ml-2 text-xs text-red-500">{result.error}</span>
                  )}
                </div>
                {result.success && (
                  <TranslationResult
                    translatedText={result.translatedText}
                    sourceText={result.sourceText}
                    sourceLanguage={getSourceLanguageName()}
                    targetLanguage={getTargetLanguageName()}
                    modelUsed={result.modelUsed}
                    processingTime={result.processingTime}
                  />
                )}
              </div>
            ))}
          </section>
        )}
      </main>

      <footer className="mt-auto py-6 text-center text-sm text-gray-500">
        <p>Document Translator • Powered by AWS Bedrock</p>
      </footer>
    </div>
  );
}

export default App;
