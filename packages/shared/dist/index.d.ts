export interface Language {
    code: string;
    name: string;
    nativeName: string;
    rtl: boolean;
}
export interface Model {
    id: string;
    name: string;
    description: string;
    capabilities: string[];
    estimatedTime: string;
}
export interface UploadedFile {
    id: string;
    originalName: string;
    mimeType: string;
    size: number;
    uploadedAt: Date;
    extractedText: string;
    status: 'uploaded' | 'processing' | 'ready' | 'error';
}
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
export type ErrorCode = 'INVALID_MODEL' | 'INVALID_LANGUAGE' | 'SAME_LANGUAGE' | 'EMPTY_TEXT' | 'INVALID_FILE_FORMAT' | 'FILE_TOO_LARGE' | 'FILE_PARSE_ERROR' | 'AWS_NOT_CONFIGURED' | 'MODEL_NOT_AVAILABLE' | 'API_ERROR' | 'RATE_LIMIT' | 'AUTHENTICATION_ERROR' | 'ACCESS_DENIED' | 'SERVICE_UNAVAILABLE' | 'NETWORK_ERROR' | 'TIMEOUT_ERROR' | 'UNKNOWN_ERROR';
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
export declare const ERROR_METADATA: Record<ErrorCode, {
    defaultMessage: string;
    userMessage: string;
    recovery: ErrorRecovery;
}>;
/**
 * Creates a structured error response
 */
export declare function createErrorResponse(code: ErrorCode, details?: string, customMessage?: string): ErrorResponse;
/**
 * Checks if an error is retryable
 */
export declare function isRetryableError(code: ErrorCode): boolean;
/**
 * Gets the retry delay for an error code and attempt number
 */
export declare function getRetryDelay(code: ErrorCode, attemptNumber: number): number;
/**
 * Gets the maximum number of retries for an error code
 */
export declare function getMaxRetries(code: ErrorCode): number;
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
export declare const SUPPORTED_FORMATS: string[];
export declare const MAX_FILE_SIZE: number;
export declare const SUPPORTED_LANGUAGES: Language[];
export declare const AVAILABLE_MODELS: Model[];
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
export declare function validateTranslationInput(input: TranslationInput): ValidationResult;
/**
 * Checks if a language code is valid
 */
export declare function isValidLanguageCode(code: string): boolean;
/**
 * Checks if a model ID is valid
 */
export declare function isValidModelId(modelId: string): boolean;
/**
 * Validates file before upload
 * Requirements: 1.1, 1.2, 1.3
 */
export declare function validateFileForUpload(file: File): ValidationResult;
/**
 * Gets file extension from filename
 */
export declare function getFileExtension(filename: string): string;
/**
 * Formats file size for display
 */
export declare function formatFileSize(bytes: number): string;
//# sourceMappingURL=index.d.ts.map