import { ErrorCode, ErrorResponse, ERROR_METADATA, createErrorResponse, isRetryableError, getRetryDelay, getMaxRetries } from '@document-translator/shared';
/**
 * Error classification result
 */
export interface ErrorClassification {
    code: ErrorCode;
    message: string;
    details?: string;
}
/**
 * Classifies an error from AWS Bedrock API
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
 */
export declare function classifyBedrockError(error: Error): ErrorClassification;
/**
 * Classifies a file processing error
 * Requirements: 1.2, 1.3, 5.3
 */
export declare function classifyFileError(error: Error, context?: {
    fileSize?: number;
    mimeType?: string;
}): ErrorClassification;
/**
 * Classifies a network/HTTP error
 * Requirement 5.5
 */
export declare function classifyNetworkError(error: Error | {
    status?: number;
    statusText?: string;
}): ErrorClassification;
/**
 * Error Handler Service class
 * Provides centralized error handling and logging
 * Requirements: 4.4, 5.1, 5.2, 5.3, 5.4, 5.5
 */
export declare class ErrorHandlerService {
    private errorLog;
    private maxLogSize;
    /**
     * Handles and classifies a Bedrock API error
     */
    handleBedrockError(error: Error): ErrorResponse;
    /**
     * Handles and classifies a file processing error
     */
    handleFileError(error: Error, context?: {
        fileSize?: number;
        mimeType?: string;
    }): ErrorResponse;
    /**
     * Handles and classifies a network error
     */
    handleNetworkError(error: Error | {
        status?: number;
        statusText?: string;
    }): ErrorResponse;
    /**
     * Creates an error response for a known error code
     */
    createError(code: ErrorCode, details?: string): ErrorResponse;
    /**
     * Logs an error for monitoring
     */
    private logError;
    /**
     * Gets recent errors for monitoring
     */
    getRecentErrors(count?: number): typeof this.errorLog;
    /**
     * Clears the error log
     */
    clearErrorLog(): void;
    /**
     * Gets error statistics
     */
    getErrorStats(): Record<ErrorCode, number>;
}
/**
 * Gets the singleton error handler service instance
 */
export declare function getErrorHandlerService(): ErrorHandlerService;
/**
 * Resets the singleton instance (useful for testing)
 */
export declare function resetErrorHandlerService(): void;
export { ErrorCode, ErrorResponse, ERROR_METADATA, createErrorResponse, isRetryableError, getRetryDelay, getMaxRetries, };
//# sourceMappingURL=error-handler.service.d.ts.map