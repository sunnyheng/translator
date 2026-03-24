import axios, { AxiosInstance, AxiosError } from 'axios';
import type {
  ConfigResponse,
  HealthResponse,
  UploadResponse,
  TranslateResponse,
  BatchTranslateRequest,
  BatchTranslateResponse,
  AvailableTargetLanguagesResponse,
  LanguageValidationResult,
  AWSConnectionTestResponse,
  AWSStatusResponse,
} from '@document-translator/shared';
import {
  validateTranslationInput,
  validateFileForUpload,
} from '@document-translator/shared';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

/**
 * Configured axios instance with default settings
 */
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000, // 60 seconds for translation requests
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Request interceptor for logging and common headers
 */
apiClient.interceptors.request.use(
  (config) => {
    // Add timestamp for request tracking
    config.headers['X-Request-Time'] = new Date().toISOString();
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Response interceptor for error handling
 */
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // Log errors for debugging
    if (error.response) {
      console.error('API Error:', {
        status: error.response.status,
        data: error.response.data,
        url: error.config?.url,
      });
    } else if (error.request) {
      console.error('Network Error:', error.message);
    }
    return Promise.reject(error);
  }
);

/**
 * API client interface for document translator
 * Requirements: 1.1, 4.1, 6.5
 */
export const api = {
  /**
   * Health check endpoint
   * Requirement 6.5: Test AWS connection on startup
   */
  async getHealth(): Promise<HealthResponse> {
    const response = await apiClient.get<HealthResponse>('/api/health');
    return response.data;
  },

  /**
   * Get application configuration
   */
  async getConfig(): Promise<ConfigResponse> {
    const response = await apiClient.get<ConfigResponse>('/api/config');
    return response.data;
  },

  /**
   * Upload a file for translation
   * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5
   */
  async uploadFile(file: File): Promise<UploadResponse> {
    // Validate file before upload
    const validation = validateFileForUpload(file);
    if (!validation.isValid) {
      throw new Error(validation.errors.join(', '));
    }

    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post<UploadResponse>('/api/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 30000, // 30 seconds for file upload
    });
    return response.data;
  },

  /**
   * Translate text
   * Requirement 4.1: Send translation request to AWS Bedrock
   */
  async translate(params: {
    fileId: string;
    sourceLanguage: string;
    targetLanguage: string;
    modelId: string;
    text: string;
  }): Promise<TranslateResponse> {
    // Validate translation input before sending
    const validation = validateTranslationInput(params);
    if (!validation.isValid) {
      throw new Error(validation.errors.join(', '));
    }

    const response = await apiClient.post<TranslateResponse>('/api/translate', params);
    return response.data;
  },

  /**
   * Batch translate multiple files
   */
  async batchTranslate(params: BatchTranslateRequest): Promise<BatchTranslateResponse> {
    const response = await apiClient.post<BatchTranslateResponse>('/api/translate/batch', params, {
      timeout: 300000, // 5 minutes for batch
    });
    return response.data;
  },

  /**
   * Validate language selection
   */
  async validateLanguages(
    sourceLanguage: string,
    targetLanguage: string
  ): Promise<LanguageValidationResult> {
    const response = await apiClient.post<LanguageValidationResult>(
      '/api/languages/validate',
      { sourceLanguage, targetLanguage }
    );
    return response.data;
  },

  /**
   * Get available target languages for a source language
   */
  async getAvailableTargetLanguages(
    sourceLanguage: string
  ): Promise<AvailableTargetLanguagesResponse> {
    const response = await apiClient.get<AvailableTargetLanguagesResponse>(
      `/api/languages/targets/${sourceLanguage}`
    );
    return response.data;
  },

  /**
   * Test AWS connection
   */
  async testAWSConnection(): Promise<AWSConnectionTestResponse> {
    const response = await apiClient.get<AWSConnectionTestResponse>('/api/aws/test');
    return response.data;
  },

  /**
   * Get AWS configuration status
   */
  async getAWSStatus(): Promise<AWSStatusResponse> {
    const response = await apiClient.get<AWSStatusResponse>('/api/aws/status');
    return response.data;
  },
};

export { apiClient, API_BASE_URL };
export default api;
