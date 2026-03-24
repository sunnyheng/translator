/**
 * Document parsing result interface
 */
export interface DocumentParseResult {
    success: boolean;
    text: string;
    pageCount?: number;
    error?: string;
    errorCode?: DocumentParseErrorCode;
}
/**
 * Error codes for document parsing
 */
export type DocumentParseErrorCode = 'FILE_NOT_FOUND' | 'UNSUPPORTED_FORMAT' | 'PARSE_ERROR' | 'EMPTY_DOCUMENT' | 'CORRUPTED_FILE';
/**
 * Supported document formats
 */
export type SupportedFormat = '.pdf' | '.docx' | '.txt' | '.rtf';
/**
 * Document parser interface
 */
export interface DocumentParser {
    parse(filePath: string): Promise<DocumentParseResult>;
    supports(extension: string): boolean;
}
/**
 * PDF Document Parser
 * Uses pdf-parse library to extract text from PDF files
 */
export declare class PDFParser implements DocumentParser {
    supports(extension: string): boolean;
    parse(filePath: string): Promise<DocumentParseResult>;
}
/**
 * DOCX Document Parser
 * Uses mammoth library to extract text from DOCX files
 */
export declare class DOCXParser implements DocumentParser {
    supports(extension: string): boolean;
    parse(filePath: string): Promise<DocumentParseResult>;
}
/**
 * TXT Document Parser
 * Simple text file reader with encoding detection
 */
export declare class TXTParser implements DocumentParser {
    supports(extension: string): boolean;
    parse(filePath: string): Promise<DocumentParseResult>;
}
/**
 * RTF Document Parser
 * Parses Rich Text Format files by stripping RTF control codes
 */
export declare class RTFParser implements DocumentParser {
    supports(extension: string): boolean;
    parse(filePath: string): Promise<DocumentParseResult>;
    /**
     * Strips RTF control codes and extracts plain text
     */
    private stripRTF;
}
/**
 * Unified Document Parser Service
 * Provides a single interface for parsing all supported document formats
 */
export declare class DocumentParserService {
    private parsers;
    constructor();
    /**
     * Gets the appropriate parser for a file
     */
    private getParser;
    /**
     * Checks if a file format is supported
     */
    isSupported(filePath: string): boolean;
    /**
     * Parses a document and extracts text
     */
    parse(filePath: string): Promise<DocumentParseResult>;
    /**
     * Gets the list of supported extensions
     */
    getSupportedExtensions(): string[];
}
/**
 * Gets the singleton DocumentParserService instance
 */
export declare function getDocumentParserService(): DocumentParserService;
/**
 * Resets the singleton instance (useful for testing)
 */
export declare function resetDocumentParserService(): void;
//# sourceMappingURL=document-parser.service.d.ts.map