/**
 * Configuration Service
 * Manages application configuration, environment variables, and validation
 * Requirements: 6.1, 6.3
 */
/**
 * Application environment types
 */
export type Environment = 'development' | 'production' | 'test';
/**
 * Server configuration interface
 */
export interface ServerConfig {
    port: number;
    host: string;
    corsOrigins: string[];
}
/**
 * AWS configuration interface
 */
export interface AWSConfigOptions {
    accessKeyId: string;
    secretAccessKey: string;
    region: string;
    sessionToken?: string;
}
/**
 * File upload configuration interface
 */
export interface FileUploadConfig {
    maxFileSize: number;
    uploadDir: string;
    allowedFormats: string[];
    tempFileRetentionMs: number;
}
/**
 * Logging configuration interface
 */
export interface LoggingConfig {
    level: 'debug' | 'info' | 'warn' | 'error';
    format: 'json' | 'text';
    includeTimestamp: boolean;
}
/**
 * Complete application configuration
 */
export interface AppConfig {
    environment: Environment;
    server: ServerConfig;
    aws: AWSConfigOptions | null;
    fileUpload: FileUploadConfig;
    logging: LoggingConfig;
}
/**
 * Configuration validation result
 */
export interface ConfigValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
}
/**
 * Loads configuration from environment variables
 */
export declare function loadConfigFromEnv(): AppConfig;
/**
 * Validates the application configuration
 */
export declare function validateConfig(config: AppConfig): ConfigValidationResult;
/**
 * Configuration Service class
 * Singleton that manages application configuration
 */
export declare class ConfigService {
    private config;
    private validationResult;
    constructor();
    /**
     * Initializes and validates the configuration
     */
    initialize(): ConfigValidationResult;
    /**
     * Gets the complete configuration
     */
    getConfig(): AppConfig;
    /**
     * Gets server configuration
     */
    getServerConfig(): ServerConfig;
    /**
     * Gets AWS configuration
     */
    getAWSConfig(): AWSConfigOptions | null;
    /**
     * Gets file upload configuration
     */
    getFileUploadConfig(): FileUploadConfig;
    /**
     * Gets logging configuration
     */
    getLoggingConfig(): LoggingConfig;
    /**
     * Gets the current environment
     */
    getEnvironment(): Environment;
    /**
     * Checks if running in production
     */
    isProduction(): boolean;
    /**
     * Checks if running in development
     */
    isDevelopment(): boolean;
    /**
     * Gets the last validation result
     */
    getValidationResult(): ConfigValidationResult | null;
    /**
     * Gets a safe configuration summary (without sensitive data)
     */
    getConfigSummary(): Record<string, unknown>;
}
/**
 * Gets the singleton configuration service instance
 */
export declare function getConfigService(): ConfigService;
/**
 * Resets the singleton instance (useful for testing)
 */
export declare function resetConfigService(): void;
//# sourceMappingURL=config.service.d.ts.map