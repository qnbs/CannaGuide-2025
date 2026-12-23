import type { Language, Plant, PlantDiagnosisResponse } from '@/types'
import { PlantDiagnosisResponseSchema } from '@/types/schemas'
import { validateAiResponse } from '@/services/aiResponseValidation'
import { withHeuristicOnError } from '@/services/localHeuristicFallback'
import { withLocalService } from '@/services/localRoutingService'

export interface PhotoDiagnosisRequest {
    base64Image: string
    mimeType: string
    plant: Plant
    userNotes: string
    lang: Language
}

interface LocalDiagnosis {
    model: () => Promise<PlantDiagnosisResponse>
    rules: () => Promise<PlantDiagnosisResponse>
}

/** The two ways to diagnose without a provider: the local model, and built-in rules. */
export const localDiagnosis = (request: PhotoDiagnosisRequest): LocalDiagnosis => {
    const { base64Image, mimeType, plant, userNotes, lang } = request
    return {
        model: () =>
            withLocalService((local) =>
                local.diagnosePlant(base64Image, mimeType, plant, userNotes, lang),
            ),
        rules: async () => {
            const { fallbackDiagnosis } =
                await import('@/services/local-ai/vision/diagnosisService')
            return fallbackDiagnosis(plant, lang)
        },
    }
}

/** The user chose this device: no routing, so no provider and no consent prompt. */
export const diagnosePlantOnDevice = (
    request: PhotoDiagnosisRequest,
): Promise<PlantDiagnosisResponse> => {
    const { model, rules } = localDiagnosis(request)
    return withHeuristicOnError(
        async () =>
            validateAiResponse(PlantDiagnosisResponseSchema, await model(), 'plantDiagnosis'),
        rules,
    )
}
