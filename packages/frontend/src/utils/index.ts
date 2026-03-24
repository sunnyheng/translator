export {
  parseApiError,
  formatErrorForDisplay,
  createRetryState,
  updateRetryState,
  shouldRetry,
  getRetryDelayRemaining,
  ERROR_METADATA,
  isRetryableError,
  getRetryDelay,
  getMaxRetries,
} from './error-handler';

export type {
  ParsedError,
  RetryState,
  ErrorCode,
  ErrorResponse,
} from './error-handler';

export { api, apiClient, API_BASE_URL } from './api-client';

// Re-export validation utilities from shared package
export {
  validateTranslationInput,
  validateFileForUpload,
  isValidLanguageCode,
  isValidModelId,
  getFileExtension,
  formatFileSize,
} from '@document-translator/shared';

export type {
  TranslationInput,
  ValidationResult,
} from '@document-translator/shared';
