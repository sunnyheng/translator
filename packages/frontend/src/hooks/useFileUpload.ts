import { useState, useCallback } from 'react';
import axios from 'axios';
import { api } from '../utils';

export interface UploadedFileInfo {
  file: File;
  fileId: string;
  extractedText: string;
}

export interface FileUploadState {
  isUploading: boolean;
  uploadedFile: UploadedFileInfo | null;
  error: string | null;
}

export interface UseFileUploadReturn {
  state: FileUploadState;
  uploadFile: (file: File) => Promise<void>;
  clearFile: () => void;
}

/**
 * Custom hook for managing file upload state and operations
 * Requirements: 1.1, 1.2, 1.3, 1.4
 */
export function useFileUpload(): UseFileUploadReturn {
  const [state, setState] = useState<FileUploadState>({
    isUploading: false,
    uploadedFile: null,
    error: null,
  });

  /**
   * Upload file to server
   * Requirement 1.1: Accept file and store temporarily
   * Requirement 1.4: Display confirmation on success
   */
  const uploadFile = useCallback(async (file: File) => {
    setState({
      isUploading: true,
      uploadedFile: null,
      error: null,
    });

    try {
      const response = await api.uploadFile(file);

      if (response.success) {
        setState({
          isUploading: false,
          uploadedFile: {
            file,
            fileId: response.fileId,
            extractedText: response.extractedText,
          },
          error: null,
        });
      } else {
        throw new Error(response.error || 'Upload failed');
      }
    } catch (err) {
      let errorMessage = 'Failed to upload file';
      
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 400) {
          errorMessage = err.response.data?.error?.userMessage || 
                        err.response.data?.error?.message ||
                        'Invalid file format or size';
        } else if (err.response?.status === 413) {
          errorMessage = 'File size exceeds the maximum limit';
        } else if (err.response?.data?.error?.userMessage) {
          errorMessage = err.response.data.error.userMessage;
        } else if (err.response?.data?.error?.message) {
          errorMessage = err.response.data.error.message;
        }
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }

      setState({
        isUploading: false,
        uploadedFile: null,
        error: errorMessage,
      });
    }
  }, []);

  /**
   * Clear uploaded file
   */
  const clearFile = useCallback(() => {
    setState({
      isUploading: false,
      uploadedFile: null,
      error: null,
    });
  }, []);

  return {
    state,
    uploadFile,
    clearFile,
  };
}

export default useFileUpload;
