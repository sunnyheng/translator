import {
  BedrockRuntimeClient,
  InvokeModelCommand,
} from '@aws-sdk/client-bedrock-runtime';

/**
 * AWS regions that support Bedrock service
 */
export const BEDROCK_SUPPORTED_REGIONS = [
  'us-east-1',
  'us-west-2',
  'eu-west-1',
  'eu-west-3',
  'ap-southeast-1',
  'ap-northeast-1',
  'ap-south-1',
] as const;

export type BedrockSupportedRegion = (typeof BEDROCK_SUPPORTED_REGIONS)[number];

/**
 * AWS configuration interface
 */
export interface AWSConfig {
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
}

/**
 * AWS configuration validation result
 */
export interface AWSConfigValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * AWS connection test result
 */
export interface AWSConnectionTestResult {
  success: boolean;
  message: string;
  region: string;
  latencyMs?: number;
  error?: string;
}

/**
 * Validates if a region supports AWS Bedrock
 */
export function isBedrockSupportedRegion(region: string): region is BedrockSupportedRegion {
  return BEDROCK_SUPPORTED_REGIONS.includes(region as BedrockSupportedRegion);
}

/**
 * Gets suggested alternative regions when the configured region doesn't support Bedrock
 */
export function getSuggestedRegions(currentRegion: string): string[] {
  if (isBedrockSupportedRegion(currentRegion)) {
    return [];
  }
  // Return the most commonly used Bedrock regions as suggestions
  return ['us-east-1', 'us-west-2', 'eu-west-1'];
}

/**
 * Loads AWS configuration from environment variables
 */
export function loadAWSConfigFromEnv(): AWSConfig | null {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const region = process.env.AWS_REGION || 'us-east-1';

  if (!accessKeyId || !secretAccessKey) {
    return null;
  }

  return {
    accessKeyId,
    secretAccessKey,
    region,
  };
}


/**
 * Validates AWS configuration
 * Checks for required fields, credential format, and region support
 */
export function validateAWSConfig(config: AWSConfig | null): AWSConfigValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!config) {
    errors.push('AWS configuration is missing. Please set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY environment variables.');
    return { isValid: false, errors, warnings };
  }

  // Validate access key ID format (starts with AKIA for IAM users or ASIA for temporary credentials)
  if (!config.accessKeyId) {
    errors.push('AWS_ACCESS_KEY_ID is required');
  } else if (config.accessKeyId.length < 16 || config.accessKeyId.length > 128) {
    errors.push('AWS_ACCESS_KEY_ID appears to be invalid (incorrect length)');
  }

  // Validate secret access key
  if (!config.secretAccessKey) {
    errors.push('AWS_SECRET_ACCESS_KEY is required');
  } else if (config.secretAccessKey.length < 16) {
    errors.push('AWS_SECRET_ACCESS_KEY appears to be invalid (too short)');
  }

  // Validate region
  if (!config.region) {
    errors.push('AWS_REGION is required');
  } else if (!isBedrockSupportedRegion(config.region)) {
    const suggestions = getSuggestedRegions(config.region);
    errors.push(
      `Region '${config.region}' does not support AWS Bedrock. ` +
      `Suggested alternatives: ${suggestions.join(', ')}`
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Creates a Bedrock Runtime client with the provided configuration
 */
export function createBedrockClient(config: AWSConfig): BedrockRuntimeClient {
  return new BedrockRuntimeClient({
    region: config.region,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
}

/**
 * Tests AWS connection by making a lightweight API call
 * Uses a minimal invoke to verify credentials and connectivity
 */
export async function testAWSConnection(config: AWSConfig): Promise<AWSConnectionTestResult> {
  const startTime = Date.now();

  try {
    const client = createBedrockClient(config);
    
    // Use a minimal request to test connectivity
    // Nova models use a different message format than Claude
    const command = new InvokeModelCommand({
      modelId: 'us.amazon.nova-lite-v1:0',
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({
        messages: [
          {
            role: 'user',
            content: [{ text: 'Hi' }],
          },
        ],
        inferenceConfig: {
          maxTokens: 1,
          temperature: 0,
        },
      }),
    });

    await client.send(command);
    const latencyMs = Date.now() - startTime;

    return {
      success: true,
      message: 'AWS Bedrock connection successful',
      region: config.region,
      latencyMs,
    };
  } catch (error) {
    const latencyMs = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    // Categorize the error for better user feedback
    let userMessage = 'AWS connection failed';
    
    if (errorMessage.includes('UnrecognizedClientException') || 
        errorMessage.includes('InvalidSignatureException')) {
      userMessage = 'AWS authentication failed. Please check your credentials.';
    } else if (errorMessage.includes('AccessDeniedException')) {
      userMessage = 'AWS access denied. Please check IAM permissions for Bedrock.';
    } else if (errorMessage.includes('ResourceNotFoundException')) {
      userMessage = 'Model not found. The selected model may not be available in this region.';
    } else if (errorMessage.includes('ThrottlingException')) {
      userMessage = 'AWS rate limit exceeded. Please try again later.';
    } else if (errorMessage.includes('ENOTFOUND') || errorMessage.includes('ETIMEDOUT')) {
      userMessage = 'Network error. Please check your internet connection.';
    }

    return {
      success: false,
      message: userMessage,
      region: config.region,
      latencyMs,
      error: errorMessage,
    };
  }
}


/**
 * AWS Configuration Service class
 * Manages AWS configuration, validation, and connection testing
 */
export class AWSConfigService {
  private config: AWSConfig | null = null;
  private client: BedrockRuntimeClient | null = null;
  private isInitialized = false;
  private lastConnectionTest: AWSConnectionTestResult | null = null;

  /**
   * Initializes the AWS configuration service
   * Loads configuration from environment variables and validates it
   */
  async initialize(): Promise<AWSConfigValidationResult> {
    this.config = loadAWSConfigFromEnv();
    const validationResult = validateAWSConfig(this.config);

    if (validationResult.isValid && this.config) {
      this.client = createBedrockClient(this.config);
      this.isInitialized = true;
    }

    return validationResult;
  }

  /**
   * Tests the AWS connection
   * Should be called after initialization to verify connectivity
   */
  async testConnection(): Promise<AWSConnectionTestResult> {
    if (!this.config) {
      return {
        success: false,
        message: 'AWS configuration not loaded. Please configure AWS credentials.',
        region: 'unknown',
        error: 'Configuration not initialized',
      };
    }

    this.lastConnectionTest = await testAWSConnection(this.config);
    return this.lastConnectionTest;
  }

  /**
   * Gets the current AWS configuration (without sensitive data)
   */
  getConfigSummary(): { region: string; isConfigured: boolean; isConnected: boolean } {
    return {
      region: this.config?.region || 'not configured',
      isConfigured: this.isInitialized,
      isConnected: this.lastConnectionTest?.success || false,
    };
  }

  /**
   * Gets the Bedrock client instance
   * Throws if not initialized
   */
  getClient(): BedrockRuntimeClient {
    if (!this.client) {
      throw new Error('AWS Bedrock client not initialized. Call initialize() first.');
    }
    return this.client;
  }

  /**
   * Gets the current AWS region
   */
  getRegion(): string {
    return this.config?.region || 'us-east-1';
  }

  /**
   * Checks if the service is properly initialized and connected
   */
  isReady(): boolean {
    return this.isInitialized && (this.lastConnectionTest?.success || false);
  }

  /**
   * Gets the last connection test result
   */
  getLastConnectionTestResult(): AWSConnectionTestResult | null {
    return this.lastConnectionTest;
  }
}

// Singleton instance for the application
let awsConfigServiceInstance: AWSConfigService | null = null;

/**
 * Gets the singleton AWS configuration service instance
 */
export function getAWSConfigService(): AWSConfigService {
  if (!awsConfigServiceInstance) {
    awsConfigServiceInstance = new AWSConfigService();
  }
  return awsConfigServiceInstance;
}

/**
 * Resets the singleton instance (useful for testing)
 */
export function resetAWSConfigService(): void {
  awsConfigServiceInstance = null;
}
