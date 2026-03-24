import { InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { AVAILABLE_MODELS } from '@document-translator/shared';
import { getAWSConfigService } from './aws-config.service';
/**
 * Bedrock model configurations mapping
 * Maps our internal model IDs to AWS Bedrock model IDs and settings
 */
export const MODEL_CONFIGS = {
    'nova-lite': {
        modelId: 'us.amazon.nova-lite-v1:0',
        displayName: 'Amazon Nova Lite',
        maxTokens: 4000,
        temperature: 0.3,
        topP: 0.9,
        provider: 'amazon',
    },
    'claude-3-haiku': {
        modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
        displayName: 'Claude 3 Haiku',
        maxTokens: 4000,
        temperature: 0.3,
        topP: 0.9,
        provider: 'anthropic',
    },
    'claude-3-sonnet': {
        modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
        displayName: 'Claude 3 Sonnet',
        maxTokens: 4000,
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
export function getModelConfig(modelId) {
    return MODEL_CONFIGS[modelId] || null;
}
/**
 * Gets all available model IDs
 */
export function getAvailableModelIds() {
    return Object.keys(MODEL_CONFIGS);
}
/**
 * Validates if a model ID is supported
 */
export function isValidModelId(modelId) {
    return modelId in MODEL_CONFIGS;
}
/**
 * Gets the default model configuration
 */
export function getDefaultModelConfig() {
    return MODEL_CONFIGS[DEFAULT_MODEL_ID];
}
/**
 * Gets model information including display details
 */
export function getModelInfo(modelId) {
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
export function getAllModelsInfo() {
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
export async function checkModelAvailability(client, modelId, region) {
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
    }
    catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        // Check if it's an access/availability error vs other errors
        const isAvailabilityError = errorMessage.includes('ResourceNotFoundException') ||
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
function buildMinimalRequestBody(config) {
    if (config.provider === 'amazon') {
        // Nova model format
        return {
            messages: [
                {
                    role: 'user',
                    content: [{ type: 'text', text: 'Hi' }],
                },
            ],
            inferenceConfig: {
                maxTokens: 1,
                temperature: 0,
            },
        };
    }
    else {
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
    modelAvailability = new Map();
    selectedModelId = DEFAULT_MODEL_ID;
    isInitialized = false;
    /**
     * Initializes the model service
     * Optionally checks availability of all models
     */
    async initialize(checkAvailability = false) {
        if (checkAvailability) {
            await this.checkAllModelsAvailability();
        }
        this.isInitialized = true;
    }
    /**
     * Checks availability of all configured models
     */
    async checkAllModelsAvailability() {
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
        const results = [];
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
    getSelectedModelId() {
        return this.selectedModelId;
    }
    /**
     * Sets the selected model
     * Returns false if the model is not valid or not available
     */
    selectModel(modelId) {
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
    getSelectedModelConfig() {
        return getModelConfig(this.selectedModelId) || getDefaultModelConfig();
    }
    /**
     * Gets information about the currently selected model
     */
    getSelectedModelInfo() {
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
    getAllModelsWithAvailability() {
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
    getModelAvailability(modelId) {
        return this.modelAvailability.get(modelId) || null;
    }
    /**
     * Checks if the service is initialized
     */
    isServiceInitialized() {
        return this.isInitialized;
    }
    /**
     * Resets the model selection to default
     */
    resetToDefault() {
        this.selectedModelId = DEFAULT_MODEL_ID;
    }
}
// Singleton instance
let bedrockModelServiceInstance = null;
/**
 * Gets the singleton Bedrock model service instance
 */
export function getBedrockModelService() {
    if (!bedrockModelServiceInstance) {
        bedrockModelServiceInstance = new BedrockModelService();
    }
    return bedrockModelServiceInstance;
}
/**
 * Resets the singleton instance (useful for testing)
 */
export function resetBedrockModelService() {
    bedrockModelServiceInstance = null;
}
//# sourceMappingURL=bedrock-model.service.js.map