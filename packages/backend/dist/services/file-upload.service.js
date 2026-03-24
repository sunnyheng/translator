import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { SUPPORTED_FORMATS, MAX_FILE_SIZE } from '@document-translator/shared';
/**
 * MIME type to extension mapping
 */
const MIME_TYPE_MAP = {
    'application/pdf': '.pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
    'text/plain': '.txt',
    'application/rtf': '.rtf',
    'text/rtf': '.rtf',
};
/**
 * Extension to MIME type mapping
 */
const EXTENSION_MIME_MAP = {
    '.pdf': ['application/pdf'],
    '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    '.txt': ['text/plain'],
    '.rtf': ['application/rtf', 'text/rtf'],
};
/**
 * Gets the temporary upload directory path
 */
export function getTempUploadDir() {
    const tempDir = path.join(process.cwd(), 'temp', 'uploads');
    return tempDir;
}
/**
 * Ensures the temporary upload directory exists
 */
export function ensureTempUploadDir() {
    const tempDir = getTempUploadDir();
    if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
    }
}
/**
 * Generates a unique file ID
 */
export function generateFileId() {
    return crypto.randomUUID();
}
/**
 * Validates file extension against supported formats
 */
export function isValidFileExtension(filename) {
    const ext = path.extname(filename).toLowerCase();
    return SUPPORTED_FORMATS.includes(ext);
}
/**
 * Validates MIME type against supported formats
 */
export function isValidMimeType(mimeType) {
    return Object.keys(MIME_TYPE_MAP).includes(mimeType);
}
/**
 * Validates that MIME type matches the file extension
 */
export function mimeTypeMatchesExtension(mimeType, filename) {
    const ext = path.extname(filename).toLowerCase();
    const validMimeTypes = EXTENSION_MIME_MAP[ext];
    if (!validMimeTypes) {
        return false;
    }
    return validMimeTypes.includes(mimeType);
}
/**
 * Validates file size against maximum limit
 */
export function isValidFileSize(size) {
    return size > 0 && size <= MAX_FILE_SIZE;
}
/**
 * Comprehensive file validation
 */
export function validateFile(filename, mimeType, size) {
    // Check for empty file
    if (size === 0) {
        return {
            isValid: false,
            error: 'File is empty. Please upload a file with content.',
            errorCode: 'EMPTY_FILE',
        };
    }
    // Check file size
    if (size > MAX_FILE_SIZE) {
        const maxSizeMB = MAX_FILE_SIZE / (1024 * 1024);
        return {
            isValid: false,
            error: `File size exceeds the maximum limit of ${maxSizeMB}MB.`,
            errorCode: 'FILE_TOO_LARGE',
        };
    }
    // Check file extension
    if (!isValidFileExtension(filename)) {
        return {
            isValid: false,
            error: `Unsupported file format. Supported formats: ${SUPPORTED_FORMATS.join(', ')}`,
            errorCode: 'UNSUPPORTED_FORMAT',
        };
    }
    // Check MIME type
    if (!isValidMimeType(mimeType)) {
        return {
            isValid: false,
            error: `Invalid file type. Supported formats: ${SUPPORTED_FORMATS.join(', ')}`,
            errorCode: 'UNSUPPORTED_FORMAT',
        };
    }
    // Check MIME type matches extension
    if (!mimeTypeMatchesExtension(mimeType, filename)) {
        return {
            isValid: false,
            error: 'File type does not match file extension.',
            errorCode: 'INVALID_FILE',
        };
    }
    return { isValid: true };
}
/**
 * Multer storage configuration
 */
const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        const tempDir = getTempUploadDir();
        ensureTempUploadDir();
        cb(null, tempDir);
    },
    filename: (_req, file, cb) => {
        const fileId = generateFileId();
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${fileId}${ext}`);
    },
});
/**
 * Multer file filter for validation
 */
const fileFilter = (_req, file, cb) => {
    // Validate file extension
    if (!isValidFileExtension(file.originalname)) {
        cb(new Error(`Unsupported file format. Supported formats: ${SUPPORTED_FORMATS.join(', ')}`));
        return;
    }
    // Validate MIME type
    if (!isValidMimeType(file.mimetype)) {
        cb(new Error(`Invalid file type. Supported formats: ${SUPPORTED_FORMATS.join(', ')}`));
        return;
    }
    cb(null, true);
};
/**
 * Configured multer upload middleware
 */
export const uploadMiddleware = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: MAX_FILE_SIZE,
    },
});
/**
 * File storage manager for temporary files
 */
export class TempFileManager {
    fileRegistry = new Map();
    cleanupIntervalMs;
    maxFileAgeMs;
    cleanupTimer = null;
    constructor(cleanupIntervalMs = 5 * 60 * 1000, // 5 minutes
    maxFileAgeMs = 30 * 60 * 1000 // 30 minutes
    ) {
        this.cleanupIntervalMs = cleanupIntervalMs;
        this.maxFileAgeMs = maxFileAgeMs;
    }
    /**
     * Starts the automatic cleanup timer
     */
    startCleanupTimer() {
        if (this.cleanupTimer) {
            return;
        }
        this.cleanupTimer = setInterval(() => {
            this.cleanupExpiredFiles();
        }, this.cleanupIntervalMs);
    }
    /**
     * Stops the automatic cleanup timer
     */
    stopCleanupTimer() {
        if (this.cleanupTimer) {
            clearInterval(this.cleanupTimer);
            this.cleanupTimer = null;
        }
    }
    /**
     * Registers an uploaded file
     */
    registerFile(file) {
        const fileId = path.basename(file.filename, path.extname(file.filename));
        const metadata = {
            id: fileId,
            originalName: file.originalname,
            mimeType: file.mimetype,
            size: file.size,
            path: file.path,
            uploadedAt: new Date(),
        };
        this.fileRegistry.set(fileId, metadata);
        return metadata;
    }
    /**
     * Gets file metadata by ID
     */
    getFile(fileId) {
        return this.fileRegistry.get(fileId);
    }
    /**
     * Checks if a file exists
     */
    hasFile(fileId) {
        return this.fileRegistry.has(fileId);
    }
    /**
     * Deletes a file by ID
     */
    async deleteFile(fileId) {
        const metadata = this.fileRegistry.get(fileId);
        if (!metadata) {
            return false;
        }
        try {
            if (fs.existsSync(metadata.path)) {
                fs.unlinkSync(metadata.path);
            }
            this.fileRegistry.delete(fileId);
            return true;
        }
        catch (error) {
            console.error(`Failed to delete file ${fileId}:`, error);
            return false;
        }
    }
    /**
     * Cleans up expired files
     */
    cleanupExpiredFiles() {
        const now = Date.now();
        let cleanedCount = 0;
        for (const [fileId, metadata] of this.fileRegistry.entries()) {
            const fileAge = now - metadata.uploadedAt.getTime();
            if (fileAge > this.maxFileAgeMs) {
                try {
                    if (fs.existsSync(metadata.path)) {
                        fs.unlinkSync(metadata.path);
                    }
                    this.fileRegistry.delete(fileId);
                    cleanedCount++;
                }
                catch (error) {
                    console.error(`Failed to cleanup file ${fileId}:`, error);
                }
            }
        }
        return cleanedCount;
    }
    /**
     * Gets the count of registered files
     */
    getFileCount() {
        return this.fileRegistry.size;
    }
    /**
     * Clears all files (for testing or shutdown)
     */
    async clearAll() {
        for (const [fileId] of this.fileRegistry.entries()) {
            await this.deleteFile(fileId);
        }
    }
}
// Singleton instance
let tempFileManagerInstance = null;
/**
 * Gets the singleton TempFileManager instance
 */
export function getTempFileManager() {
    if (!tempFileManagerInstance) {
        tempFileManagerInstance = new TempFileManager();
        tempFileManagerInstance.startCleanupTimer();
    }
    return tempFileManagerInstance;
}
/**
 * Resets the singleton instance (useful for testing)
 */
export function resetTempFileManager() {
    if (tempFileManagerInstance) {
        tempFileManagerInstance.stopCleanupTimer();
        tempFileManagerInstance = null;
    }
}
//# sourceMappingURL=file-upload.service.js.map