import { Language } from '@document-translator/shared';
/**
 * Language selection validation result
 */
export interface LanguageValidationResult {
    isValid: boolean;
    errors: string[];
}
/**
 * Language selection state
 */
export interface LanguageSelectionState {
    sourceLanguage: string | null;
    targetLanguage: string | null;
    availableTargetLanguages: Language[];
}
/**
 * Language Service - Manages language configuration and selection logic
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
 */
export declare class LanguageService {
    private supportedLanguages;
    constructor(languages?: Language[]);
    /**
     * Get all supported languages
     * Requirement 2.4: Support at least 20 major world languages
     */
    getSupportedLanguages(): Language[];
    /**
     * Get language by code
     */
    getLanguageByCode(code: string): Language | undefined;
    /**
     * Check if a language code is supported
     */
    isLanguageSupported(code: string): boolean;
    /**
     * Get available target languages excluding the source language
     * Requirement 2.2: Update available target languages to exclude selected source
     */
    getAvailableTargetLanguages(sourceLanguageCode: string): Language[];
    /**
     * Validate language selection
     * Requirement 2.3: Prevent same language selection for source and target
     */
    validateLanguageSelection(sourceLanguage: string, targetLanguage: string): LanguageValidationResult;
    /**
     * Create initial language selection state
     * Requirement 2.1: Display dropdowns for source and target language selection
     */
    createInitialState(defaultSourceLanguage?: string, defaultTargetLanguage?: string): LanguageSelectionState;
    /**
     * Update language selection state when source language changes
     * Requirement 2.2, 2.5: Update available targets and maintain selection
     */
    updateSourceLanguage(currentState: LanguageSelectionState, newSourceLanguage: string): LanguageSelectionState;
    /**
     * Update language selection state when target language changes
     * Requirement 2.3, 2.5: Validate and maintain selection
     */
    updateTargetLanguage(currentState: LanguageSelectionState, newTargetLanguage: string): LanguageSelectionState;
    /**
     * Get the count of supported languages
     * Requirement 2.4: Verify at least 20 languages are supported
     */
    getSupportedLanguageCount(): number;
    /**
     * Check if minimum language requirement is met
     * Requirement 2.4: Support at least 20 major world languages
     */
    meetsMinimumLanguageRequirement(): boolean;
}
/**
 * Get the singleton LanguageService instance
 */
export declare function getLanguageService(): LanguageService;
/**
 * Reset the singleton instance (useful for testing)
 */
export declare function resetLanguageService(): void;
//# sourceMappingURL=language.service.d.ts.map