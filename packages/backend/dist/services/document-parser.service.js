import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
/**
 * PDF Document Parser
 * Uses pdf-parse library to extract text from PDF files
 */
export class PDFParser {
    supports(extension) {
        return extension.toLowerCase() === '.pdf';
    }
    async parse(filePath) {
        try {
            if (!fs.existsSync(filePath)) {
                return {
                    success: false,
                    text: '',
                    error: 'File not found',
                    errorCode: 'FILE_NOT_FOUND',
                };
            }
            const dataBuffer = fs.readFileSync(filePath);
            const data = await pdfParse(dataBuffer);
            const text = data.text.trim();
            if (!text) {
                return {
                    success: false,
                    text: '',
                    error: 'PDF document appears to be empty or contains only images',
                    errorCode: 'EMPTY_DOCUMENT',
                };
            }
            return {
                success: true,
                text,
                pageCount: data.numpages,
            };
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            // Check for common PDF parsing errors
            if (errorMessage.includes('Invalid PDF') || errorMessage.includes('bad XRef')) {
                return {
                    success: false,
                    text: '',
                    error: 'PDF file appears to be corrupted or invalid',
                    errorCode: 'CORRUPTED_FILE',
                };
            }
            return {
                success: false,
                text: '',
                error: `Failed to parse PDF: ${errorMessage}`,
                errorCode: 'PARSE_ERROR',
            };
        }
    }
}
/**
 * DOCX Document Parser
 * Uses mammoth library to extract text from DOCX files
 */
export class DOCXParser {
    supports(extension) {
        return extension.toLowerCase() === '.docx';
    }
    async parse(filePath) {
        try {
            if (!fs.existsSync(filePath)) {
                return {
                    success: false,
                    text: '',
                    error: 'File not found',
                    errorCode: 'FILE_NOT_FOUND',
                };
            }
            const result = await mammoth.extractRawText({ path: filePath });
            const text = result.value.trim();
            if (!text) {
                return {
                    success: false,
                    text: '',
                    error: 'DOCX document appears to be empty',
                    errorCode: 'EMPTY_DOCUMENT',
                };
            }
            return {
                success: true,
                text,
            };
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            // Check for common DOCX parsing errors
            if (errorMessage.includes('Could not find') || errorMessage.includes('not a valid')) {
                return {
                    success: false,
                    text: '',
                    error: 'DOCX file appears to be corrupted or invalid',
                    errorCode: 'CORRUPTED_FILE',
                };
            }
            return {
                success: false,
                text: '',
                error: `Failed to parse DOCX: ${errorMessage}`,
                errorCode: 'PARSE_ERROR',
            };
        }
    }
}
/**
 * TXT Document Parser
 * Simple text file reader with encoding detection
 */
export class TXTParser {
    supports(extension) {
        return extension.toLowerCase() === '.txt';
    }
    async parse(filePath) {
        try {
            if (!fs.existsSync(filePath)) {
                return {
                    success: false,
                    text: '',
                    error: 'File not found',
                    errorCode: 'FILE_NOT_FOUND',
                };
            }
            // Read file with UTF-8 encoding (most common)
            const text = fs.readFileSync(filePath, 'utf-8').trim();
            if (!text) {
                return {
                    success: false,
                    text: '',
                    error: 'Text file appears to be empty',
                    errorCode: 'EMPTY_DOCUMENT',
                };
            }
            return {
                success: true,
                text,
            };
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            return {
                success: false,
                text: '',
                error: `Failed to read text file: ${errorMessage}`,
                errorCode: 'PARSE_ERROR',
            };
        }
    }
}
/**
 * RTF Document Parser
 * Parses Rich Text Format files by stripping RTF control codes
 */
export class RTFParser {
    supports(extension) {
        return extension.toLowerCase() === '.rtf';
    }
    async parse(filePath) {
        try {
            if (!fs.existsSync(filePath)) {
                return {
                    success: false,
                    text: '',
                    error: 'File not found',
                    errorCode: 'FILE_NOT_FOUND',
                };
            }
            const rtfContent = fs.readFileSync(filePath, 'utf-8');
            // Validate RTF format
            if (!rtfContent.startsWith('{\\rtf')) {
                return {
                    success: false,
                    text: '',
                    error: 'File does not appear to be a valid RTF document',
                    errorCode: 'CORRUPTED_FILE',
                };
            }
            const text = this.stripRTF(rtfContent).trim();
            if (!text) {
                return {
                    success: false,
                    text: '',
                    error: 'RTF document appears to be empty',
                    errorCode: 'EMPTY_DOCUMENT',
                };
            }
            return {
                success: true,
                text,
            };
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            return {
                success: false,
                text: '',
                error: `Failed to parse RTF: ${errorMessage}`,
                errorCode: 'PARSE_ERROR',
            };
        }
    }
    /**
     * Strips RTF control codes and extracts plain text
     */
    stripRTF(rtf) {
        // Remove RTF header and footer
        let text = rtf;
        // Handle Unicode characters (\uN?)
        text = text.replace(/\\u(\d+)\?/g, (_match, code) => {
            return String.fromCharCode(parseInt(code, 10));
        });
        // Handle special characters (hex encoded)
        text = text.replace(/\\'([0-9a-fA-F]{2})/g, (_match, hex) => {
            return String.fromCharCode(parseInt(hex, 16));
        });
        // Remove RTF groups (nested braces with control words)
        // This is a simplified approach - handles most common cases
        let depth = 0;
        let result = '';
        let i = 0;
        let skipGroup = false;
        while (i < text.length) {
            const char = text[i];
            if (char === '{') {
                depth++;
                // Check if this is a group we should skip (like \fonttbl, \colortbl, etc.)
                const nextChars = text.substring(i + 1, i + 20);
                if (nextChars.match(/^\\(fonttbl|colortbl|stylesheet|info|pict|object|header|footer)/)) {
                    skipGroup = true;
                }
                i++;
                continue;
            }
            if (char === '}') {
                depth--;
                if (depth === 0) {
                    skipGroup = false;
                }
                i++;
                continue;
            }
            if (skipGroup && depth > 0) {
                i++;
                continue;
            }
            if (char === '\\') {
                // Handle control words
                const controlMatch = text.substring(i).match(/^\\([a-z]+)(-?\d+)?\s?/);
                if (controlMatch) {
                    const controlWord = controlMatch[1];
                    // Handle paragraph and line breaks
                    if (controlWord === 'par' || controlWord === 'line') {
                        result += '\n';
                    }
                    else if (controlWord === 'tab') {
                        result += '\t';
                    }
                    // Skip other control words
                    i += controlMatch[0].length;
                    continue;
                }
                // Handle escaped characters
                if (i + 1 < text.length) {
                    const nextChar = text[i + 1];
                    if (nextChar === '\\' || nextChar === '{' || nextChar === '}') {
                        result += nextChar;
                        i += 2;
                        continue;
                    }
                }
                i++;
                continue;
            }
            // Regular character
            if (depth <= 1) {
                result += char;
            }
            i++;
        }
        // Clean up multiple newlines and spaces
        result = result.replace(/\n{3,}/g, '\n\n');
        result = result.replace(/[ \t]+/g, ' ');
        result = result.replace(/\n /g, '\n');
        result = result.replace(/ \n/g, '\n');
        return result;
    }
}
/**
 * Unified Document Parser Service
 * Provides a single interface for parsing all supported document formats
 */
export class DocumentParserService {
    parsers;
    constructor() {
        this.parsers = [
            new PDFParser(),
            new DOCXParser(),
            new TXTParser(),
            new RTFParser(),
        ];
    }
    /**
     * Gets the appropriate parser for a file
     */
    getParser(filePath) {
        const ext = path.extname(filePath).toLowerCase();
        return this.parsers.find(parser => parser.supports(ext)) || null;
    }
    /**
     * Checks if a file format is supported
     */
    isSupported(filePath) {
        return this.getParser(filePath) !== null;
    }
    /**
     * Parses a document and extracts text
     */
    async parse(filePath) {
        const parser = this.getParser(filePath);
        if (!parser) {
            const ext = path.extname(filePath);
            return {
                success: false,
                text: '',
                error: `Unsupported file format: ${ext}`,
                errorCode: 'UNSUPPORTED_FORMAT',
            };
        }
        return parser.parse(filePath);
    }
    /**
     * Gets the list of supported extensions
     */
    getSupportedExtensions() {
        return ['.pdf', '.docx', '.txt', '.rtf'];
    }
}
// Singleton instance
let documentParserServiceInstance = null;
/**
 * Gets the singleton DocumentParserService instance
 */
export function getDocumentParserService() {
    if (!documentParserServiceInstance) {
        documentParserServiceInstance = new DocumentParserService();
    }
    return documentParserServiceInstance;
}
/**
 * Resets the singleton instance (useful for testing)
 */
export function resetDocumentParserService() {
    documentParserServiceInstance = null;
}
//# sourceMappingURL=document-parser.service.js.map