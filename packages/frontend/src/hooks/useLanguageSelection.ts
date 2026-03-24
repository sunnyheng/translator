import { useState, useCallback, useMemo } from 'react';
import type { Language } from '@document-translator/shared';

/**
 * Language selection state
 */
export interface LanguageSelectionState {
  sourceLanguage: string;
  targetLanguage: string;
}

/**
 * Language validation result
 */
export interface LanguageValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Hook return type
 */
export interface UseLanguageSelectionReturn {
  sourceLanguage: string;
  targetLanguage: string;
  availableTargetLanguages: Language[];
  validationResult: LanguageValidationResult;
  setSourceLanguage: (code: string) => void;
  setTargetLanguage: (code: string) => void;
  isValid: boolean;
}

/**
 * Custom hook for managing language selection state
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
 */
export function useLanguageSelection(
  supportedLanguages: Language[],
  defaultSourceLanguage: string = '',
  defaultTargetLanguage: string = ''
): UseLanguageSelectionReturn {
  const [sourceLanguage, setSourceLanguageState] = useState<string>(defaultSourceLanguage);
  const [targetLanguage, setTargetLanguageState] = useState<string>(
    defaultTargetLanguage !== defaultSourceLanguage ? defaultTargetLanguage : ''
  );

  /**
   * Get available target languages excluding the source language
   * Requirement 2.2: Update available target languages to exclude selected source
   */
  const availableTargetLanguages = useMemo(() => {
    return supportedLanguages.filter(lang => lang.code !== sourceLanguage);
  }, [supportedLanguages, sourceLanguage]);

  /**
   * Validate current language selection
   * Requirement 2.3: Prevent same language selection for source and target
   */
  const validationResult = useMemo((): LanguageValidationResult => {
    const errors: string[] = [];

    if (!sourceLanguage) {
      errors.push('Source language is required');
    }

    if (!targetLanguage) {
      errors.push('Target language is required');
    }

    if (sourceLanguage && targetLanguage && sourceLanguage === targetLanguage) {
      errors.push('Source and target languages cannot be the same');
    }

    if (sourceLanguage && !supportedLanguages.some(l => l.code === sourceLanguage)) {
      errors.push(`Source language '${sourceLanguage}' is not supported`);
    }

    if (targetLanguage && !supportedLanguages.some(l => l.code === targetLanguage)) {
      errors.push(`Target language '${targetLanguage}' is not supported`);
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }, [sourceLanguage, targetLanguage, supportedLanguages]);

  /**
   * Set source language and clear target if it becomes invalid
   * Requirement 2.2, 2.5: Update available targets and maintain selection
   */
  const setSourceLanguage = useCallback((code: string) => {
    setSourceLanguageState(code);
    // Clear target if it's the same as new source
    setTargetLanguageState(prev => (prev === code ? '' : prev));
  }, []);

  /**
   * Set target language with validation
   * Requirement 2.3, 2.5: Validate and maintain selection
   */
  const setTargetLanguage = useCallback((code: string) => {
    // Prevent setting target to same as source
    if (code !== sourceLanguage) {
      setTargetLanguageState(code);
    }
  }, [sourceLanguage]);

  return {
    sourceLanguage,
    targetLanguage,
    availableTargetLanguages,
    validationResult,
    setSourceLanguage,
    setTargetLanguage,
    isValid: validationResult.isValid,
  };
}

export default useLanguageSelection;
