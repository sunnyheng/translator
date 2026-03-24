import { InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { SUPPORTED_LANGUAGES } from '@document-translator/shared';
import { getAWSConfigService } from './aws-config.service';
import { getModelConfig, isValidModelId, DEFAULT_MODEL_ID } from './bedrock-model.service';
import { classifyBedrockError, getErrorHandlerService } from './error-handler.service';
import { v4 as uuidv4 } from 'uuid';
/**
 * Gets language name by code
 */
export function getLanguageName(code) {
    const language = SUPPORTED_LANGUAGES.find(l => l.code === code);
    return language?.name || code;
}
/**
 * Validates translation input
 */
export function validateTranslationInput(input) {
    if (!input.text || input.text.trim().length === 0) {
        return { valid: false, error: 'Text to translate cannot be empty', errorCode: 'EMPTY_TEXT' };
    }
    if (!input.sourceLanguage) {
        return { valid: false, error: 'Source language is required', errorCode: 'INVALID_LANGUAGE' };
    }
    if (!input.targetLanguage) {
        return { valid: false, error: 'Target language is required', errorCode: 'INVALID_LANGUAGE' };
    }
    if (input.sourceLanguage === input.targetLanguage) {
        return { valid: false, error: 'Source and target languages must be different', errorCode: 'SAME_LANGUAGE' };
    }
    const validSourceLang = SUPPORTED_LANGUAGES.some(l => l.code === input.sourceLanguage);
    if (!validSourceLang) {
        return { valid: false, error: `Unsupported source language: ${input.sourceLanguage}`, errorCode: 'INVALID_LANGUAGE' };
    }
    const validTargetLang = SUPPORTED_LANGUAGES.some(l => l.code === input.targetLanguage);
    if (!validTargetLang) {
        return { valid: false, error: `Unsupported target language: ${input.targetLanguage}`, errorCode: 'INVALID_LANGUAGE' };
    }
    if (input.modelId && !isValidModelId(input.modelId)) {
        return { valid: false, error: `Invalid model ID: ${input.modelId}`, errorCode: 'INVALID_MODEL' };
    }
    return { valid: true };
}
/**
 * Builds the translation prompt
 */
export function buildTranslationPrompt(text, sourceLanguage, targetLanguage) {
    const sourceName = getLanguageName(sourceLanguage);
    const targetName = getLanguageName(targetLanguage);
    return `Translate the following text from ${sourceName} to ${targetName}. 
Only provide the translation, without any explanations or additional text.

Text to translate:
${text}

Translation:`;
}
/**
 * Builds request body for Nova models
 */
function buildNovaRequestBody(prompt, config) {
    return {
        messages: [
            {
                role: 'user',
                content: [{ type: 'text', text: prompt }],
            },
        ],
        inferenceConfig: {
            maxTokens: config.maxTokens,
            temperature: config.temperature,
            topP: config.topP,
        },
    };
}
/**
 * Builds request body for Claude models
 */
function buildClaudeRequestBody(prompt, config) {
    return {
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: config.maxTokens,
        temperature: config.temperature,
        top_p: config.topP,
        messages: [
            {
                role: 'user',
                content: prompt,
            },
        ],
    };
}
/**
 * Parses response from Nova models
 */
function parseNovaResponse(responseBody) {
    const response = JSON.parse(responseBody);
    const content = response.output?.message?.content;
    if (!content || content.length === 0) {
        throw new Error('Empty response from Nova model');
    }
    return content[0].text.trim();
}
/**
 * Parses response from Claude models
 */
function parseClaudeResponse(responseBody) {
    const response = JSON.parse(responseBody);
    const content = response.content;
    if (!content || content.length === 0) {
        throw new Error('Empty response from Claude model');
    }
    const textContent = content.find(c => c.type === 'text');
    if (!textContent) {
        throw new Error('No text content in Claude response');
    }
    return textContent.text.trim();
}
/**
 * Categorizes API errors into user-friendly error codes
 * Uses the centralized error handler service
 */
function categorizeError(error) {
    const classification = classifyBedrockError(error);
    const errorHandler = getErrorHandlerService();
    const errorResponse = errorHandler.createError(classification.code, classification.details);
    return {
        code: classification.code,
        message: errorResponse.error.userMessage
    };
}
/**
 * Invokes a Bedrock model for translation
 */
async function invokeModel(client, config, prompt) {
    // Build request body based on provider
    const body = config.provider === 'amazon'
        ? buildNovaRequestBody(prompt, config)
        : buildClaudeRequestBody(prompt, config);
    const command = new InvokeModelCommand({
        modelId: config.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify(body),
    });
    const response = await client.send(command);
    // Parse response body
    const responseBody = new TextDecoder().decode(response.body);
    // Parse based on provider
    return config.provider === 'amazon'
        ? parseNovaResponse(responseBody)
        : parseClaudeResponse(responseBody);
}
/**
 * Performs translation using AWS Bedrock
 */
export async function translate(input) {
    const startTime = Date.now();
    const modelId = input.modelId || DEFAULT_MODEL_ID;
    // Validate input
    const validation = validateTranslationInput({ ...input, modelId });
    if (!validation.valid) {
        return {
            success: false,
            translatedText: '',
            modelUsed: modelId,
            processingTime: Date.now() - startTime,
            error: validation.error,
            errorCode: validation.errorCode,
        };
    }
    // Check AWS configuration
    const awsService = getAWSConfigService();
    if (!awsService.isReady()) {
        return {
            success: false,
            translatedText: '',
            modelUsed: modelId,
            processingTime: Date.now() - startTime,
            error: 'AWS is not configured. Please configure AWS credentials.',
            errorCode: 'AWS_NOT_CONFIGURED',
        };
    }
    // Get model configuration
    const modelConfig = getModelConfig(modelId);
    if (!modelConfig) {
        return {
            success: false,
            translatedText: '',
            modelUsed: modelId,
            processingTime: Date.now() - startTime,
            error: `Invalid model: ${modelId}`,
            errorCode: 'INVALID_MODEL',
        };
    }
    try {
        const client = awsService.getClient();
        const prompt = buildTranslationPrompt(input.text, input.sourceLanguage, input.targetLanguage);
        const translatedText = await invokeModel(client, modelConfig, prompt);
        return {
            success: true,
            translatedText,
            modelUsed: modelId,
            processingTime: Date.now() - startTime,
        };
    }
    catch (error) {
        const { code, message } = categorizeError(error instanceof Error ? error : new Error(String(error)));
        return {
            success: false,
            translatedText: '',
            modelUsed: modelId,
            processingTime: Date.now() - startTime,
            error: message,
            errorCode: code,
        };
    }
}
/**
 * Translation Service class
 * Manages translation requests and provides a high-level API
 */
export class TranslationService {
    isInitialized = false;
    /**
     * Initializes the translation service
     */
    async initialize() {
        this.isInitialized = true;
    }
    /**
     * Translates text using the specified model
     */
    async translate(input) {
        return translate(input);
    }
    /**
     * Creates a translation request record
     */
    createTranslationRequest(input) {
        return {
            id: uuidv4(),
            fileId: '', // Will be set by caller if from file
            sourceLanguage: input.sourceLanguage,
            targetLanguage: input.targetLanguage,
            modelId: input.modelId || DEFAULT_MODEL_ID,
            text: input.text,
            createdAt: new Date(),
            status: 'pending',
        };
    }
    /**
     * Creates a translation result record from output
     */
    createTranslationResult(requestId, output) {
        return {
            id: uuidv4(),
            requestId,
            translatedText: output.translatedText,
            modelUsed: output.modelUsed,
            processingTime: output.processingTime,
            completedAt: new Date(),
        };
    }
    /**
     * Performs a full translation workflow
     * Creates request, translates, and returns result
     */
    async performTranslation(input) {
        const request = this.createTranslationRequest(input);
        request.status = 'processing';
        const output = await this.translate(input);
        request.status = output.success ? 'completed' : 'failed';
        const result = this.createTranslationResult(request.id, output);
        return { request, result, output };
    }
    /**
     * Checks if the service is initialized
     */
    isServiceInitialized() {
        return this.isInitialized;
    }
}
// Singleton instance
let translationServiceInstance = null;
/**
 * Gets the singleton translation service instance
 */
export function getTranslationService() {
    if (!translationServiceInstance) {
        translationServiceInstance = new TranslationService();
    }
    return translationServiceInstance;
}
/**
 * Resets the singleton instance (useful for testing)
 */
export function resetTranslationService() {
    translationServiceInstance = null;
}
//# sourceMappingURL=translation.service.js.map