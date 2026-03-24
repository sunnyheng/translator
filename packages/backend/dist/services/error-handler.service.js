import { ERROR_METADATA, createErrorResponse, isRetryableError, getRetryDelay, getMaxRetries, } from '@document-translator/shared';
/**
 * Classifies an error from AWS Bedrock API
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
 */
export function classifyBedrockError(error) {
    const errorMessage = error.message || '';
    const errorName = error.name || '';
    // Authentication errors (Requirement 5.2)
    if (errorMessage.includes('UnrecognizedClientException') ||
        errorMessage.includes('InvalidSignatureException') ||
        errorName === 'UnrecognizedClientException' ||
        errorName === 'InvalidSignatureException') {
        return {
            code: 'AUTHENTICATION_ERROR',
            message: 'AWS authentication failed',
            details: 'Invalid AWS credentials. Please verify your access key and secret key.',
        };
    }
    // Access denied errors (Requirement 5.2)
    if (errorMessage.includes('AccessDeniedException') ||
        errorName === 'AccessDeniedException') {
        return {
            code: 'ACCESS_DENIED',
            message: 'Access denied to AWS Bedrock',
            details: 'IAM permissions may be insufficient. Ensure the IAM role has bedrock:InvokeModel permission.',
        };
    }
    // Model not available (Requirement 5.1)
    if (errorMessage.includes('ResourceNotFoundException') ||
        errorName === 'ResourceNotFoundException') {
        return {
            code: 'MODEL_NOT_AVAILABLE',
            message: 'Model not found',
            details: 'The selected model may not be available in the configured AWS region.',
        };
    }
    // Rate limiting (Requirement 5.4)
    if (errorMessage.includes('ThrottlingException') ||
        errorName === 'ThrottlingException') {
        return {
            code: 'RATE_LIMIT',
            message: 'Rate limit exceeded',
            details: 'Too many requests to AWS Bedrock. Please wait before retrying.',
        };
    }
    // Service unavailable (Requirement 5.1)
    if (errorMessage.includes('ServiceUnavailableException') ||
        errorName === 'ServiceUnavailableException' ||
        errorMessage.includes('ServiceException') ||
        errorName === 'ServiceException') {
        return {
            code: 'SERVICE_UNAVAILABLE',
            message: 'AWS Bedrock service unavailable',
            details: 'The service is temporarily unavailable. Please try again later.',
        };
    }
    // Network errors (Requirement 5.5)
    if (errorMessage.includes('ENOTFOUND') ||
        errorMessage.includes('ECONNREFUSED') ||
        errorMessage.includes('ECONNRESET') ||
        errorMessage.includes('getaddrinfo')) {
        return {
            code: 'NETWORK_ERROR',
            message: 'Network connection error',
            details: 'Unable to connect to AWS services. Check your internet connection.',
        };
    }
    // Timeout errors (Requirement 5.5)
    if (errorMessage.includes('ETIMEDOUT') ||
        errorMessage.includes('TimeoutError') ||
        errorName === 'TimeoutError') {
        return {
            code: 'TIMEOUT_ERROR',
            message: 'Request timed out',
            details: 'The request took too long to complete.',
        };
    }
    // Validation errors
    if (errorMessage.includes('ValidationException') ||
        errorName === 'ValidationException') {
        return {
            code: 'API_ERROR',
            message: 'Invalid request',
            details: errorMessage,
        };
    }
    // Unknown error
    return {
        code: 'UNKNOWN_ERROR',
        message: 'An unexpected error occurred',
        details: errorMessage,
    };
}
/**
 * Classifies a file processing error
 * Requirements: 1.2, 1.3, 5.3
 */
export function classifyFileError(error, context) {
    const errorMessage = error.message || '';
    // File too large (Requirement 1.3)
    if (errorMessage.includes('File too large') || errorMessage.includes('size limit')) {
        return {
            code: 'FILE_TOO_LARGE',
            message: 'File exceeds maximum size limit',
            details: context?.fileSize
                ? `File size: ${(context.fileSize / 1024 / 1024).toFixed(2)}MB. Maximum allowed: 10MB.`
                : 'Maximum file size is 10MB.',
        };
    }
    // Invalid format (Requirement 1.2)
    if (errorMessage.includes('Unsupported') || errorMessage.includes('format')) {
        return {
            code: 'INVALID_FILE_FORMAT',
            message: 'Unsupported file format',
            details: context?.mimeType
                ? `File type "${context.mimeType}" is not supported.`
                : 'Supported formats: PDF, DOCX, TXT, RTF.',
        };
    }
    // Parse error (Requirement 5.3)
    if (errorMessage.includes('parse') ||
        errorMessage.includes('corrupt') ||
        errorMessage.includes('password') ||
        errorMessage.includes('encrypted')) {
        return {
            code: 'FILE_PARSE_ERROR',
            message: 'Failed to parse document',
            details: errorMessage,
        };
    }
    return {
        code: 'UNKNOWN_ERROR',
        message: 'File processing failed',
        details: errorMessage,
    };
}
/**
 * Classifies a network/HTTP error
 * Requirement 5.5
 */
export function classifyNetworkError(error) {
    // Check for HTTP status codes
    if ('status' in error && error.status) {
        switch (error.status) {
            case 401:
                return {
                    code: 'AUTHENTICATION_ERROR',
                    message: 'Authentication required',
                    details: 'Please check your credentials.',
                };
            case 403:
                return {
                    code: 'ACCESS_DENIED',
                    message: 'Access forbidden',
                    details: 'You do not have permission to perform this action.',
                };
            case 404:
                return {
                    code: 'API_ERROR',
                    message: 'Resource not found',
                    details: 'The requested resource does not exist.',
                };
            case 429:
                return {
                    code: 'RATE_LIMIT',
                    message: 'Too many requests',
                    details: 'Please wait before making more requests.',
                };
            case 500:
            case 502:
            case 503:
            case 504:
                return {
                    code: 'SERVICE_UNAVAILABLE',
                    message: 'Service unavailable',
                    details: `Server returned status ${error.status}.`,
                };
        }
    }
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (errorMessage.includes('timeout') || errorMessage.includes('ETIMEDOUT')) {
        return {
            code: 'TIMEOUT_ERROR',
            message: 'Request timed out',
            details: 'The server took too long to respond.',
        };
    }
    if (errorMessage.includes('network') ||
        errorMessage.includes('ENOTFOUND') ||
        errorMessage.includes('ECONNREFUSED')) {
        return {
            code: 'NETWORK_ERROR',
            message: 'Network error',
            details: 'Unable to connect to the server.',
        };
    }
    return {
        code: 'UNKNOWN_ERROR',
        message: 'Request failed',
        details: errorMessage,
    };
}
/**
 * Error Handler Service class
 * Provides centralized error handling and logging
 * Requirements: 4.4, 5.1, 5.2, 5.3, 5.4, 5.5
 */
export class ErrorHandlerService {
    errorLog = [];
    maxLogSize = 100;
    /**
     * Handles and classifies a Bedrock API error
     */
    handleBedrockError(error) {
        const classification = classifyBedrockError(error);
        this.logError(classification, error);
        return createErrorResponse(classification.code, classification.details);
    }
    /**
     * Handles and classifies a file processing error
     */
    handleFileError(error, context) {
        const classification = classifyFileError(error, context);
        this.logError(classification, error);
        return createErrorResponse(classification.code, classification.details);
    }
    /**
     * Handles and classifies a network error
     */
    handleNetworkError(error) {
        const classification = classifyNetworkError(error);
        this.logError(classification, error instanceof Error ? error : new Error(String(error)));
        return createErrorResponse(classification.code, classification.details);
    }
    /**
     * Creates an error response for a known error code
     */
    createError(code, details) {
        return createErrorResponse(code, details);
    }
    /**
     * Logs an error for monitoring
     */
    logError(classification, error) {
        const logEntry = {
            timestamp: new Date(),
            code: classification.code,
            message: classification.message,
            details: classification.details,
            stack: error?.stack,
        };
        this.errorLog.push(logEntry);
        // Keep log size manageable
        if (this.errorLog.length > this.maxLogSize) {
            this.errorLog.shift();
        }
        // Console logging for development/debugging
        console.error(`[${logEntry.timestamp.toISOString()}] Error ${classification.code}: ${classification.message}`);
        if (classification.details) {
            console.error(`  Details: ${classification.details}`);
        }
    }
    /**
     * Gets recent errors for monitoring
     */
    getRecentErrors(count = 10) {
        return this.errorLog.slice(-count);
    }
    /**
     * Clears the error log
     */
    clearErrorLog() {
        this.errorLog = [];
    }
    /**
     * Gets error statistics
     */
    getErrorStats() {
        const stats = {};
        for (const entry of this.errorLog) {
            stats[entry.code] = (stats[entry.code] || 0) + 1;
        }
        return stats;
    }
}
// Singleton instance
let errorHandlerInstance = null;
/**
 * Gets the singleton error handler service instance
 */
export function getErrorHandlerService() {
    if (!errorHandlerInstance) {
        errorHandlerInstance = new ErrorHandlerService();
    }
    return errorHandlerInstance;
}
/**
 * Resets the singleton instance (useful for testing)
 */
export function resetErrorHandlerService() {
    errorHandlerInstance = null;
}
// Re-export shared error utilities
export { ERROR_METADATA, createErrorResponse, isRetryableError, getRetryDelay, getMaxRetries, };
//# sourceMappingURL=error-handler.service.js.map