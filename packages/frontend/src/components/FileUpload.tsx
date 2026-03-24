import { useState, useRef, useCallback } from 'react';
import { validateFileForUpload, formatFileSize as formatSize } from '../utils';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  onFilesSelect?: (files: File[]) => void;
  acceptedFormats: string[];
  maxFileSize: number;
  selectedFile: File | null;
  selectedFiles?: File[];
  multiple?: boolean;
  isDisabled?: boolean;
}

/**
 * File Upload Component with drag-and-drop support
 * Requirements: 7.1, 7.2, 7.3
 */
export function FileUpload({
  onFileSelect,
  onFilesSelect,
  acceptedFormats,
  maxFileSize,
  selectedFile,
  selectedFiles = [],
  multiple = false,
  isDisabled = false,
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes: number): string => {
    return formatSize(bytes);
  };

  const validateFile = useCallback((file: File): string | null => {
    const validation = validateFileForUpload(file);
    if (!validation.isValid) {
      return validation.errors.join(', ');
    }
    return null;
  }, []);

  const handleFile = useCallback((file: File) => {
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    onFileSelect(file);
  }, [validateFile, onFileSelect]);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDisabled) {
      setIsDragging(true);
    }
  }, [isDisabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleMultipleFiles = useCallback((fileList: FileList) => {
    if (multiple && onFilesSelect) {
      const validFiles: File[] = [];
      for (let i = 0; i < fileList.length; i++) {
        const validationError = validateFile(fileList[i]);
        if (!validationError) {
          validFiles.push(fileList[i]);
        } else {
          setError(`${fileList[i].name}: ${validationError}`);
        }
      }
      if (validFiles.length > 0) {
        onFilesSelect(validFiles);
      }
    } else if (fileList.length > 0) {
      handleFile(fileList[0]);
    }
  }, [multiple, onFilesSelect, validateFile, handleFile]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isDisabled) return;
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleMultipleFiles(files);
    }
  }, [isDisabled, handleMultipleFiles]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleMultipleFiles(files);
    }
  }, [handleMultipleFiles]);

  const handleClick = useCallback(() => {
    if (!isDisabled && fileInputRef.current) {
      fileInputRef.current.click();
    }
  }, [isDisabled]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && !isDisabled) {
      e.preventDefault();
      fileInputRef.current?.click();
    }
  }, [isDisabled]);

  return (
    <div className="card p-4 sm:p-6 transition-all duration-300">
      <h2 className="text-lg sm:text-xl font-semibold mb-4 text-gray-800">Upload Document</h2>
      
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg mb-4 text-sm animate-fade-in flex items-start">
          <svg className="w-5 h-5 mr-2 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      <div
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        aria-label="Upload document area. Click or drag and drop a file here."
        aria-disabled={isDisabled}
        className={`
          border-2 border-dashed rounded-xl p-6 sm:p-8 text-center transition-all duration-300 ease-out
          ${isDragging 
            ? 'border-blue-500 bg-blue-50 scale-[1.02]' 
            : selectedFile 
              ? 'border-green-400 bg-green-50/50' 
              : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50/30'
          }
          ${isDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
      >
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleInputChange}
          accept={acceptedFormats.join(',')}
          multiple={multiple}
          className="hidden"
          id="file-upload"
          disabled={isDisabled}
          aria-hidden="true"
        />
        
        <div className="flex flex-col items-center">
          {selectedFile ? (
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-green-100 rounded-full flex items-center justify-center mb-4 transition-all duration-300">
              <svg className="w-7 h-7 sm:w-8 sm:h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          ) : (
            <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mb-4 transition-all duration-300 ${isDragging ? 'bg-blue-100 scale-110' : 'bg-gray-100'}`}>
              <svg
                className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors duration-300 ${isDragging ? 'text-blue-600' : 'text-gray-400'}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
          )}
          
          {selectedFile ? (
            <div className="text-center animate-fade-in">
              <p className="text-blue-600 font-semibold text-base sm:text-lg truncate max-w-xs sm:max-w-sm">{selectedFile.name}</p>
              <p className="text-sm text-gray-500 mt-1">{formatFileSize(selectedFile.size)}</p>
              <div className="flex items-center justify-center mt-3 text-green-600">
                <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-sm font-medium">Ready for translation</span>
              </div>
            </div>
          ) : (
            <div className="text-center">
              <p className="text-gray-700 text-sm sm:text-base">
                <span className="text-blue-600 font-semibold hover:text-blue-700">Click to upload</span>
                <span className="hidden sm:inline"> or drag and drop</span>
              </p>
              <p className="text-xs sm:text-sm text-gray-500 mt-2">
                {acceptedFormats.map(f => f.replace('.', '').toUpperCase()).join(', ')}
              </p>
              <p className="text-xs sm:text-sm text-gray-400 mt-1">
                Max size: {formatFileSize(maxFileSize)}
              </p>
            </div>
          )}
        </div>
      </div>

      {multiple && selectedFiles.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-sm font-medium text-gray-700">{selectedFiles.length} file(s) selected:</p>
          {selectedFiles.map((file, index) => (
            <div key={index} className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2 text-sm">
              <div className="flex items-center min-w-0">
                <svg className="w-4 h-4 text-green-500 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="truncate text-gray-700">{file.name}</span>
                <span className="ml-2 text-gray-400 flex-shrink-0">{formatFileSize(file.size)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedFile && !multiple && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onFileSelect(null as unknown as File);
            setError(null);
            if (fileInputRef.current) {
              fileInputRef.current.value = '';
            }
          }}
          className="mt-3 text-sm text-red-600 hover:text-red-700 transition-colors flex items-center mx-auto sm:mx-0 focus:outline-none focus:underline"
          aria-label="Remove selected file"
        >
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Remove file
        </button>
      )}
    </div>
  );
}

export default FileUpload;
