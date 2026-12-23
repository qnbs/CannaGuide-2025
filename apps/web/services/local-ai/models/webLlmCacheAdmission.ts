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
    model_lib?: string
    model_manifest?: string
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

export const isWebLlmModelCached = async (
    webLlm: WebLlmCacheProbe,
    modelId: string,
): Promise<boolean> => {
    const record = webLlm.prebuiltAppConfig.model_list.find((entry) => entry.model_id === modelId)
    // A manifest renames the files below, and a relative library is never cached.
    if (!record?.model_lib?.startsWith('https://') || record.model_manifest !== undefined) {
        return false
    }
    try {
        if (!(await webLlm.hasModelInCache(modelId))) return false
        const base = modelBaseUrl(record.model)
        const config = await (
            await caches.open('webllm/config')
        ).match(new URL('mlc-chat-config.json', base).href)
        if (!config) return false
        const tokenizer = await tokenizerFile(config)
        if (!tokenizer) return false
        return (
            (await isCached('webllm/model', new URL(tokenizer, base).href)) &&
            (await isCached('webllm/wasm', record.model_lib))
        )
    } catch {
        return false
    }
}
