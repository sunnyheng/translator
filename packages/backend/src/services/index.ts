export {
  AWSConfigService,
  getAWSConfigService,
  resetAWSConfigService,
  loadAWSConfigFromEnv,
  validateAWSConfig,
  createBedrockClient,
  testAWSConnection,
  isBedrockSupportedRegion,
  getSuggestedRegions,
  BEDROCK_SUPPORTED_REGIONS,
  type AWSConfig,
  type AWSConfigValidationResult,
  type AWSConnectionTestResult,
  type BedrockSupportedRegion,
} from './aws-config.service';

export {
  uploadMiddleware,
  TempFileManager,
  getTempFileManager,
  resetTempFileManager,
  validateFile,
  isValidFileExtension,
  isValidMimeType,
  isValidFileSize,
  mimeTypeMatchesExtension,
  generateFileId,
  getTempUploadDir,
  ensureTempUploadDir,
  type FileValidationResult,
  type FileValidationErrorCode,
  type UploadedFileMetadata,
} from './file-upload.service';

export {
  DocumentParserService,
  getDocumentParserService,
  resetDocumentParserService,
  PDFParser,
  DOCXParser,
  TXTParser,
  RTFParser,
  type DocumentParseResult,
  type DocumentParseErrorCode,
  type SupportedFormat,
  type DocumentParser,
} from './document-parser.service';

export {
  LanguageService,
  getLanguageService,
  resetLanguageService,
  type LanguageValidationResult,
  type LanguageSelectionState,
} from './language.service';

export {
  BedrockModelService,
  getBedrockModelService,
  resetBedrockModelService,
  getModelConfig,
  getAvailableModelIds,
  isValidModelId,
  getDefaultModelConfig,
  getModelInfo,
  getAllModelsInfo,
  checkModelAvailability,
  MODEL_CONFIGS,
  DEFAULT_MODEL_ID,
  type BedrockModelConfig,
  type ModelAvailabilityResult,
  type ModelInfo,
} from './bedrock-model.service';

export {
  TranslationService,
  getTranslationService,
  resetTranslationService,
  translate,
  validateTranslationInput,
  buildTranslationPrompt,
  getLanguageName,
  type TranslationInput,
  type TranslationOutput,
  type TranslationErrorCode,
} from './translation.service';

export {
  ErrorHandlerService,
  getErrorHandlerService,
  resetErrorHandlerService,
  classifyBedrockError,
  classifyFileError,
  classifyNetworkError,
  type ErrorClassification,
} from './error-handler.service';

export {
  ConfigService,
  getConfigService,
  resetConfigService,
  loadConfigFromEnv,
  validateConfig,
  type Environment,
  type ServerConfig,
  type AWSConfigOptions,
  type FileUploadConfig,
  type LoggingConfig,
  type AppConfig,
  type ConfigValidationResult,
} from './config.service';

export {
  LoggerService,
  getLoggerService,
  createLogger,
  resetLoggerService,
  type LogLevel,
  type LogEntry,
  type PerformanceMetric,
  type ErrorTrackingEntry,
} from './logger.service';

export {
  MonitoringService,
  getMonitoringService,
  resetMonitoringService,
  requestMonitoringMiddleware,
  type HealthStatus,
  type ComponentHealth,
  type SystemHealth,
  type RequestMetrics,
} from './monitoring.service';
