import { validateAiResponse } from '@/services/aiResponseValidation'
import { aiService } from '@/services/aiService'
import { localAiFallbackService } from '@/services/local-ai'
import {
    getGeminiService,
    shouldRouteLocally,
    withUnaskedCloud,
} from '@/services/localRoutingService'
import type { AIResponse, Language, Plant } from '@/types'
import { AIResponseSchema } from '@/types/schemas'

const askCloud = async (plant: Plant, lang: Language): Promise<AIResponse> => {
    const cloud = await getGeminiService()
    const answer = await cloud.getPlantAdvice(plant, lang)
    return validateAiResponse(AIResponseSchema, answer, 'plantAdvice')
}

/**
 * Advice nobody asked for, for the coach that watches the plants. It never opens the consent
 * window: without consent the answer comes from the device (GH #1105).
 */
export const getUnaskedPlantAdvice = (plant: Plant, lang: Language): Promise<AIResponse> =>
    shouldRouteLocally()
        ? aiService.getPlantAdvice(plant, lang)
        : withUnaskedCloud(
              () => askCloud(plant, lang),
              () => localAiFallbackService.getPlantAdvice(plant, lang),
          )
