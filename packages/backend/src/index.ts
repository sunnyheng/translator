import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import {
  SUPPORTED_LANGUAGES,
  AVAILABLE_MODELS,
  MAX_FILE_SIZE,
  SUPPORTED_FORMATS,
  type ConfigResponse,
  type HealthResponse,
  type UploadResponse,
  type BatchTranslateRequest,
  type BatchTranslateResponse,
  createErrorResponse,
} from '@document-translator/shared';
import { getAWSConfigService } from './services/aws-config.service';
import { getLanguageService } from './services/language.service';
import { getTranslationService } from './services/translation.service';
import { getErrorHandlerService } from './services/error-handler.service';
import { getConfigService } from './services/config.service';
import { createLogger } from './services/logger.service';
import { getMonitoringService, requestMonitoringMiddleware } from './services/monitoring.service';
import { 
  uploadMiddleware, 
  getTempFileManager, 
  validateFile 
} from './services/file-upload.service';
import { getDocumentParserService } from './services/document-parser.service';

// Load environment variables
dotenv.config();

// Create application logger
const logger = createLogger('Server');

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize configuration service
const configService = getConfigService();
const configValidation = configService.initialize();

// Log configuration status
if (!configValidation.isValid) {
  logger.warn('Configuration errors detected');
  configValidation.errors.forEach(error => logger.error(error));
}
if (configValidation.warnings.length > 0) {
  configValidation.warnings.forEach(warning => logger.warn(warning));
}

// Get server configuration
const serverConfig = configService.getServerConfig();

// Initialize monitoring service
const monitoringService = getMonitoringService();

// Middleware
app.use(cors({
  origin: serverConfig.corsOrigins,
}));
app.use(express.json());

// Request monitoring middleware
app.use(requestMonitoringMiddleware());

// Initialize AWS configuration service
const awsConfigService = getAWSConfigService();

// Initialize Language service
const languageService = getLanguageService();

// Initialize Translation service
const translationService = getTranslationService();

// Initialize Error handler service
const errorHandlerService = getErrorHandlerService();

// Initialize File upload services
const tempFileManager = getTempFileManager();
const documentParserService = getDocumentParserService();

// Health check endpoint
app.get('/api/health', async (_req, res) => {
  const configSummary = awsConfigService.getConfigSummary();
  const systemHealth = await monitoringService.checkHealth();
  
  const response: HealthResponse = {
    status: configSummary.isConfigured ? 'healthy' : 'unhealthy',
    awsConnected: configSummary.isConnected,
    timestamp: new Date().toISOString(),
  };
  
  if (!configSummary.isConfigured) {
    response.error = 'AWS credentials not configured';
  }
  
  res.json(response);
});

// Detailed health check endpoint
app.get('/api/health/detailed', async (_req, res) => {
  const systemHealth = await monitoringService.checkHealth();
  res.json(systemHealth);
});

// Configuration status endpoint
app.get('/api/config/status', (_req, res) => {
  const summary = configService.getConfigSummary();
  const validation = configService.getValidationResult();
  
  res.json({
    ...summary,
    validation: validation ? {
      isValid: validation.isValid,
      errorCount: validation.errors.length,
      warningCount: validation.warnings.length,
    } : null,
  });
});

// Metrics endpoint
app.get('/api/metrics', (_req, res) => {
  const stats = monitoringService.getRequestStats();
  const byEndpoint = monitoringService.getMetricsByEndpoint();
  const errorRate = monitoringService.getErrorRate();
  const uptime = monitoringService.getUptimeFormatted();
  
  res.json({
    uptime,
    errorRate: `${errorRate.toFixed(2)}%`,
    ...stats,
    byEndpoint,
  });
});

// AWS connection test endpoint
app.get('/api/aws/test', async (_req, res) => {
  const result = await awsConfigService.testConnection();
  res.json(result);
});

// AWS configuration status endpoint
app.get('/api/aws/status', (_req, res) => {
  const summary = awsConfigService.getConfigSummary();
  const lastTest = awsConfigService.getLastConnectionTestResult();
  
  res.json({
    ...summary,
    lastConnectionTest: lastTest,
  });
});

// Configuration endpoint
app.get('/api/config', (_req, res) => {
  const response: ConfigResponse = {
    supportedLanguages: SUPPORTED_LANGUAGES,
    availableModels: AVAILABLE_MODELS,
    maxFileSize: MAX_FILE_SIZE,
    supportedFormats: SUPPORTED_FORMATS,
  };
  res.json(response);
});

// File upload endpoint
// Requirements: 1.1, 1.2, 1.3, 1.4, 1.5
app.post('/api/upload', uploadMiddleware.single('file'), async (req, res) => {
  const uploadLogger = createLogger('Upload');
  
  try {
    // Check if file was uploaded
    if (!req.file) {
      res.status(400).json(createErrorResponse('INVALID_FILE_FORMAT', 'No file uploaded'));
      return;
    }

    uploadLogger.info('File upload received', {
      fileName: req.file.originalname,
      size: req.file.size,
      mimeType: req.file.mimetype,
    });

    // Validate file
    const validationResult = validateFile(
      req.file.originalname,
      req.file.mimetype,
      req.file.size
    );

    if (!validationResult.isValid) {
      uploadLogger.warn('File validation failed', {
        fileName: req.file.originalname,
        error: validationResult.error,
      });
      
      // Clean up the uploaded file
      const fs = await import('fs');
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      const errorCode = validationResult.errorCode === 'FILE_TOO_LARGE' 
        ? 'FILE_TOO_LARGE' 
        : 'INVALID_FILE_FORMAT';
      res.status(errorCode === 'FILE_TOO_LARGE' ? 413 : 400).json(
        createErrorResponse(errorCode, validationResult.error)
      );
      return;
    }

    // Register file with temp file manager
    const fileMetadata = tempFileManager.registerFile(req.file);

    // Parse document to extract text
    const endTimer = uploadLogger.startTimer('document_parse');
    const parseResult = await documentParserService.parse(req.file.path);
    const parseDuration = endTimer();

    if (!parseResult.success) {
      uploadLogger.error('Document parsing failed', undefined, {
        fileName: req.file.originalname,
        error: parseResult.error,
      });
      
      // Clean up the uploaded file on parse failure
      await tempFileManager.deleteFile(fileMetadata.id);
      
      res.status(400).json(
        createErrorResponse('FILE_PARSE_ERROR', parseResult.error)
      );
      return;
    }

    uploadLogger.info('File processed successfully', {
      fileId: fileMetadata.id,
      fileName: fileMetadata.originalName,
      textLength: parseResult.text.length,
      parseDuration,
    });

    // Return success response
    const response: UploadResponse = {
      success: true,
      fileId: fileMetadata.id,
      fileName: fileMetadata.originalName,
      fileSize: fileMetadata.size,
      extractedText: parseResult.text,
    };

    res.json(response);
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    uploadLogger.error('File upload error', err);
    
    // Clean up file if it exists
    if (req.file) {
      const fs = await import('fs');
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
    }

    res.status(500).json(
      createErrorResponse('UNKNOWN_ERROR', 'Failed to process uploaded file')
    );
  }
});

// Multer error handling middleware
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err.name === 'MulterError') {
    const multerError = err as { code?: string; message: string };
    if (multerError.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json(createErrorResponse('FILE_TOO_LARGE', 'File size exceeds the maximum limit'));
      return;
    }
    res.status(400).json(createErrorResponse('INVALID_FILE_FORMAT', multerError.message));
    return;
  }
  
  if (err.message && err.message.includes('Unsupported file format')) {
    res.status(400).json(createErrorResponse('INVALID_FILE_FORMAT', err.message));
    return;
  }
  
  next(err);
});

// Language validation endpoint
app.post('/api/languages/validate', (req, res) => {
  const { sourceLanguage, targetLanguage } = req.body;
  const result = languageService.validateLanguageSelection(sourceLanguage, targetLanguage);
  res.json(result);
});

// Get available target languages endpoint
app.get('/api/languages/targets/:sourceLanguage', (req, res) => {
  const { sourceLanguage } = req.params;
  
  if (!languageService.isLanguageSupported(sourceLanguage)) {
    res.status(400).json({
      error: `Source language '${sourceLanguage}' is not supported`,
    });
    return;
  }
  
  const availableTargets = languageService.getAvailableTargetLanguages(sourceLanguage);
  res.json({ availableTargetLanguages: availableTargets });
});

// Translation endpoint
// Requirements: 4.1, 4.4, 5.1, 5.2, 5.3, 5.4, 5.5
app.post('/api/translate', async (req, res) => {
  const { fileId, sourceLanguage, targetLanguage, modelId, text } = req.body;
  const translationLogger = createLogger('Translation');
  const endTimer = translationLogger.startTimer('translation');

  try {
    // Validate required fields
    if (!text) {
      res.status(400).json(createErrorResponse('EMPTY_TEXT'));
      return;
    }

    if (!sourceLanguage || !targetLanguage) {
      res.status(400).json(createErrorResponse('INVALID_LANGUAGE', 'Source and target languages are required'));
      return;
    }

    // Validate language selection
    const languageValidation = languageService.validateLanguageSelection(sourceLanguage, targetLanguage);
    if (!languageValidation.isValid) {
      const errorCode = sourceLanguage === targetLanguage ? 'SAME_LANGUAGE' : 'INVALID_LANGUAGE';
      res.status(400).json(createErrorResponse(errorCode, languageValidation.errors.join(', ')));
      return;
    }

    translationLogger.info('Starting translation', {
      sourceLanguage,
      targetLanguage,
      modelId: modelId || 'nova-lite',
      textLength: text.length,
    });

    // Perform translation
    const result = await translationService.translate({
      text,
      sourceLanguage,
      targetLanguage,
      modelId: modelId || 'nova-lite',
    });

    const duration = endTimer();

    if (result.success) {
      translationLogger.info('Translation completed', {
        modelUsed: result.modelUsed,
        processingTime: result.processingTime,
        duration,
      });
      
      res.json({
        success: true,
        translatedText: result.translatedText,
        sourceText: text,
        modelUsed: result.modelUsed,
        processingTime: result.processingTime,
      });
    } else {
      translationLogger.error('Translation failed', undefined, {
        errorCode: result.errorCode,
        error: result.error,
      });
      
      // Map error code to HTTP status
      const statusCode = getHttpStatusForErrorCode(result.errorCode);
      res.status(statusCode).json(createErrorResponse(
        result.errorCode || 'UNKNOWN_ERROR',
        result.error
      ));
    }
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    translationLogger.error('Translation error', err);
    
    const errorResponse = errorHandlerService.handleBedrockError(err);
    const statusCode = getHttpStatusForErrorCode(errorResponse.error.code);
    res.status(statusCode).json(errorResponse);
  }
});

// Batch translation endpoint
app.post('/api/translate/batch', async (req, res) => {
  const { files, sourceLanguage, targetLanguage, modelId } = req.body as BatchTranslateRequest;
  const batchLogger = createLogger('BatchTranslation');

  if (!files || files.length === 0) {
    res.status(400).json(createErrorResponse('EMPTY_TEXT', 'No files provided for batch translation'));
    return;
  }

  if (!sourceLanguage || !targetLanguage) {
    res.status(400).json(createErrorResponse('INVALID_LANGUAGE', 'Source and target languages are required'));
    return;
  }

  const languageValidation = languageService.validateLanguageSelection(sourceLanguage, targetLanguage);
  if (!languageValidation.isValid) {
    const errorCode = sourceLanguage === targetLanguage ? 'SAME_LANGUAGE' : 'INVALID_LANGUAGE';
    res.status(400).json(createErrorResponse(errorCode, languageValidation.errors.join(', ')));
    return;
  }

  batchLogger.info('Starting batch translation', {
    fileCount: files.length,
    sourceLanguage,
    targetLanguage,
    modelId: modelId || 'nova-lite',
  });

  const startTime = Date.now();
  const results: BatchTranslateResponse['results'] = [];

  for (const file of files) {
    const fileStartTime = Date.now();
    try {
      const result = await translationService.translate({
        text: file.text,
        sourceLanguage,
        targetLanguage,
        modelId: modelId || 'nova-lite',
      });

      if (result.success) {
        results.push({
          fileId: file.fileId,
          fileName: file.fileName,
          sourceText: file.text,
          translatedText: result.translatedText,
          modelUsed: result.modelUsed,
          processingTime: result.processingTime,
          success: true,
        });
      } else {
        results.push({
          fileId: file.fileId,
          fileName: file.fileName,
          sourceText: file.text,
          translatedText: '',
          modelUsed: modelId || 'nova-lite',
          processingTime: Date.now() - fileStartTime,
          success: false,
          error: result.error,
        });
      }
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      results.push({
        fileId: file.fileId,
        fileName: file.fileName,
        sourceText: file.text,
        translatedText: '',
        modelUsed: modelId || 'nova-lite',
        processingTime: Date.now() - fileStartTime,
        success: false,
        error: err.message,
      });
    }
  }

  const response: BatchTranslateResponse = {
    success: results.some(r => r.success),
    results,
    totalProcessingTime: Date.now() - startTime,
  };

  batchLogger.info('Batch translation completed', {
    totalFiles: files.length,
    successCount: results.filter(r => r.success).length,
    totalProcessingTime: response.totalProcessingTime,
  });

  res.json(response);
});

/**
 * Maps error codes to HTTP status codes
 */
function getHttpStatusForErrorCode(errorCode?: string): number {
  switch (errorCode) {
    case 'INVALID_MODEL':
    case 'INVALID_LANGUAGE':
    case 'SAME_LANGUAGE':
    case 'EMPTY_TEXT':
    case 'INVALID_FILE_FORMAT':
    case 'FILE_PARSE_ERROR':
      return 400;
    case 'FILE_TOO_LARGE':
      return 413;
    case 'AUTHENTICATION_ERROR':
      return 401;
    case 'ACCESS_DENIED':
      return 403;
    case 'MODEL_NOT_AVAILABLE':
      return 404;
    case 'RATE_LIMIT':
      return 429;
    case 'SERVICE_UNAVAILABLE':
    case 'AWS_NOT_CONFIGURED':
      return 503;
    case 'TIMEOUT_ERROR':
      return 504;
    case 'NETWORK_ERROR':
    case 'API_ERROR':
    case 'UNKNOWN_ERROR':
    default:
      return 500;
  }
}

// Initialize and start server
async function startServer() {
  logger.info(`Starting Document Translator API`, { 
    environment: configService.getEnvironment(),
  });
  logger.debug('Configuration summary', configService.getConfigSummary());
  
  // Register health checks
  monitoringService.registerHealthCheck('aws', async () => {
    const summary = awsConfigService.getConfigSummary();
    return {
      name: 'aws',
      status: summary.isConnected ? 'healthy' : (summary.isConfigured ? 'degraded' : 'unhealthy'),
      message: summary.isConnected ? 'Connected' : (summary.isConfigured ? 'Configured but not connected' : 'Not configured'),
      lastCheck: new Date().toISOString(),
    };
  });
  
  // Initialize AWS configuration
  logger.info('Initializing AWS configuration...');
  const validationResult = await awsConfigService.initialize();
  
  if (!validationResult.isValid) {
    logger.warn('AWS configuration issues detected');
    validationResult.errors.forEach(error => logger.warn(error));
    logger.warn('Translation features will be unavailable until AWS is properly configured.');
  } else {
    logger.info('AWS configuration loaded successfully');
    
    // Test AWS connection on startup
    logger.info('Testing AWS Bedrock connection...');
    const connectionResult = await awsConfigService.testConnection();
    
    if (connectionResult.success) {
      logger.info('AWS Bedrock connected successfully', {
        region: connectionResult.region,
        latencyMs: connectionResult.latencyMs,
      });
    } else {
      logger.warn('AWS Bedrock connection test failed', {
        message: connectionResult.message,
        error: connectionResult.error,
      });
    }
  }
  
  // Start the server
  const port = serverConfig.port;
  const host = serverConfig.host;
  
  app.listen(port, host, () => {
    logger.info(`Document Translator API server running`, { host, port });
  });
}

startServer().catch(error => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

export default app;
