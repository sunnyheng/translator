/**
 * Configuration Service
 * Manages application configuration, environment variables, and validation
 * Requirements: 6.1, 6.3
 */

import { BEDROCK_SUPPORTED_REGIONS, type BedrockSupportedRegion } from './aws-config.service';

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
 * Default configuration values
 */
const DEFAULT_CONFIG: Omit<AppConfig, 'aws'> & { aws: null } = {
  environment: 'development',
  server: {
    port: 3001,
    host: '0.0.0.0',
    corsOrigins: ['http://localhost:5173', 'http://localhost:3000'],
  },
  aws: null,
  fileUpload: {
    maxFileSize: 10 * 1024 * 1024, // 10MB
    uploadDir: './uploads',
    allowedFormats: ['.pdf', '.docx', '.txt', '.rtf'],
    tempFileRetentionMs: 30 * 60 * 1000, // 30 minutes
  },
  logging: {
    level: 'info',
    format: 'text',
    includeTimestamp: true,
  },
};

/**
 * Parses a boolean from environment variable
 */
function parseBoolean(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined) return defaultValue;
  return value.toLowerCase() === 'true' || value === '1';
}

/**
 * Parses an integer from environment variable
 */
function parseInt(value: string | undefined, defaultValue: number): number {
  if (value === undefined) return defaultValue;
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? defaultValue : parsed;
}

/**
 * Parses a comma-separated list from environment variable
 */
function parseList(value: string | undefined, defaultValue: string[]): string[] {
  if (value === undefined || value.trim() === '') return defaultValue;
  return value.split(',').map(item => item.trim()).filter(item => item.length > 0);
}

/**
 * Loads configuration from environment variables
 */
export function loadConfigFromEnv(): AppConfig {
  const environment = (process.env.NODE_ENV || 'development') as Environment;
  
  // Server configuration
  const server: ServerConfig = {
    port: parseInt(process.env.PORT, DEFAULT_CONFIG.server.port),
    host: process.env.HOST || DEFAULT_CONFIG.server.host,
    corsOrigins: parseList(process.env.CORS_ORIGINS, DEFAULT_CONFIG.server.corsOrigins),
  };

  // AWS configuration (only if credentials are provided)
  let aws: AWSConfigOptions | null = null;
  if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
    aws = {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      region: process.env.AWS_REGION || 'us-east-1',
      sessionToken: process.env.AWS_SESSION_TOKEN,
    };
  }

  // File upload configuration
  const fileUpload: FileUploadConfig = {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE, DEFAULT_CONFIG.fileUpload.maxFileSize),
    uploadDir: process.env.UPLOAD_DIR || DEFAULT_CONFIG.fileUpload.uploadDir,
    allowedFormats: parseList(process.env.ALLOWED_FORMATS, DEFAULT_CONFIG.fileUpload.allowedFormats),
    tempFileRetentionMs: parseInt(
      process.env.TEMP_FILE_RETENTION_MS, 
      DEFAULT_CONFIG.fileUpload.tempFileRetentionMs
    ),
  };

  // Logging configuration
  const logging: LoggingConfig = {
    level: (process.env.LOG_LEVEL || DEFAULT_CONFIG.logging.level) as LoggingConfig['level'],
    format: (process.env.LOG_FORMAT || DEFAULT_CONFIG.logging.format) as LoggingConfig['format'],
    includeTimestamp: parseBoolean(process.env.LOG_TIMESTAMP, DEFAULT_CONFIG.logging.includeTimestamp),
  };

  return {
    environment,
    server,
    aws,
    fileUpload,
    logging,
  };
}

/**
 * Validates the application configuration
 */
export function validateConfig(config: AppConfig): ConfigValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Validate server configuration
  if (config.server.port < 1 || config.server.port > 65535) {
    errors.push(`Invalid port number: ${config.server.port}. Must be between 1 and 65535.`);
  }

  if (config.server.corsOrigins.length === 0) {
    warnings.push('No CORS origins configured. API will reject cross-origin requests.');
  }

  // Validate AWS configuration
  if (!config.aws) {
    warnings.push('AWS credentials not configured. Translation features will be unavailable.');
  } else {
    if (!config.aws.accessKeyId || config.aws.accessKeyId.length < 16) {
      errors.push('Invalid AWS_ACCESS_KEY_ID. Must be at least 16 characters.');
    }

    if (!config.aws.secretAccessKey || config.aws.secretAccessKey.length < 16) {
      errors.push('Invalid AWS_SECRET_ACCESS_KEY. Must be at least 16 characters.');
    }

    if (!BEDROCK_SUPPORTED_REGIONS.includes(config.aws.region as BedrockSupportedRegion)) {
      errors.push(
        `AWS region '${config.aws.region}' does not support Bedrock. ` +
        `Supported regions: ${BEDROCK_SUPPORTED_REGIONS.join(', ')}`
      );
    }
  }

  // Validate file upload configuration
  if (config.fileUpload.maxFileSize < 1024) {
    warnings.push('Max file size is very small (< 1KB). This may prevent most uploads.');
  }

  if (config.fileUpload.maxFileSize > 100 * 1024 * 1024) {
    warnings.push('Max file size is very large (> 100MB). This may cause memory issues.');
  }

  if (config.fileUpload.allowedFormats.length === 0) {
    errors.push('No allowed file formats configured. File uploads will be rejected.');
  }

  // Validate logging configuration
  const validLogLevels = ['debug', 'info', 'warn', 'error'];
  if (!validLogLevels.includes(config.logging.level)) {
    errors.push(`Invalid log level: ${config.logging.level}. Must be one of: ${validLogLevels.join(', ')}`);
  }

  const validLogFormats = ['json', 'text'];
  if (!validLogFormats.includes(config.logging.format)) {
    errors.push(`Invalid log format: ${config.logging.format}. Must be one of: ${validLogFormats.join(', ')}`);
  }

  // Production-specific validations
  if (config.environment === 'production') {
    if (!config.aws) {
      errors.push('AWS credentials are required in production environment.');
    }

    if (config.server.corsOrigins.includes('*')) {
      warnings.push('Using wildcard CORS origin in production is not recommended.');
    }

    if (config.logging.level === 'debug') {
      warnings.push('Debug logging in production may impact performance and expose sensitive data.');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Configuration Service class
 * Singleton that manages application configuration
 */
export class ConfigService {
  private config: AppConfig;
  private validationResult: ConfigValidationResult | null = null;

  constructor() {
    this.config = loadConfigFromEnv();
  }

  /**
   * Initializes and validates the configuration
   */
  initialize(): ConfigValidationResult {
    this.validationResult = validateConfig(this.config);
    return this.validationResult;
  }

  /**
   * Gets the complete configuration
   */
  getConfig(): AppConfig {
    return this.config;
  }

  /**
   * Gets server configuration
   */
  getServerConfig(): ServerConfig {
    return this.config.server;
  }

  /**
   * Gets AWS configuration
   */
  getAWSConfig(): AWSConfigOptions | null {
    return this.config.aws;
  }

  /**
   * Gets file upload configuration
   */
  getFileUploadConfig(): FileUploadConfig {
    return this.config.fileUpload;
  }

  /**
   * Gets logging configuration
   */
  getLoggingConfig(): LoggingConfig {
    return this.config.logging;
  }

  /**
   * Gets the current environment
   */
  getEnvironment(): Environment {
    return this.config.environment;
  }

  /**
   * Checks if running in production
   */
  isProduction(): boolean {
    return this.config.environment === 'production';
  }

  /**
   * Checks if running in development
   */
  isDevelopment(): boolean {
    return this.config.environment === 'development';
  }

  /**
   * Gets the last validation result
   */
  getValidationResult(): ConfigValidationResult | null {
    return this.validationResult;
  }

  /**
   * Gets a safe configuration summary (without sensitive data)
   */
  getConfigSummary(): Record<string, unknown> {
    return {
      environment: this.config.environment,
      server: {
        port: this.config.server.port,
        host: this.config.server.host,
        corsOriginsCount: this.config.server.corsOrigins.length,
      },
      aws: {
        configured: !!this.config.aws,
        region: this.config.aws?.region || 'not configured',
      },
      fileUpload: {
        maxFileSize: this.config.fileUpload.maxFileSize,
        uploadDir: this.config.fileUpload.uploadDir,
        allowedFormats: this.config.fileUpload.allowedFormats,
      },
      logging: this.config.logging,
    };
  }
}

// Singleton instance
let configServiceInstance: ConfigService | null = null;

/**
 * Gets the singleton configuration service instance
 */
export function getConfigService(): ConfigService {
  if (!configServiceInstance) {
    configServiceInstance = new ConfigService();
  }
  return configServiceInstance;
}

/**
 * Resets the singleton instance (useful for testing)
 */
export function resetConfigService(): void {
  configServiceInstance = null;
}
