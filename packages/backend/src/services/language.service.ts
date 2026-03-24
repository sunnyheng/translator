import {
  Language,
  SUPPORTED_LANGUAGES,
} from '@document-translator/shared';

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
export class LanguageService {
  private supportedLanguages: Language[];

  constructor(languages?: Language[]) {
    this.supportedLanguages = languages || SUPPORTED_LANGUAGES;
  }

  /**
   * Get all supported languages
   * Requirement 2.4: Support at least 20 major world languages
   */
  getSupportedLanguages(): Language[] {
    return [...this.supportedLanguages];
  }

  /**
   * Get language by code
   */
  getLanguageByCode(code: string): Language | undefined {
    return this.supportedLanguages.find(lang => lang.code === code);
  }

  /**
   * Check if a language code is supported
   */
  isLanguageSupported(code: string): boolean {
    return this.supportedLanguages.some(lang => lang.code === code);
  }

  /**
   * Get available target languages excluding the source language
   * Requirement 2.2: Update available target languages to exclude selected source
   */
  getAvailableTargetLanguages(sourceLanguageCode: string): Language[] {
    return this.supportedLanguages.filter(lang => lang.code !== sourceLanguageCode);
  }

  /**
   * Validate language selection
   * Requirement 2.3: Prevent same language selection for source and target
   */
  validateLanguageSelection(
    sourceLanguage: string,
    targetLanguage: string
  ): LanguageValidationResult {
    const errors: string[] = [];

    // Check if source language is provided
    if (!sourceLanguage) {
      errors.push('Source language is required');
    }

    // Check if target language is provided
    if (!targetLanguage) {
      errors.push('Target language is required');
    }

    // Check if source language is supported
    if (sourceLanguage && !this.isLanguageSupported(sourceLanguage)) {
      errors.push(`Source language '${sourceLanguage}' is not supported`);
    }

    // Check if target language is supported
    if (targetLanguage && !this.isLanguageSupported(targetLanguage)) {
      errors.push(`Target language '${targetLanguage}' is not supported`);
    }

    // Check if source and target are the same
    if (sourceLanguage && targetLanguage && sourceLanguage === targetLanguage) {
      errors.push('Source and target languages cannot be the same');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Create initial language selection state
   * Requirement 2.1: Display dropdowns for source and target language selection
   */
  createInitialState(
    defaultSourceLanguage?: string,
    defaultTargetLanguage?: string
  ): LanguageSelectionState {
    const sourceLanguage = defaultSourceLanguage || null;
    const targetLanguage = defaultTargetLanguage || null;

    // Ensure target is not same as source
    const validTargetLanguage =
      targetLanguage && targetLanguage !== sourceLanguage ? targetLanguage : null;

    return {
      sourceLanguage,
      targetLanguage: validTargetLanguage,
      availableTargetLanguages: sourceLanguage
        ? this.getAvailableTargetLanguages(sourceLanguage)
        : this.supportedLanguages,
    };
  }

  /**
   * Update language selection state when source language changes
   * Requirement 2.2, 2.5: Update available targets and maintain selection
   */
  updateSourceLanguage(
    currentState: LanguageSelectionState,
    newSourceLanguage: string
  ): LanguageSelectionState {
    if (!this.isLanguageSupported(newSourceLanguage)) {
      return currentState;
    }

    const availableTargetLanguages = this.getAvailableTargetLanguages(newSourceLanguage);

    // Clear target if it's the same as new source
    const targetLanguage =
      currentState.targetLanguage === newSourceLanguage
        ? null
        : currentState.targetLanguage;

    return {
      sourceLanguage: newSourceLanguage,
      targetLanguage,
      availableTargetLanguages,
    };
  }

  /**
   * Update language selection state when target language changes
   * Requirement 2.3, 2.5: Validate and maintain selection
   */
  updateTargetLanguage(
    currentState: LanguageSelectionState,
    newTargetLanguage: string
  ): LanguageSelectionState {
    if (!this.isLanguageSupported(newTargetLanguage)) {
      return currentState;
    }

    // Prevent same language selection
    if (newTargetLanguage === currentState.sourceLanguage) {
      return currentState;
    }

    return {
      ...currentState,
      targetLanguage: newTargetLanguage,
    };
  }

  /**
   * Get the count of supported languages
   * Requirement 2.4: Verify at least 20 languages are supported
   */
  getSupportedLanguageCount(): number {
    return this.supportedLanguages.length;
  }

  /**
   * Check if minimum language requirement is met
   * Requirement 2.4: Support at least 20 major world languages
   */
  meetsMinimumLanguageRequirement(): boolean {
    return this.supportedLanguages.length >= 20;
  }
}

// Singleton instance
let languageServiceInstance: LanguageService | null = null;

/**
 * Get the singleton LanguageService instance
 */
export function getLanguageService(): LanguageService {
  if (!languageServiceInstance) {
    languageServiceInstance = new LanguageService();
  }
  return languageServiceInstance;
}

/**
 * Reset the singleton instance (useful for testing)
 */
export function resetLanguageService(): void {
  languageServiceInstance = null;
}
