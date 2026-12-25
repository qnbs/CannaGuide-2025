// ---------------------------------------------------------------------------
// @cannaguide/ai-core — shared AI type definitions & provider abstractions
//
// This package defines the contract between the web app, desktop app, and any
// future consumer that needs to interact with AI services.
// Heavy ML dependencies are available via '@cannaguide/ai-core/ml' sub-path.
// ---------------------------------------------------------------------------

export type {
    AiProvider,
    AiProviderConfig,
    AiProviderKeyMetadata,
    CloudAiEffort,
    CloudImageTask,
    CloudModelPrice,
    CloudModelUse,
    CloudTextTask,
} from './providers'
export {
    PROVIDER_CONFIGS,
    CLOUD_MODELS_CHECKED_ON,
    THINKING_TOKEN_ALLOWANCE,
    getCloudModelPrice,
    KEY_ROTATION_WINDOW_MS,
    detectProviderForApiKey,
    isKeyRotationDue,
    isValidProviderKeyFormat,
    redactApiKeys,
} from './providers'
export type {
    AIResponse,
    AiUsageMetadata,
    PlantDiagnosisResponse,
    StructuredGrowTips,
    DeepDiveGuide,
    MentorMessage,
    Recommendation,
    RecommendationCategory,
    RecommendationItem,
    ProductLink,
    ImageStyle,
    AiMode,
} from './types'
export {
    AIResponseSchema,
    PlantDiagnosisResponseSchema,
    StructuredGrowTipsSchema,
    DeepDiveGuideSchema,
    RecommendationItemSchema,
    RecommendationSchema,
} from './schemas'

// ---------------------------------------------------------------------------
// Domain types -- canonical domain model definitions
// ---------------------------------------------------------------------------

export * from './domain'

// ---------------------------------------------------------------------------
// Model Registry -- canonical local AI model catalog & lookup helpers
// ---------------------------------------------------------------------------

export type { ModelRegistryEntry, GpuTierName, ModelSizeTier } from './modelRegistry'
export {
    MODEL_REGISTRY,
    MODEL_REGISTRY_VERSION,
    getRegistryModelById,
    getRegistryModelVersion,
    getModelsForGpuTier,
    getRecommendedModel,
} from './modelRegistry'
