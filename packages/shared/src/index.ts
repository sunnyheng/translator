// Language types
export interface Language {
  code: string;
  name: string;
  nativeName: string;
  rtl: boolean;
}

// Model types
export interface Model {
  id: string;
  name: string;
  description: string;
  capabilities: string[];
  estimatedTime: string;
}

// File types
export interface UploadedFile {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: Date;
  extractedText: string;
  status: 'uploaded' | 'processing' | 'ready' | 'error';
}

// Translation types
export interface TranslationRequest {
  id: string;
  fileId: string;
  sourceLanguage: string;
  targetLanguage: string;
  modelId: string;
  text: string;
  createdAt: Date;
  status: 'pending' | 'processing' | 'completed' | 'failed';
}

export interface TranslationResult {
  id: string;
  requestId: string;
  translatedText: string;
  modelUsed: string;
  processingTime: number;
  completedAt: Date;
  confidence?: number;
}

// API Response types
export interface UploadResponse {
  success: boolean;
  fileId: string;
  fileName: string;
  fileSize: number;
  extractedText: string;
  error?: string;
}

export interface TranslateResponse {
  success: boolean;
  translatedText: string;
  sourceText?: string;
  modelUsed: string;
  processingTime: number;
  error?: string;
}

export interface BatchTranslateRequest {
  files: Array<{
    fileId: string;
    fileName: string;
    text: string;
  }>;
  sourceLanguage: string;
  targetLanguage: string;
  modelId: string;
}

export interface BatchTranslateResponse {
  success: boolean;
  results: Array<{
    fileId: string;
    fileName: string;
    sourceText: string;
    translatedText: string;
    modelUsed: string;
    processingTime: number;
    success: boolean;
    error?: string;
  }>;
  totalProcessingTime: number;
  error?: string;
}

export interface ConfigResponse {
  supportedLanguages: Language[];
  availableModels: Model[];
  maxFileSize: number;
  supportedFormats: string[];
}

export interface HealthResponse {
  status: 'healthy' | 'unhealthy';
  awsConnected: boolean;
  timestamp: string;
  error?: string;
}

// AWS Configuration types
export interface AWSConnectionTestResponse {
  success: boolean;
  message: string;
  region: string;
  latencyMs?: number;
  error?: string;
}

export interface AWSStatusResponse {
  region: string;
  isConfigured: boolean;
  isConnected: boolean;
  lastConnectionTest: AWSConnectionTestResponse | null;
}

// Error types
export interface ApiError {
  code: string;
  message: string;
  details?: string;
  retryable: boolean;
  suggestedAction?: string;
}

/**
 * Error codes for the document translation system
 * Requirements: 4.4, 5.1, 5.2, 5.3, 5.4, 5.5
 */
export type ErrorCode =
  // Input validation errors
  | 'INVALID_MODEL'
  | 'INVALID_LANGUAGE'
  | 'SAME_LANGUAGE'
  | 'EMPTY_TEXT'
  | 'INVALID_FILE_FORMAT'
  | 'FILE_TOO_LARGE'
  | 'FILE_PARSE_ERROR'
  // AWS/API errors
  | 'AWS_NOT_CONFIGURED'
  | 'MODEL_NOT_AVAILABLE'
  | 'API_ERROR'
  | 'RATE_LIMIT'
  | 'AUTHENTICATION_ERROR'
  | 'ACCESS_DENIED'
  | 'SERVICE_UNAVAILABLE'
  | 'NETWORK_ERROR'
  | 'TIMEOUT_ERROR'
  // Generic errors
  | 'UNKNOWN_ERROR';

/**
 * Error recovery strategy
 */
export interface ErrorRecovery {
  retryable: boolean;
  maxRetries: number;
  backoffStrategy: 'linear' | 'exponential';
  retryDelayMs: number;
  userAction?: string;
  alternativeOptions?: string[];
}

/**
 * Structured error response from the API
 */
export interface ErrorResponse {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    userMessage: string;
    details?: string;
    recovery: ErrorRecovery;
    timestamp: string;
  };
}

/**
 * Error metadata for each error code
 */
export const ERROR_METADATA: Record<ErrorCode, {
  defaultMessage: string;
  userMessage: string;
  recovery: ErrorRecovery;
}> = {
  // Input validation errors
  INVALID_MODEL: {
    defaultMessage: 'Invalid model ID provided',
    userMessage: 'The selected AI model is not valid. Please select a different model.',
    recovery: {
      retryable: false,
      maxRetries: 0,
      backoffStrategy: 'linear',
      retryDelayMs: 0,
      userAction: 'Select a valid model from the dropdown',
    },
  },
  INVALID_LANGUAGE: {
    defaultMessage: 'Invalid language code provided',
    userMessage: 'The selected language is not supported. Please choose a different language.',
    recovery: {
      retryable: false,
      maxRetries: 0,
      backoffStrategy: 'linear',
      retryDelayMs: 0,
      userAction: 'Select a supported language from the dropdown',
    },
  },
  SAME_LANGUAGE: {
    defaultMessage: 'Source and target languages are the same',
    userMessage: 'Source and target languages must be different. Please select a different target language.',
    recovery: {
      retryable: false,
      maxRetries: 0,
      backoffStrategy: 'linear',
      retryDelayMs: 0,
      userAction: 'Select a different target language',
    },
  },
  EMPTY_TEXT: {
    defaultMessage: 'No text provided for translation',
    userMessage: 'The document appears to be empty or could not be read. Please upload a different document.',
    recovery: {
      retryable: false,
      maxRetries: 0,
      backoffStrategy: 'linear',
      retryDelayMs: 0,
      userAction: 'Upload a document with readable text content',
    },
  },
  INVALID_FILE_FORMAT: {
    defaultMessage: 'Unsupported file format',
    userMessage: 'This file format is not supported. Please upload a PDF, DOCX, TXT, or RTF file.',
    recovery: {
      retryable: false,
      maxRetries: 0,
      backoffStrategy: 'linear',
      retryDelayMs: 0,
      userAction: 'Convert your document to a supported format (PDF, DOCX, TXT, RTF)',
      alternativeOptions: ['Convert to PDF', 'Convert to DOCX', 'Copy text to TXT file'],
    },
  },
  FILE_TOO_LARGE: {
    defaultMessage: 'File exceeds maximum size limit',
    userMessage: 'The file is too large. Maximum file size is 10MB.',
    recovery: {
      retryable: false,
      maxRetries: 0,
      backoffStrategy: 'linear',
      retryDelayMs: 0,
      userAction: 'Reduce file size or split into smaller documents',
      alternativeOptions: ['Compress the file', 'Split into multiple files'],
    },
  },
  FILE_PARSE_ERROR: {
    defaultMessage: 'Failed to parse document',
    userMessage: 'The document could not be read. It may be corrupted or password-protected.',
    recovery: {
      retryable: false,
      maxRetries: 0,
      backoffStrategy: 'linear',
      retryDelayMs: 0,
      userAction: 'Try a different document or convert to a different format',
      alternativeOptions: ['Remove password protection', 'Re-export the document', 'Try a different format'],
    },
  },
  // AWS/API errors
  AWS_NOT_CONFIGURED: {
    defaultMessage: 'AWS credentials not configured',
    userMessage: 'The translation service is not properly configured. Please contact the administrator.',
    recovery: {
      retryable: false,
      maxRetries: 0,
      backoffStrategy: 'linear',
      retryDelayMs: 0,
      userAction: 'Contact system administrator to configure AWS credentials',
    },
  },
  MODEL_NOT_AVAILABLE: {
    defaultMessage: 'Model not available in the configured region',
    userMessage: 'The selected AI model is not available in the current region. Please try a different model.',
    recovery: {
      retryable: false,
      maxRetries: 0,
      backoffStrategy: 'linear',
      retryDelayMs: 0,
      userAction: 'Select a different AI model',
      alternativeOptions: ['Try Amazon Nova Lite', 'Try Claude 3 Haiku'],
    },
  },
  API_ERROR: {
    defaultMessage: 'API request failed',
    userMessage: 'The translation request failed. Please try again.',
    recovery: {
      retryable: true,
      maxRetries: 2,
      backoffStrategy: 'exponential',
      retryDelayMs: 1000,
      userAction: 'Click the translate button to try again',
    },
  },
  RATE_LIMIT: {
    defaultMessage: 'Rate limit exceeded',
    userMessage: 'Too many requests. Please wait a moment before trying again.',
    recovery: {
      retryable: true,
      maxRetries: 3,
      backoffStrategy: 'exponential',
      retryDelayMs: 5000,
      userAction: 'Wait 30 seconds and try again',
    },
  },
  AUTHENTICATION_ERROR: {
    defaultMessage: 'AWS authentication failed',
    userMessage: 'Authentication failed. Please contact the administrator to check AWS credentials.',
    recovery: {
      retryable: false,
      maxRetries: 0,
      backoffStrategy: 'linear',
      retryDelayMs: 0,
      userAction: 'Contact system administrator',
    },
  },
  ACCESS_DENIED: {
    defaultMessage: 'Access denied to AWS Bedrock',
    userMessage: 'Access to the translation service was denied. Please contact the administrator.',
    recovery: {
      retryable: false,
      maxRetries: 0,
      backoffStrategy: 'linear',
      retryDelayMs: 0,
      userAction: 'Contact system administrator to check IAM permissions',
    },
  },
  SERVICE_UNAVAILABLE: {
    defaultMessage: 'AWS Bedrock service unavailable',
    userMessage: 'The translation service is temporarily unavailable. Please try again in a few minutes.',
    recovery: {
      retryable: true,
      maxRetries: 3,
      backoffStrategy: 'exponential',
      retryDelayMs: 10000,
      userAction: 'Wait a few minutes and try again',
    },
  },
  NETWORK_ERROR: {
    defaultMessage: 'Network connection error',
    userMessage: 'Unable to connect to the server. Please check your internet connection.',
    recovery: {
      retryable: true,
      maxRetries: 3,
      backoffStrategy: 'linear',
      retryDelayMs: 2000,
      userAction: 'Check your internet connection and try again',
    },
  },
  TIMEOUT_ERROR: {
    defaultMessage: 'Request timed out',
    userMessage: 'The request took too long. Please try again with a smaller document.',
    recovery: {
      retryable: true,
      maxRetries: 2,
      backoffStrategy: 'linear',
      retryDelayMs: 1000,
      userAction: 'Try again or use a smaller document',
      alternativeOptions: ['Split document into smaller parts', 'Try a faster model'],
    },
  },
  UNKNOWN_ERROR: {
    defaultMessage: 'An unexpected error occurred',
    userMessage: 'Something went wrong. Please try again.',
    recovery: {
      retryable: true,
      maxRetries: 1,
      backoffStrategy: 'linear',
      retryDelayMs: 1000,
      userAction: 'Try again or refresh the page',
    },
  },
};

/**
 * Creates a structured error response
 */
export function createErrorResponse(
  code: ErrorCode,
  details?: string,
  customMessage?: string
): ErrorResponse {
  const metadata = ERROR_METADATA[code];
  return {
    success: false,
    error: {
      code,
      message: customMessage || metadata.defaultMessage,
      userMessage: metadata.userMessage,
      details,
      recovery: metadata.recovery,
      timestamp: new Date().toISOString(),
    },
  };
}

/**
 * Checks if an error is retryable
 */
export function isRetryableError(code: ErrorCode): boolean {
  return ERROR_METADATA[code]?.recovery.retryable ?? false;
}

/**
 * Gets the retry delay for an error code and attempt number
 */
export function getRetryDelay(code: ErrorCode, attemptNumber: number): number {
  const recovery = ERROR_METADATA[code]?.recovery;
  if (!recovery) return 0;

  const baseDelay = recovery.retryDelayMs;
  if (recovery.backoffStrategy === 'exponential') {
    return baseDelay * Math.pow(2, attemptNumber - 1);
  }
  return baseDelay;
}

/**
 * Gets the maximum number of retries for an error code
 */
export function getMaxRetries(code: ErrorCode): number {
  return ERROR_METADATA[code]?.recovery.maxRetries ?? 0;
}

// Language validation types
export interface LanguageValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface LanguageSelectionState {
  sourceLanguage: string | null;
  targetLanguage: string | null;
  availableTargetLanguages: Language[];
}

export interface AvailableTargetLanguagesResponse {
  availableTargetLanguages: Language[];
}

// Constants
export const SUPPORTED_FORMATS = ['.pdf', '.docx', '.txt', '.rtf'];
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export const SUPPORTED_LANGUAGES: Language[] = [
  { code: 'en', name: 'English', nativeName: 'English', rtl: false },
  { code: 'zh', name: 'Chinese', nativeName: '中文', rtl: false },
  { code: 'es', name: 'Spanish', nativeName: 'Español', rtl: false },
  { code: 'fr', name: 'French', nativeName: 'Français', rtl: false },
  { code: 'de', name: 'German', nativeName: 'Deutsch', rtl: false },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', rtl: false },
  { code: 'ko', name: 'Korean', nativeName: '한국어', rtl: false },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', rtl: true },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', rtl: false },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', rtl: false },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', rtl: false },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', rtl: false },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', rtl: false },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', rtl: false },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', rtl: false },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', rtl: false },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', rtl: false },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', rtl: false },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska', rtl: false },
  { code: 'da', name: 'Danish', nativeName: 'Dansk', rtl: false },
];

export const AVAILABLE_MODELS: Model[] = [
  {
    id: 'nova-lite',
    name: 'Amazon Nova 2 Lite',
    description: 'Fast and cost-effective translation model',
    capabilities: ['Fast processing', 'Cost-effective', 'Good for simple documents'],
    estimatedTime: '5-10 seconds',
  },
  {
    id: 'claude-3-haiku',
    name: 'Claude 4.5 Haiku',
    description: 'Balanced performance and quality',
    capabilities: ['High quality', 'Context-aware', 'Good for complex documents'],
    estimatedTime: '10-20 seconds',
  },
  {
    id: 'claude-3-sonnet',
    name: 'Claude Sonnet 4',
    description: 'Premium quality translation',
    capabilities: ['Premium quality', 'Nuanced translation', 'Best for professional documents'],
    estimatedTime: '15-30 seconds',
  },
];

// Validation utilities
// Requirements: 4.1, 4.2, 4.3

/**
 * Translation request input for validation
 */
export interface TranslationInput {
  fileId?: string;
  sourceLanguage: string;
  targetLanguage: string;
  modelId: string;
  text: string;
}

/**
 * Validation result interface
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  errorCode?: ErrorCode;
}

/**
 * Validates translation input parameters
 * Requirements: 4.1 - Validate translation request before sending to AWS Bedrock
 */
export function validateTranslationInput(input: TranslationInput): ValidationResult {
  const errors: string[] = [];

  // Validate text
  if (!input.text || input.text.trim().length === 0) {
    return {
      isValid: false,
      errors: ['Text content is required for translation'],
      errorCode: 'EMPTY_TEXT',
    };
  }

  // Validate source language
  if (!input.sourceLanguage) {
    errors.push('Source language is required');
  } else if (!isValidLanguageCode(input.sourceLanguage)) {
    errors.push(`Invalid source language: ${input.sourceLanguage}`);
  }

  // Validate target language
  if (!input.targetLanguage) {
    errors.push('Target language is required');
  } else if (!isValidLanguageCode(input.targetLanguage)) {
    errors.push(`Invalid target language: ${input.targetLanguage}`);
  }

  // Validate languages are different
  if (input.sourceLanguage && input.targetLanguage && 
      input.sourceLanguage === input.targetLanguage) {
    return {
      isValid: false,
      errors: ['Source and target languages must be different'],
      errorCode: 'SAME_LANGUAGE',
    };
  }

  // Validate model
  if (!input.modelId) {
    errors.push('Model selection is required');
  } else if (!isValidModelId(input.modelId)) {
    return {
      isValid: false,
      errors: [`Invalid model: ${input.modelId}`],
      errorCode: 'INVALID_MODEL',
    };
  }

  if (errors.length > 0) {
    return {
      isValid: false,
      errors,
      errorCode: 'INVALID_LANGUAGE',
    };
  }

  return { isValid: true, errors: [] };
}

/**
 * Checks if a language code is valid
 */
export function isValidLanguageCode(code: string): boolean {
  return SUPPORTED_LANGUAGES.some(lang => lang.code === code);
}

/**
 * Checks if a model ID is valid
 */
export function isValidModelId(modelId: string): boolean {
  return AVAILABLE_MODELS.some(model => model.id === modelId);
}

/**
 * Validates file before upload
 * Requirements: 1.1, 1.2, 1.3
 */
export function validateFileForUpload(file: File): ValidationResult {
  const errors: string[] = [];

  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    return {
      isValid: false,
      errors: [`File size (${formatFileSize(file.size)}) exceeds maximum limit of ${formatFileSize(MAX_FILE_SIZE)}`],
      errorCode: 'FILE_TOO_LARGE',
    };
  }

  // Check file size is not zero
  if (file.size === 0) {
    return {
      isValid: false,
      errors: ['File is empty'],
      errorCode: 'INVALID_FILE_FORMAT',
    };
  }

  // Check file extension
  const extension = getFileExtension(file.name);
  if (!SUPPORTED_FORMATS.includes(extension)) {
    return {
      isValid: false,
      errors: [`Unsupported file format: ${extension}. Supported formats: ${SUPPORTED_FORMATS.join(', ')}`],
      errorCode: 'INVALID_FILE_FORMAT',
    };
  }

  return { isValid: true, errors: [] };
}

/**
 * Gets file extension from filename
 */
export function getFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  if (lastDot === -1) return '';
  return filename.substring(lastDot).toLowerCase();
}

/**
 * Formats file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
