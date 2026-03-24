import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { Model, AVAILABLE_MODELS } from '@document-translator/shared';
import { getAWSConfigService, BEDROCK_SUPPORTED_REGIONS } from './aws-config.service';

/**
 * Bedrock model configuration with API-specific details
 */
export interface BedrockModelConfig {
  modelId: string;
  displayName: string;
  maxTokens: number;
  temperature: number;
  topP: number;
  provider: 'amazon' | 'anthropic';
}

/**
 * Model availability check result
 */
export interface ModelAvailabilityResult {
  modelId: string;
  available: boolean;
  region: string;
  error?: string;
}

/**
 * Model information with availability status
 */
export interface ModelInfo extends Model {
  available: boolean;
  bedrockModelId: string;
  provider: 'amazon' | 'anthropic';
}

/**
 * Bedrock model configurations mapping
 * Maps our internal model IDs to AWS Bedrock inference profile IDs and settings
 * Note: Newer Claude models require inference profiles instead of direct model IDs
 */
export const MODEL_CONFIGS: Record<string, BedrockModelConfig> = {
  'nova-lite': {
    modelId: 'us.amazon.nova-lite-v1:0',
    displayName: 'Amazon Nova 2 Lite',
    maxTokens: 5000,
    temperature: 0.3,
    topP: 0.9,
    provider: 'amazon',
  },
  'claude-3-haiku': {
    modelId: 'us.anthropic.claude-haiku-4-5-20251001-v1:0',
    displayName: 'Claude 4.5 Haiku',
    maxTokens: 8192,
    temperature: 0.3,
    topP: 0.9,
    provider: 'anthropic',
  },
  'claude-3-sonnet': {
    modelId: 'us.anthropic.claude-sonnet-4-20250514-v1:0',
    displayName: 'Claude Sonnet 4',
    maxTokens: 64000,
    temperature: 0.3,
    topP: 0.9,
    provider: 'anthropic',
  },
};

/**
 * Default model ID
 */
export const DEFAULT_MODEL_ID = 'nova-lite';

/**
 * Gets the Bedrock model configuration for a given model ID
 */
export function getModelConfig(modelId: string): BedrockModelConfig | null {
  return MODEL_CONFIGS[modelId] || null;
}

/**
 * Gets all available model IDs
 */
export function getAvailableModelIds(): string[] {
  return Object.keys(MODEL_CONFIGS);
}

/**
 * Validates if a model ID is supported
 */
export function isValidModelId(modelId: string): boolean {
  return modelId in MODEL_CONFIGS;
}

/**
 * Gets the default model configuration
 */
export function getDefaultModelConfig(): BedrockModelConfig {
  return MODEL_CONFIGS[DEFAULT_MODEL_ID];
}

/**
 * Gets model information including display details
 */
export function getModelInfo(modelId: string): ModelInfo | null {
  const config = getModelConfig(modelId);
  const baseModel = AVAILABLE_MODELS.find(m => m.id === modelId);
  
  if (!config || !baseModel) {
    return null;
  }

  return {
    ...baseModel,
    available: true, // Will be updated by availability check
    bedrockModelId: config.modelId,
    provider: config.provider,
  };
}

/**
 * Gets all models with their information
 */
export function getAllModelsInfo(): ModelInfo[] {
  return AVAILABLE_MODELS.map(model => {
    const config = MODEL_CONFIGS[model.id];
    return {
      ...model,
      available: true,
      bedrockModelId: config?.modelId || '',
      provider: config?.provider || 'amazon',
    };
  });
}


/**
 * Checks if a specific model is available in the configured region
 * Makes a minimal API call to verify model accessibility
 */
export async function checkModelAvailability(
  client: BedrockRuntimeClient,
  modelId: string,
  region: string
): Promise<ModelAvailabilityResult> {
  const config = getModelConfig(modelId);
  
  if (!config) {
    return {
      modelId,
      available: false,
      region,
      error: `Unknown model ID: ${modelId}`,
    };
  }

  try {
    // Build request body based on provider
    const body = buildMinimalRequestBody(config);
    
    const command = new InvokeModelCommand({
      modelId: config.modelId,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify(body),
    });

    await client.send(command);
    
    return {
      modelId,
      available: true,
      region,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    // Check if it's an access/availability error vs other errors
    const isAvailabilityError = 
      errorMessage.includes('ResourceNotFoundException') ||
      errorMessage.includes('AccessDeniedException') ||
      errorMessage.includes('ValidationException');
    
    return {
      modelId,
      available: !isAvailabilityError,
      region,
      error: isAvailabilityError ? errorMessage : undefined,
    };
  }
}

/**
 * Builds a minimal request body for model availability check
 */
function buildMinimalRequestBody(config: BedrockModelConfig): object {
  if (config.provider === 'amazon') {
    // Nova model format - no 'type' field in content
    return {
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
    };
  } else {
    // Anthropic Claude format
    return {
      anthropic_version: 'bedrock-2023-05-31',
      max_tokens: 1,
      messages: [
        {
          role: 'user',
          content: 'Hi',
        },
      ],
    };
  }
}

/**
 * Bedrock Model Service class
 * Manages model configuration, selection, and availability checking
 */
export class BedrockModelService {
  private modelAvailability: Map<string, ModelAvailabilityResult> = new Map();
  private selectedModelId: string = DEFAULT_MODEL_ID;
  private isInitialized = false;

  /**
   * Initializes the model service
   * Optionally checks availability of all models
   */
  async initialize(checkAvailability = false): Promise<void> {
    if (checkAvailability) {
      await this.checkAllModelsAvailability();
    }
    this.isInitialized = true;
  }

  /**
   * Checks availability of all configured models
   */
  async checkAllModelsAvailability(): Promise<ModelAvailabilityResult[]> {
    const awsService = getAWSConfigService();
    
    if (!awsService.isReady()) {
      // Return all models as unavailable if AWS is not configured
      return getAvailableModelIds().map(modelId => ({
        modelId,
        available: false,
        region: awsService.getRegion(),
        error: 'AWS not configured or connected',
      }));
    }

    const client = awsService.getClient();
    const region = awsService.getRegion();
    const results: ModelAvailabilityResult[] = [];

    for (const modelId of getAvailableModelIds()) {
      const result = await checkModelAvailability(client, modelId, region);
      this.modelAvailability.set(modelId, result);
      results.push(result);
    }

    return results;
  }

  /**
   * Gets the currently selected model ID
   */
  getSelectedModelId(): string {
    return this.selectedModelId;
  }

  /**
   * Sets the selected model
   * Returns false if the model is not valid or not available
   */
  selectModel(modelId: string): boolean {
    if (!isValidModelId(modelId)) {
      return false;
    }

    // Check cached availability if we have it
    const availability = this.modelAvailability.get(modelId);
    if (availability && !availability.available) {
      return false;
    }

    this.selectedModelId = modelId;
    return true;
  }

  /**
   * Gets the configuration for the currently selected model
   */
  getSelectedModelConfig(): BedrockModelConfig {
    return getModelConfig(this.selectedModelId) || getDefaultModelConfig();
  }

  /**
   * Gets information about the currently selected model
   */
  getSelectedModelInfo(): ModelInfo | null {
    const info = getModelInfo(this.selectedModelId);
    if (info) {
      const availability = this.modelAvailability.get(this.selectedModelId);
      info.available = availability?.available ?? true;
    }
    return info;
  }

  /**
   * Gets all models with their availability status
   */
  getAllModelsWithAvailability(): ModelInfo[] {
    return getAllModelsInfo().map(model => {
      const availability = this.modelAvailability.get(model.id);
      return {
        ...model,
        available: availability?.available ?? true,
      };
    });
  }

  /**
   * Gets the availability result for a specific model
   */
  getModelAvailability(modelId: string): ModelAvailabilityResult | null {
    return this.modelAvailability.get(modelId) || null;
  }

  /**
   * Checks if the service is initialized
   */
  isServiceInitialized(): boolean {
    return this.isInitialized;
  }

  /**
   * Resets the model selection to default
   */
  resetToDefault(): void {
    this.selectedModelId = DEFAULT_MODEL_ID;
  }
}

// Singleton instance
let bedrockModelServiceInstance: BedrockModelService | null = null;

/**
 * Gets the singleton Bedrock model service instance
 */
export function getBedrockModelService(): BedrockModelService {
  if (!bedrockModelServiceInstance) {
    bedrockModelServiceInstance = new BedrockModelService();
  }
  return bedrockModelServiceInstance;
}

/**
 * Resets the singleton instance (useful for testing)
 */
export function resetBedrockModelService(): void {
  bedrockModelServiceInstance = null;
}
