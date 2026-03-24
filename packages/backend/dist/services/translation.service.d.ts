import { TranslationRequest, TranslationResult, ErrorCode } from '@document-translator/shared';
/**
 * Translation request input
 */
export interface TranslationInput {
    text: string;
    sourceLanguage: string;
    targetLanguage: string;
    modelId?: string;
}
/**
 * Translation response from the service
 */
export interface TranslationOutput {
    success: boolean;
    translatedText: string;
    modelUsed: string;
    processingTime: number;
    error?: string;
    errorCode?: TranslationErrorCode;
}
/**
 * Translation error codes - using shared ErrorCode type
 */
export type TranslationErrorCode = ErrorCode;
/**
 * Gets language name by code
 */
export declare function getLanguageName(code: string): string;
/**
 * Validates translation input
 */
export declare function validateTranslationInput(input: TranslationInput): {
    valid: boolean;
    error?: string;
    errorCode?: TranslationErrorCode;
};
/**
 * Builds the translation prompt
 */
export declare function buildTranslationPrompt(text: string, sourceLanguage: string, targetLanguage: string): string;
/**
 * Performs translation using AWS Bedrock
 */
export declare function translate(input: TranslationInput): Promise<TranslationOutput>;
/**
 * Translation Service class
 * Manages translation requests and provides a high-level API
 */
export declare class TranslationService {
    private isInitialized;
    /**
     * Initializes the translation service
     */
    initialize(): Promise<void>;
    /**
     * Translates text using the specified model
     */
    translate(input: TranslationInput): Promise<TranslationOutput>;
    /**
     * Creates a translation request record
     */
    createTranslationRequest(input: TranslationInput): TranslationRequest;
    /**
     * Creates a translation result record from output
     */
    createTranslationResult(requestId: string, output: TranslationOutput): TranslationResult;
    /**
     * Performs a full translation workflow
     * Creates request, translates, and returns result
     */
    performTranslation(input: TranslationInput): Promise<{
        request: TranslationRequest;
        result: TranslationResult;
        output: TranslationOutput;
    }>;
    /**
     * Checks if the service is initialized
     */
    isServiceInitialized(): boolean;
}
/**
 * Gets the singleton translation service instance
 */
export declare function getTranslationService(): TranslationService;
/**
 * Resets the singleton instance (useful for testing)
 */
export declare function resetTranslationService(): void;
//# sourceMappingURL=translation.service.d.ts.map