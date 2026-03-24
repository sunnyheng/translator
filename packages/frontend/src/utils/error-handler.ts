import axios, { AxiosError } from 'axios';
import {
  ErrorCode,
  ErrorResponse,
  ERROR_METADATA,
  isRetryableError,
  getRetryDelay,
  getMaxRetries,
} from '@document-translator/shared';

/**
 * Parsed error information for UI display
 */
export interface ParsedError {
  code: ErrorCode;
  message: string;
  userMessage: string;
  suggestedAction?: string;
  alternativeOptions?: string[];
  retryable: boolean;
  retryDelayMs?: number;
}

/**
 * Parses an API error response into a user-friendly format
 * Requirements: 4.4, 5.1, 5.2, 5.3, 5.4, 5.5
 */
export function parseApiError(error: unknown): ParsedError {
  // Handle structured error responses from our API
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ErrorResponse>;
    
    // Check if we have a structured error response
    if (axiosError.response?.data?.error) {
      const errorData = axiosError.response.data.error;
      return {
        code: errorData.code,
        message: errorData.message,
        userMessage: errorData.userMessage,
        suggestedAction: errorData.recovery?.userAction,
        alternativeOptions: errorData.recovery?.alternativeOptions,
        retryable: errorData.recovery?.retryable ?? false,
        retryDelayMs: errorData.recovery?.retryDelayMs,
      };
    }

    // Handle HTTP status codes without structured response
    return parseHttpError(axiosError);
  }

  // Handle generic errors
  if (error instanceof Error) {
    return parseGenericError(error);
  }

  // Unknown error type
  return {
    code: 'UNKNOWN_ERROR',
    message: 'An unexpected error occurred',
    userMessage: 'Something went wrong. Please try again.',
    retryable: true,
  };
}

/**
 * Parses HTTP errors based on status code
 */
function parseHttpError(error: AxiosError): ParsedError {
  const status = error.response?.status;
  const message = error.message;

  // Network errors (no response)
  if (!error.response) {
    if (message.includes('timeout') || message.includes('ETIMEDOUT')) {
      return createParsedError('TIMEOUT_ERROR');
    }
    if (message.includes('Network Error') || message.includes('ENOTFOUND')) {
      return createParsedError('NETWORK_ERROR');
    }
    return createParsedError('NETWORK_ERROR');
  }

  // HTTP status code mapping
  switch (status) {
    case 400:
      return createParsedError('API_ERROR', error.response.data as string);
    case 401:
      return createParsedError('AUTHENTICATION_ERROR');
    case 403:
      return createParsedError('ACCESS_DENIED');
    case 404:
      return createParsedError('API_ERROR', 'The requested resource was not found');
    case 413:
      return createParsedError('FILE_TOO_LARGE');
    case 415:
      return createParsedError('INVALID_FILE_FORMAT');
    case 429:
      return createParsedError('RATE_LIMIT');
    case 500:
    case 502:
    case 503:
    case 504:
      return createParsedError('SERVICE_UNAVAILABLE');
    default:
      return createParsedError('UNKNOWN_ERROR', `Server returned status ${status}`);
  }
}

/**
 * Parses generic JavaScript errors
 */
function parseGenericError(error: Error): ParsedError {
  const message = error.message.toLowerCase();

  if (message.includes('network') || message.includes('fetch')) {
    return createParsedError('NETWORK_ERROR');
  }

  if (message.includes('timeout')) {
    return createParsedError('TIMEOUT_ERROR');
  }

  return createParsedError('UNKNOWN_ERROR', error.message);
}

/**
 * Creates a ParsedError from an error code
 */
function createParsedError(code: ErrorCode, details?: string): ParsedError {
  const metadata = ERROR_METADATA[code];
  return {
    code,
    message: details || metadata.defaultMessage,
    userMessage: metadata.userMessage,
    suggestedAction: metadata.recovery.userAction,
    alternativeOptions: metadata.recovery.alternativeOptions,
    retryable: metadata.recovery.retryable,
    retryDelayMs: metadata.recovery.retryDelayMs,
  };
}

/**
 * Retry state for managing automatic retries
 */
export interface RetryState {
  attemptNumber: number;
  maxAttempts: number;
  nextRetryAt: Date | null;
  isRetrying: boolean;
}

/**
 * Creates initial retry state
 */
export function createRetryState(): RetryState {
  return {
    attemptNumber: 0,
    maxAttempts: 0,
    nextRetryAt: null,
    isRetrying: false,
  };
}

/**
 * Updates retry state for a new error
 */
export function updateRetryState(
  currentState: RetryState,
  errorCode: ErrorCode
): RetryState {
  const maxRetries = getMaxRetries(errorCode);
  const attemptNumber = currentState.attemptNumber + 1;
  
  if (!isRetryableError(errorCode) || attemptNumber > maxRetries) {
    return {
      attemptNumber,
      maxAttempts: maxRetries,
      nextRetryAt: null,
      isRetrying: false,
    };
  }

  const delayMs = getRetryDelay(errorCode, attemptNumber);
  return {
    attemptNumber,
    maxAttempts: maxRetries,
    nextRetryAt: new Date(Date.now() + delayMs),
    isRetrying: true,
  };
}

/**
 * Checks if a retry should be attempted
 */
export function shouldRetry(state: RetryState): boolean {
  return state.isRetrying && state.attemptNumber <= state.maxAttempts;
}

/**
 * Gets the delay until next retry in milliseconds
 */
export function getRetryDelayRemaining(state: RetryState): number {
  if (!state.nextRetryAt) return 0;
  return Math.max(0, state.nextRetryAt.getTime() - Date.now());
}

/**
 * Formats an error for display in the UI
 */
export function formatErrorForDisplay(error: ParsedError): {
  title: string;
  message: string;
  action?: string;
  alternatives?: string[];
  showRetry: boolean;
} {
  return {
    title: getErrorTitle(error.code),
    message: error.userMessage,
    action: error.suggestedAction,
    alternatives: error.alternativeOptions,
    showRetry: error.retryable,
  };
}

/**
 * Gets a user-friendly title for an error code
 */
function getErrorTitle(code: ErrorCode): string {
  const titles: Record<ErrorCode, string> = {
    INVALID_MODEL: 'Invalid Model',
    INVALID_LANGUAGE: 'Invalid Language',
    SAME_LANGUAGE: 'Same Language Selected',
    EMPTY_TEXT: 'Empty Document',
    INVALID_FILE_FORMAT: 'Unsupported File Format',
    FILE_TOO_LARGE: 'File Too Large',
    FILE_PARSE_ERROR: 'Document Error',
    AWS_NOT_CONFIGURED: 'Service Not Configured',
    MODEL_NOT_AVAILABLE: 'Model Unavailable',
    API_ERROR: 'Request Error',
    RATE_LIMIT: 'Too Many Requests',
    AUTHENTICATION_ERROR: 'Authentication Error',
    ACCESS_DENIED: 'Access Denied',
    SERVICE_UNAVAILABLE: 'Service Unavailable',
    NETWORK_ERROR: 'Connection Error',
    TIMEOUT_ERROR: 'Request Timeout',
    UNKNOWN_ERROR: 'Error',
  };
  return titles[code] || 'Error';
}

export {
  ERROR_METADATA,
  isRetryableError,
  getRetryDelay,
  getMaxRetries,
} from '@document-translator/shared';

export type { ErrorCode, ErrorResponse } from '@document-translator/shared';
