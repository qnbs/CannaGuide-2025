/**
 * Whether WebLLM can load a model without any network request (GH #700).
 *
 * WebLLM fetches every artifact it does not find in Cache Storage, and offers no
 * cache-only switch. So in Local-Only Mode every file a load reads is checked
 * first: weights, chat config, tokenizer and model library. Anything that cannot
 * be checked counts as not cached.
 */

interface WebLlmModelRecord {
    model_id: string
    model: string
    model_lib?: string | undefined
    model_manifest?: string | undefined
}

export interface WebLlmCacheProbe {
    prebuiltAppConfig: { model_list: readonly WebLlmModelRecord[] }
    hasModelInCache: (modelId: string) => Promise<boolean>
}

/** The folder WebLLM loads a model from, as it derives it from the model URL. */
const modelBaseUrl = (model: string): string => {
    const folder = model.endsWith('/') ? model : `${model}/`
    return new URL(/.+\/resolve\/.+\//.test(folder) ? folder : `${folder}resolve/main/`).href
}

const tokenizerFile = async (config: Response): Promise<string | undefined> => {
    const parsed: unknown = await config.json()
    const files: unknown =
        parsed && typeof parsed === 'object' ? Reflect.get(parsed, 'tokenizer_files') : null
    if (!Array.isArray(files)) return undefined
    return ['tokenizer.json', 'tokenizer.model'].find((name) => files.includes(name))
}

const isCached = async (cacheName: string, url: string): Promise<boolean> =>
    Boolean(await (await caches.open(cacheName)).match(url))

/** The library is cached by its own URL; a relative one is never cached. */
const checkableRecord = (
    webLlm: WebLlmCacheProbe,
    modelId: string,
): { model: string; modelLib: string } | null => {
    const record = webLlm.prebuiltAppConfig.model_list.find((entry) => entry.model_id === modelId)
    // A manifest renames the files a load reads.
    if (!record || record.model_manifest !== undefined) return null
    if (!record.model_lib?.startsWith('https://')) return null
    return { model: record.model, modelLib: record.model_lib }
}

const hasConfigTokenizerAndLibrary = async (model: string, modelLib: string): Promise<boolean> => {
    const base = modelBaseUrl(model)
    const config = await (
        await caches.open('webllm/config')
    ).match(new URL('mlc-chat-config.json', base).href)
    if (!config) return false
    const tokenizer = await tokenizerFile(config)
    if (!tokenizer) return false
    if (!(await isCached('webllm/model', new URL(tokenizer, base).href))) return false
    return isCached('webllm/wasm', modelLib)
}

export const isWebLlmModelCached = async (
    webLlm: WebLlmCacheProbe,
    modelId: string,
): Promise<boolean> => {
    const record = checkableRecord(webLlm, modelId)
    if (!record) return false
    try {
        if (!(await webLlm.hasModelInCache(modelId))) return false
        return await hasConfigTokenizerAndLibrary(record.model, record.modelLib)
    } catch {
        return false
    }
}
