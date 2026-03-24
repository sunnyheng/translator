import { useState, useCallback, useRef } from 'react';
import { 
  api,
  parseApiError, 
  createRetryState, 
  updateRetryState,
  shouldRetry,
} from '../utils';
import type { ParsedError, RetryState } from '../utils';

export interface TranslationResult {
  translatedText: string;
  modelUsed: string;
  processingTime: number;
}

export interface TranslationState {
  isTranslating: boolean;
  result: TranslationResult | null;
  error: ParsedError | null;
  retryState: RetryState;
}

export interface TranslateParams {
  fileId: string;
  sourceLanguage: string;
  targetLanguage: string;
  modelId: string;
  text: string;
}

export interface UseTranslationReturn {
  state: TranslationState;
  translate: (params: TranslateParams) => Promise<void>;
  retry: () => Promise<void>;
  reset: () => void;
  dismissError: () => void;
  canTranslate: (params: Partial<TranslateParams> & { isUploading?: boolean }) => boolean;
}

/**
 * Custom hook for managing translation state and operations
 * Requirements: 4.1, 4.2, 4.3, 4.4
 */
export function useTranslation(): UseTranslationReturn {
  const [state, setState] = useState<TranslationState>({
    isTranslating: false,
    result: null,
    error: null,
    retryState: createRetryState(),
  });

  // Store last params for retry functionality
  const lastParamsRef = useRef<TranslateParams | null>(null);

  /**
   * Execute translation request
   * Requirement 4.1: Send translation request to AWS Bedrock
   * Requirement 4.2: Show progress indicator and disable controls
   * Requirement 4.4: Handle API errors with retry mechanism
   */
  const translate = useCallback(async (params: TranslateParams) => {
    const { fileId, sourceLanguage, targetLanguage, modelId, text } = params;

    // Validate inputs
    if (!text || !sourceLanguage || !targetLanguage || !modelId) {
      const error = parseApiError(new Error('Missing required translation parameters'));
      setState((prev) => ({
        ...prev,
        error,
        retryState: createRetryState(),
      }));
      return;
    }

    // Store params for potential retry
    lastParamsRef.current = params;

    setState((prev) => ({
      ...prev,
      isTranslating: true,
      result: null,
      error: null,
      retryState: createRetryState(),
    }));

    const startTime = Date.now();

    try {
      const response = await api.translate({
        fileId,
        sourceLanguage,
        targetLanguage,
        modelId,
        text,
      });

      if (response.success) {
        setState({
          isTranslating: false,
          result: {
            translatedText: response.translatedText,
            modelUsed: response.modelUsed,
            processingTime: response.processingTime || (Date.now() - startTime),
          },
          error: null,
          retryState: createRetryState(),
        });
      } else {
        throw new Error(response.error || 'Translation failed');
      }
    } catch (err) {
      const parsedError = parseApiError(err);
      const newRetryState = updateRetryState(state.retryState, parsedError.code);

      setState({
        isTranslating: false,
        result: null,
        error: parsedError,
        retryState: newRetryState,
      });
    }
  }, [state.retryState]);

  /**
   * Retry the last translation request
   * Requirement 4.4: Error recovery and retry mechanism
   */
  const retry = useCallback(async () => {
    if (lastParamsRef.current && shouldRetry(state.retryState)) {
      await translate(lastParamsRef.current);
    }
  }, [state.retryState, translate]);

  /**
   * Reset translation state
   */
  const reset = useCallback(() => {
    lastParamsRef.current = null;
    setState({
      isTranslating: false,
      result: null,
      error: null,
      retryState: createRetryState(),
    });
  }, []);

  /**
   * Dismiss the current error
   */
  const dismissError = useCallback(() => {
    setState((prev) => ({
      ...prev,
      error: null,
    }));
  }, []);

  /**
   * Check if translation can be initiated
   * Requirement 4.2: Button state management
   */
  const canTranslate = useCallback((params: Partial<TranslateParams> & { isUploading?: boolean }): boolean => {
    const { text, sourceLanguage, targetLanguage, modelId, isUploading } = params;
    
    if (state.isTranslating) return false;
    if (isUploading) return false;
    if (!text) return false;
    if (!sourceLanguage) return false;
    if (!targetLanguage) return false;
    if (!modelId) return false;
    if (sourceLanguage === targetLanguage) return false;
    
    return true;
  }, [state.isTranslating]);

  return {
    state,
    translate,
    retry,
    reset,
    dismissError,
    canTranslate,
  };
}

export default useTranslation;
