import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { Model } from '@document-translator/shared';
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
 * Maps our internal model IDs to AWS Bedrock model IDs and settings
 */
export declare const MODEL_CONFIGS: Record<string, BedrockModelConfig>;
/**
 * Default model ID
 */
export declare const DEFAULT_MODEL_ID = "nova-lite";
/**
 * Gets the Bedrock model configuration for a given model ID
 */
export declare function getModelConfig(modelId: string): BedrockModelConfig | null;
/**
 * Gets all available model IDs
 */
export declare function getAvailableModelIds(): string[];
/**
 * Validates if a model ID is supported
 */
export declare function isValidModelId(modelId: string): boolean;
/**
 * Gets the default model configuration
 */
export declare function getDefaultModelConfig(): BedrockModelConfig;
/**
 * Gets model information including display details
 */
export declare function getModelInfo(modelId: string): ModelInfo | null;
/**
 * Gets all models with their information
 */
export declare function getAllModelsInfo(): ModelInfo[];
/**
 * Checks if a specific model is available in the configured region
 * Makes a minimal API call to verify model accessibility
 */
export declare function checkModelAvailability(client: BedrockRuntimeClient, modelId: string, region: string): Promise<ModelAvailabilityResult>;
/**
 * Bedrock Model Service class
 * Manages model configuration, selection, and availability checking
 */
export declare class BedrockModelService {
    private modelAvailability;
    private selectedModelId;
    private isInitialized;
    /**
     * Initializes the model service
     * Optionally checks availability of all models
     */
    initialize(checkAvailability?: boolean): Promise<void>;
    /**
     * Checks availability of all configured models
     */
    checkAllModelsAvailability(): Promise<ModelAvailabilityResult[]>;
    /**
     * Gets the currently selected model ID
     */
    getSelectedModelId(): string;
    /**
     * Sets the selected model
     * Returns false if the model is not valid or not available
     */
    selectModel(modelId: string): boolean;
    /**
     * Gets the configuration for the currently selected model
     */
    getSelectedModelConfig(): BedrockModelConfig;
    /**
     * Gets information about the currently selected model
     */
    getSelectedModelInfo(): ModelInfo | null;
    /**
     * Gets all models with their availability status
     */
    getAllModelsWithAvailability(): ModelInfo[];
    /**
     * Gets the availability result for a specific model
     */
    getModelAvailability(modelId: string): ModelAvailabilityResult | null;
    /**
     * Checks if the service is initialized
     */
    isServiceInitialized(): boolean;
    /**
     * Resets the model selection to default
     */
    resetToDefault(): void;
}
/**
 * Gets the singleton Bedrock model service instance
 */
export declare function getBedrockModelService(): BedrockModelService;
/**
 * Resets the singleton instance (useful for testing)
 */
export declare function resetBedrockModelService(): void;
//# sourceMappingURL=bedrock-model.service.d.ts.map