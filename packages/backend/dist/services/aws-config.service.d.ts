import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
/**
 * AWS regions that support Bedrock service
 */
export declare const BEDROCK_SUPPORTED_REGIONS: readonly ["us-east-1", "us-west-2", "eu-west-1", "eu-west-3", "ap-southeast-1", "ap-northeast-1", "ap-south-1"];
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
export declare function isBedrockSupportedRegion(region: string): region is BedrockSupportedRegion;
/**
 * Gets suggested alternative regions when the configured region doesn't support Bedrock
 */
export declare function getSuggestedRegions(currentRegion: string): string[];
/**
 * Loads AWS configuration from environment variables
 */
export declare function loadAWSConfigFromEnv(): AWSConfig | null;
/**
 * Validates AWS configuration
 * Checks for required fields, credential format, and region support
 */
export declare function validateAWSConfig(config: AWSConfig | null): AWSConfigValidationResult;
/**
 * Creates a Bedrock Runtime client with the provided configuration
 */
export declare function createBedrockClient(config: AWSConfig): BedrockRuntimeClient;
/**
 * Tests AWS connection by making a lightweight API call
 * Uses a minimal invoke to verify credentials and connectivity
 */
export declare function testAWSConnection(config: AWSConfig): Promise<AWSConnectionTestResult>;
/**
 * AWS Configuration Service class
 * Manages AWS configuration, validation, and connection testing
 */
export declare class AWSConfigService {
    private config;
    private client;
    private isInitialized;
    private lastConnectionTest;
    /**
     * Initializes the AWS configuration service
     * Loads configuration from environment variables and validates it
     */
    initialize(): Promise<AWSConfigValidationResult>;
    /**
     * Tests the AWS connection
     * Should be called after initialization to verify connectivity
     */
    testConnection(): Promise<AWSConnectionTestResult>;
    /**
     * Gets the current AWS configuration (without sensitive data)
     */
    getConfigSummary(): {
        region: string;
        isConfigured: boolean;
        isConnected: boolean;
    };
    /**
     * Gets the Bedrock client instance
     * Throws if not initialized
     */
    getClient(): BedrockRuntimeClient;
    /**
     * Gets the current AWS region
     */
    getRegion(): string;
    /**
     * Checks if the service is properly initialized and connected
     */
    isReady(): boolean;
    /**
     * Gets the last connection test result
     */
    getLastConnectionTestResult(): AWSConnectionTestResult | null;
}
/**
 * Gets the singleton AWS configuration service instance
 */
export declare function getAWSConfigService(): AWSConfigService;
/**
 * Resets the singleton instance (useful for testing)
 */
export declare function resetAWSConfigService(): void;
//# sourceMappingURL=aws-config.service.d.ts.map