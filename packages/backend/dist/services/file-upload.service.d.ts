import multer from 'multer';
/**
 * File validation result interface
 */
export interface FileValidationResult {
    isValid: boolean;
    error?: string;
    errorCode?: FileValidationErrorCode;
}
/**
 * Error codes for file validation
 */
export type FileValidationErrorCode = 'UNSUPPORTED_FORMAT' | 'FILE_TOO_LARGE' | 'EMPTY_FILE' | 'INVALID_FILE';
/**
 * Uploaded file metadata
 */
export interface UploadedFileMetadata {
    id: string;
    originalName: string;
    mimeType: string;
    size: number;
    path: string;
    uploadedAt: Date;
}
/**
 * Gets the temporary upload directory path
 */
export declare function getTempUploadDir(): string;
/**
 * Ensures the temporary upload directory exists
 */
export declare function ensureTempUploadDir(): void;
/**
 * Generates a unique file ID
 */
export declare function generateFileId(): string;
/**
 * Validates file extension against supported formats
 */
export declare function isValidFileExtension(filename: string): boolean;
/**
 * Validates MIME type against supported formats
 */
export declare function isValidMimeType(mimeType: string): boolean;
/**
 * Validates that MIME type matches the file extension
 */
export declare function mimeTypeMatchesExtension(mimeType: string, filename: string): boolean;
/**
 * Validates file size against maximum limit
 */
export declare function isValidFileSize(size: number): boolean;
/**
 * Comprehensive file validation
 */
export declare function validateFile(filename: string, mimeType: string, size: number): FileValidationResult;
/**
 * Configured multer upload middleware
 */
export declare const uploadMiddleware: multer.Multer;
/**
 * File storage manager for temporary files
 */
export declare class TempFileManager {
    private fileRegistry;
    private cleanupIntervalMs;
    private maxFileAgeMs;
    private cleanupTimer;
    constructor(cleanupIntervalMs?: number, // 5 minutes
    maxFileAgeMs?: number);
    /**
     * Starts the automatic cleanup timer
     */
    startCleanupTimer(): void;
    /**
     * Stops the automatic cleanup timer
     */
    stopCleanupTimer(): void;
    /**
     * Registers an uploaded file
     */
    registerFile(file: Express.Multer.File): UploadedFileMetadata;
    /**
     * Gets file metadata by ID
     */
    getFile(fileId: string): UploadedFileMetadata | undefined;
    /**
     * Checks if a file exists
     */
    hasFile(fileId: string): boolean;
    /**
     * Deletes a file by ID
     */
    deleteFile(fileId: string): Promise<boolean>;
    /**
     * Cleans up expired files
     */
    cleanupExpiredFiles(): number;
    /**
     * Gets the count of registered files
     */
    getFileCount(): number;
    /**
     * Clears all files (for testing or shutdown)
     */
    clearAll(): Promise<void>;
}
/**
 * Gets the singleton TempFileManager instance
 */
export declare function getTempFileManager(): TempFileManager;
/**
 * Resets the singleton instance (useful for testing)
 */
export declare function resetTempFileManager(): void;
//# sourceMappingURL=file-upload.service.d.ts.map