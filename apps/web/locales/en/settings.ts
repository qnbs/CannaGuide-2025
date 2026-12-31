export const settingsView = {
    title: 'Settings',
    searchPlaceholder: 'Search settings...',
    saveSuccess: 'Settings saved!',
    categories: {
        general: 'General & UI',
        strains: 'Strains View',
        plants: 'Plants & Simulation',
        notifications: 'Notifications',
        defaults: 'Defaults',
        data: 'Data Management',
        about: 'About',
        tts: 'Voice & Speech',
        privacy: 'Privacy & Security',
        accessibility: 'Accessibility',
        lookAndFeel: 'Look & Feel',
        interactivity: 'Interactivity',
        ai: 'AI Configuration',
        iot: 'Hardware & IoT',
        grows: 'Grow Management',
        workerTelemetry: 'Worker Telemetry',
    },
    security: {
        title: 'AI Security (Multi-Model BYOK)',
        warning:
            'Your API key is stored only on this device in IndexedDB. Never share your key and remove it on shared devices.',
        geminiFreeNote:
            'Tip: The Gemini API key from Google AI Studio is free with a Google account at aistudio.google.com.',
        provider: 'AI Provider',
        providerDesc: 'Select the AI model provider. Each provider requires its own API key.',
        apiKey: 'API Key',
        apiKeyDesc: 'Required for all AI features in this static app deployment.',
        save: 'Save Key',
        test: 'Validate Key',
        clear: 'Remove Key',
        openAiStudio: 'Get API Key',
        stored: 'An API key is currently saved on this device.',
        notStored: 'No API key is saved yet.',
        maskedPrefix: 'Saved key:',
        invalid: 'Please enter a valid API key.',
        wrongProviderKey:
            'This key belongs to {{provider}}. Select {{provider}} above and paste it there.',
        openRouterNote:
            'OpenRouter is optional: free models are available, requests deny data collection by default, and Local-Only Mode blocks every request.',
        openRouterKeySummaryFree: 'OpenRouter account: free tier.',
        openRouterKeySummaryPaid: 'OpenRouter account: paid tier.',
        openRouterKeyFreeRequests: 'Free requests today: {{remaining}} of {{limit}} left.',
        openRouterKeyCreditLimit: 'Key limit remaining: ${{remaining}} of ${{limit}}.',
        saved: 'API key saved successfully.',
        testSuccessStored: 'Stored API key is valid and ready for all AI features.',
        testSuccessUnsaved: 'Entered API key is valid. Save it to enable all AI features.',
        cleared: 'API key removed.',
        loadError: 'Could not load API key status.',
        saveError: 'Could not save API key.',
        testError: 'API key validation failed. Please check key validity and permissions.',
        testBlockedLocalOnly:
            'Local-Only Mode is on, so the key test is not sent. Turn Local-Only Mode off to test the key.',
        clearError: 'Could not remove API key.',
        usageToday:
            'Today: {{requests}} requests, ~{{tokens}} tokens estimated, {{remaining}} requests remaining (per minute).',
        rotationLabel: 'Key rotation',
        rotationToday: 'updated today',
        rotationAge: 'updated {{days}} days ago',
        rotationUnknown: 'rotation date unknown',
        rotationAdvice:
            'Rotate stored keys regularly and remove them immediately after use on shared devices.',
        rotationDue:
            'This key is older than 90 days. It still works; save a new one when it suits you.',
        rotationBadge: 'Replace soon',
        oldKeyKept: 'Your saved key was not changed.',
        auditLog: 'Local AI audit log',
        auditLogEmpty: 'No AI requests have been recorded yet.',
        clearAuditLog: 'Clear audit log',
        panicButton: 'Emergency Key Wipe',
        panicButtonDesc:
            'Immediately delete ALL stored API keys and the encryption key from this device. This cannot be undone.',
        panicButtonConfirm: 'Wipe All Keys',
        panicButtonSuccess: 'All API keys and encryption key have been deleted.',
        encryptionNotice: 'Encryption Transparency',
        encryptionNoticeDesc:
            'API keys are encrypted with AES-256-GCM using a non-exportable key stored in IndexedDB. This protects against casual browsing and basic XSS attacks, but cannot protect against a determined attacker with full browser access. For maximum security, remove keys after each session on shared devices.',
        providerConsent: 'Data Transmission Consent',
        providerConsentPrompt:
            'You are about to send plant data (including photos) to {{provider}}. Do you consent?',
        providerConsentDeny: 'Use local AI instead',
        providerDpaLink: 'View Data Processing Agreement',
    },
    openRouter: {
        catalogTitle: 'OpenRouter Models',
        refreshCatalog: 'Refresh models',
        loadingCatalog: 'Loading models...',
        catalogError: 'Could not load the OpenRouter model list.',
        saveSelectionError: 'Could not save your model selection. Check browser storage settings.',
        catalogBlockedLocalOnly:
            'Local-Only Mode is active: the OpenRouter model catalog is blocked before any network request.',
        activeModelLabel: 'Active model:',
        activeModelMeta: 'Price: {{price}} | Vision: {{vision}}',
        autoFreeNotice:
            'You selected openrouter/free (OpenRouter automatic free router). Models can vary between requests.',
        jsonUnsupportedNotice:
            '{{model}} does not advertise JSON mode. Structured tasks (Mentor, Strain Tips, Equipment, Deep Dive) may fail unless you choose a JSON-capable model.',
        searchLabel: 'Search OpenRouter models',
        searchPlaceholder: 'Search by model name or ID...',
        minContextLabel: 'Minimum context size',
        contextAny: 'Any context',
        context32k: '32k+ tokens',
        context128k: '128k+ tokens',
        context256k: '256k+ tokens',
        filterFree: 'Free',
        filterVision: 'Photos / Vision',
        filterJson: 'JSON',
        filterFavorites: 'Favorites',
        priceFree: 'Free',
        priceUnknown: 'Price unknown',
        pricePerMillion: '{{input}} in / {{output}} out per 1M',
        pricePerRequest: '{{fee}} per request',
        pricePerImage: '{{fee}} per image',
        badgeVision: 'Photos supported',
        badgeTextOnly: 'Text only',
        badgeJson: 'JSON',
        badgeNoJson: 'No JSON',
        badgeJsonUnknown: 'JSON unknown',
        contextBadge: 'Context: {{context}}',
        unknown: 'Unknown',
        select: 'Select',
        selected: 'Active',
        toggleFavoriteAria: 'Toggle favorite for {{model}}',
        matchCount: 'Showing {{shown}} of {{total}} models',
        emptyCatalog: 'No models match your current filter.',
        showMore: 'Show more ({{remaining}} remaining)',
        perTaskTitle: 'Model per AI task (optional)',
        perTaskDesc:
            'By default all text tasks use your active OpenRouter model. Override individual text and JSON tasks here.',
        useDefaultModel: 'Use default ({{model}})',
        tasks: {
            mentor: 'AI Mentor',
            advice: 'Plant Advice & Garden Summary',
            strainTips: 'Strain Grow Tips',
            equipment: 'Equipment Planner',
            nutrients: 'Nutrient Planner',
            journal: 'Grow Journal Q&A',
            deepDive: 'Deep Dive Guides',
        },
    },
    costTracking: {
        title: 'AI Cost Tracking',
        disclaimer:
            'Cost estimates are approximate and based on published API pricing. Actual charges may differ.',
        tokensToday: 'Tokens today',
        costToday: 'Est. cost today',
        last7Days: 'Last 7 days',
        monthlyBudget: 'Monthly budget',
        unlimited: 'Unlimited',
        budgetPlaceholder: 'Token limit (0 = off)',
        setBudget: 'Set',
        resetHistory: 'Reset cost history',
        budgetWarning: 'You have reached your monthly token budget.',
    },
    aiMode: {
        title: 'AI Execution Mode',
        description:
            'Choose how the app processes AI requests. Cloud mode uses your API key for best quality, Local mode runs everything on your device for maximum privacy, and Hybrid mode automatically picks the best option.',
        label: 'AI Mode',
        cloud: 'Cloud',
        cloudDesc:
            'All AI requests are sent to the cloud provider (Gemini, OpenAI, etc.). Best quality, requires an API key and internet connection.',
        local: 'Local',
        localDesc:
            'All AI runs on your device using local models. No data leaves the device. Works completely offline once models are preloaded.',
        hybrid: 'Hybrid (Smart)',
        hybridDesc:
            'Automatically uses local models when preloaded, otherwise falls back to the cloud. Best of both worlds.',
        eco: 'Eco',
        ecoDesc:
            'Battery-saving mode for low-end or mobile devices. Uses only the small 0.5B text model and rule-based heuristics. No cloud, no heavy models.',
        ecoAutoDetected:
            'Eco mode was auto-activated because your device has low memory or battery.',
        activeIndicator: 'Active mode: {{mode}}',
        localNotReady:
            'Local AI models are not preloaded yet. Preload them below for the best local experience.',
        localReady: 'Local AI models are loaded and ready for inference.',
        switchingToLocal: 'Switching to local mode — models will be preloaded automatically.',
        imageGenCloudOnly: 'Note: Image generation is only available in Cloud or Hybrid mode.',
    },
    offlineAi: {
        title: 'Local AI Offline Cache',
        description:
            'Preload the local text and vision models while you are online so diagnoses still work when the network is unavailable.',
        preload: 'Preload Offline Models',
        preloading: 'Preloading...',
        ready: 'Offline models are ready.',
        partial: 'Some model assets are ready, but the cache warm-up is incomplete.',
        error: 'Model preload failed. Try again while on a stable connection.',
        idle: 'No offline model preload has run yet.',
        cacheState: 'Cache details: {{value}}',
        persistentStorage: 'Persistent storage: {{value}}',
        webGpuSupported: 'WebGPU is available on this device.',
        webGpuUnavailable:
            'WebGPU is not available, so the app will use the Transformer.js fallback.',
        onnxBackend: 'ONNX backend: {{value}}',
        webLlmReady: 'WebLLM is ready as a high-performance local runtime.',
        webLlmFallback: 'WebLLM is not active; local AI will fall back to Transformer.js.',
        readyAt: 'Last successful preload: {{value}}',
        yes: 'granted',
        no: 'not granted',
        unknown: 'unknown',
        offlineHint: 'Bring the app online to warm the model cache before relying on offline AI.',
        forceWasm: 'Force WASM Backend',
        autoPreload: 'Download models on startup',
        preloadBlockedLocalOnly:
            'Local-Only Mode is on, so model downloads are blocked. Turn it off in Privacy settings to download.',
        preloadFailed: 'The model download did not complete. Check your connection and try again.',
        autoPreloadHint:
            'Fetches the offline AI models in the background when the app starts. Off by default -- this is several hundred megabytes from the HuggingFace CDN. Skipped automatically on metered or slow connections, in browsers that report connection information.',
        forceWasmHint:
            'Override WebGPU auto-detection and always use the WASM backend. Useful for debugging.',
        enableWebGpu: 'Enable WebGPU Acceleration',
        enableWebGpuHint:
            'Use the GPU for local AI inference when available. Delivers 3-8x faster inference on supported devices. Disable to force CPU-only mode.',
        webGpuTier: 'GPU tier: {{value}}',
        webGpuVram: 'GPU VRAM: {{value}} MB',
        webGpuVendor: 'GPU: {{value}}',
        webGpuBatteryGated:
            'WebGPU paused -- battery below 15%. Plug in to re-enable GPU acceleration.',
        webGpuFeatureF16: 'shader-f16: {{value}}',
        webGpuDeviceCleanup:
            'GPU memory is automatically released when the tab is hidden for 30 seconds.',
        preferredModel: 'Preferred Text Model',
        modelAuto: 'Auto (Qwen2.5-1.5B)',
        modelQwen25: 'Qwen2.5-1.5B (Balanced)',
        modelQwen3: 'Qwen2.5-0.5B (Lightweight)',
        benchPreloadTime: 'Last preload: {{value}} s',
        benchInferenceSpeed: 'Inference speed: {{value}} tok/s',
        benchNotAvailable: 'Run a preload to see performance data.',
        // LLM Model Selector
        modelSelector: {
            title: 'LLM Model Selection',
            subtitle: 'Choose which local AI model to use for text generation.',
            autoLabel: 'Auto (Recommended)',
            autoDesc: 'Automatically selects the best model for your device.',
            currentAuto: 'Your device: {{model}}',
            recommended: 'Recommended',
            downloadSize: '{{size}} MB download',
            largeDownload: 'Large download',
            loading: 'Loading model...',
            model_05B_desc: 'Ultra-light model for any device. Fast but limited quality.',
            model_15B_desc: 'Balanced model for mid-range GPUs. Good multilingual support.',
            model_3B_desc: 'High quality reasoning. Best choice for capable GPUs.',
            model_4B_desc: 'Strong reasoning and instruction following. Largest option.',
            webGpu: 'WebGPU',
        },
        // Embedding & Semantic RAG
        embeddingModelReady: 'Embedding model (MiniLM) is ready for semantic search.',
        embeddingModelMissing:
            'Embedding model not loaded. Semantic RAG will use keyword fallback.',
        enableSemanticRag: 'Semantic RAG Search',
        enableSemanticRagHint:
            'Use vector embeddings for more accurate grow-log context retrieval instead of keyword matching.',
        // NLP Models
        sentimentModelReady: 'Sentiment analysis model is ready.',
        sentimentModelMissing: 'Sentiment model not loaded.',
        summarizationModelReady: 'Summarization model is ready.',
        summarizationModelMissing: 'Summarization model not loaded.',
        zeroShotTextModelReady: 'Query classification model is ready.',
        zeroShotTextModelMissing: 'Query classification model not loaded.',
        enableSentiment: 'Journal Sentiment Analysis',
        enableSentimentHint:
            'Analyze the emotional tone of journal entries to track grower mood and detect patterns.',
        enableSummarization: 'Text Summarization',
        enableSummarizationHint:
            'Condense long grow logs and mentor chat histories into concise summaries.',
        enableQueryClassification: 'Smart Query Routing',
        enableQueryClassificationHint:
            'Automatically categorize questions to improve AI response relevance.',
        // Eco Mode
        ecoMode: 'Eco Mode',
        ecoModeHint:
            'Force WASM backend and smallest models to reduce CPU/GPU usage by up to 70%. Ideal for low-end devices or battery savings.',
        ecoModeForced: 'Force Eco Mode',
        ecoModeForcedHint:
            'Always run in eco mode regardless of battery or memory state. Overrides automatic detection.',
        batteryGatingToast:
            'Battery at {{level}}% -- local AI paused, routing to cloud/heuristics.',
        ecoAutoActivatedToast: 'Eco mode auto-activated due to low battery (<25%).',
        ecoAutoDeactivatedToast:
            'Battery recovered -- eco mode deactivated, returning to hybrid mode.',
        oomPressureToast:
            'Memory pressure ({{percent}}% heap) -- {{level}}: workers terminated to prevent crash.',
        batteryStatusLabel: 'Battery',
        gpuStatusAvailable: 'GPU: Available',
        gpuStatusGated: 'GPU: Paused (battery)',
        ecoStatusActive: 'Eco: Active',
        ecoStatusInactive: 'Eco: Inactive',
        // OPFS Model Cache
        opfsCacheTitle: 'ML Model Cache (OPFS)',
        opfsAvailable: 'OPFS Available',
        opfsUnavailable: 'OPFS Unavailable -- models will re-download on cold start',
        opfsCachedModels: 'Cached models: {{count}}',
        opfsCacheSize: 'Cache size: {{size}}',
        opfsClearCache: 'Clear Model Cache',
        opfsClearCacheConfirm: 'Models will be re-downloaded on next use.',
        persistentStorageGranted: 'Persistent storage: Granted',
        persistentStorageDenied: 'Persistent storage: Not granted (browser may evict data)',
        // Persistent Cache
        enablePersistentCache: 'Persistent Inference Cache',
        enablePersistentCacheHint:
            'Store AI responses in IndexedDB so repeat queries return instantly, even after reloading the app.',
        persistentCacheSize: 'Cached responses: {{value}}',
        clearPersistentCache: 'Clear Inference Cache',
        // Telemetry
        enableTelemetry: 'Local AI Telemetry',
        enableTelemetryHint:
            'Track inference speed, token throughput, and model usage locally. No data leaves the device.',
        telemetryInferences: 'Total inferences: {{value}}',
        telemetryAvgLatency: 'Avg latency: {{value}} ms',
        telemetryAvgSpeed: 'Avg speed: {{value}} tok/s',
        telemetryCacheHitRate: 'Cache hit rate: {{value}}%',
        telemetrySuccessRate: 'Success rate: {{value}}%',
        telemetryPeakSpeed: 'Peak speed: {{value}} tok/s',
        // Advanced
        inferenceTimeout: 'Inference Timeout',
        inferenceTimeoutHint: 'Maximum time in seconds to wait for a single local AI response.',
        maxCacheSize: 'Max Cache Entries',
        maxCacheSizeHint: 'Maximum number of cached inference results stored in IndexedDB.',
        // Progressive Quantization
        quantizationLevel: 'Model Quantization',
        quantizationLevelHint:
            'Controls model precision and size. Auto selects the best option based on your GPU and memory. q4f16 uses 4-bit float16 for high-end GPUs, q4 uses lightweight 0.5B model for broad compatibility.',
        quantAuto: 'Auto (VRAM-based)',
        quantQ4f16: 'q4f16 (Premium, 1.5B)',
        quantQ4: 'q4 (Standard, 0.5B)',
        quantNone: 'None (Full precision)',
        quantActiveProfile: 'Active profile: {{sizeTier}} {{quantLevel}} — ~{{savings}}% savings',
        // Model Status Section
        modelStatusTitle: 'Model Status Overview',
        modelsLoaded: '{{loaded}} of {{total}} models ready',
        // Health & Device
        healthStatus: 'AI Health: {{value}}',
        deviceClass: 'Device class: {{value}}',
        // Language Detection
        langDetectionReady: 'Language detection model is ready.',
        langDetectionMissing: 'Language detection model not loaded.',
        // Image Similarity
        imgSimilarityReady: 'Image similarity (CLIP features) is ready.',
        imgSimilarityMissing: 'Image similarity model not loaded.',
        // Performance Alerts
        perfDegradedWarning:
            'Local AI is running slowly ({{tokPerSec}} tok/s). Consider closing other tabs or switching to a lighter model.',
        perfDegradedDowngrade:
            'Inference speed has dropped. Switching to a lighter model is recommended.',
        perfDegradedCloseTabs:
            'Inference speed has dropped. Closing unused tabs may free GPU memory.',
        // Error Messages (detailed, stage-specific)
        errorModelDownload: 'Model download failed. Check your connection and free storage.',
        errorQuotaExceeded:
            'Not enough storage space ({{available}} MB free, ~{{required}} MB needed). Free up space and try again.',
        errorDeviceLost: 'GPU connection lost. The model will be reloaded automatically.',
        errorInferenceTimeout: 'AI inference timed out. Falling back to quick analysis.',
        errorNetworkRequired: 'Initial model download requires an internet connection.',
        errorMemoryPressure: 'Device memory is low. Using lightweight analysis mode.',
        errorBatteryLow: 'Battery below 15%. GPU acceleration paused to save power.',
        errorModelCorrupted: 'Cached model data appears corrupted. Re-downloading...',
        // Warnings & Info
        warningFallbackActive: 'Using quick analysis (offline mode)',
        warningMobileData: 'This will download approximately {{size}} MB. Continue on mobile data?',
        warningMobileDataTitle: 'Large Download',
        warningMobileDataConfirm: 'Download',
        warningMobileDataCancel: 'Cancel',
        infoUsingLocal: 'Running locally on your device',
        infoUsingCloud: 'Using cloud AI',
        infoUsingHeuristic: 'Using quick analysis',
        // Download Progress Stages
        downloadStageDownloading: 'Downloading model...',
        downloadStageInitializing: 'Initializing model...',
        downloadStageReady: 'Model ready',
        downloadStageFailed: 'Download failed',
        downloadCancelButton: 'Cancel download',
        downloadRetryButton: 'Retry download',
        // Storage Info
        storageAvailable: 'Available storage: {{value}} MB',
        storageInsufficient: 'Insufficient storage for model download',
    },
    localAiDiag: {
        reasons: {
            active: 'WebLLM is active and running on GPU.',
            'insecure-context': 'WebGPU requires a secure context (HTTPS or localhost).',
            'no-webgpu-api': 'This browser does not support WebGPU.',
            'no-gpu-adapter': 'No compatible GPU adapter was found.',
            'vram-insufficient': 'Not enough GPU memory (VRAM) for the selected model.',
            'no-model-profile': 'No model profile matches the current device capabilities.',
            'force-wasm-override': 'WebGPU disabled — Force WASM is enabled in settings.',
            'browser-unsupported': 'Your browser does not support the required WebGPU features.',
            'adapter-request-timeout': 'GPU adapter request timed out after 5 seconds.',
            'unknown-error': 'An unexpected error occurred during WebGPU initialization.',
        },
    },
    general: {
        title: 'General Settings',
        language: 'Language',
        theme: 'Theme',
        themes: {
            midnight: 'Midnight',
            forest: 'Forest',
            purpleHaze: 'Purple Haze',
            desertSky: 'Desert Sky',
            roseQuartz: 'Rose Quartz',
            rainbowKush: 'Rainbow Kush',
            ogKushGreen: 'OG Kush Green',
            runtzRainbow: 'Runtz Rainbow',
            lemonSkunk: 'Lemon Skunk',
        },
        fontSize: 'Font Size',
        fontSizes: {
            sm: 'Small',
            base: 'Normal',
            lg: 'Large',
        },
        defaultView: 'Default View on Startup',
        installApp: 'Install App',
        installAppDesc:
            'Install CannaGuide 2025 on your device for a native-app experience, including offline access.',
        uiDensity: 'UI Density',
        uiDensities: {
            comfortable: 'Comfortable',
            compact: 'Compact',
        },
        dyslexiaFont: 'Dyslexia-Friendly Font',
        dyslexiaFontDesc: 'Uses the Atkinson Hyperlegible font for improved readability.',
        reducedMotion: 'Reduced Motion',
        reducedMotionDesc: 'Disables or reduces animations and motion-based effects.',
        highContrastMode: 'High Contrast Mode',
        highContrastModeDesc: 'Boosts contrast and edge definition for critical UI surfaces.',
        colorblindMode: 'Colorblind Mode',
        colorblindModeDesc: 'Adjusts app colors for different types of color vision deficiency.',
        colorblindModes: {
            none: 'None',
            protanopia: 'Protanopia (Red-Blind)',
            deuteranopia: 'Deuteranopia (Green-Blind)',
            tritanopia: 'Tritanopia (Blue-Blind)',
        },
    },
    languages: {
        en: 'English',
        de: 'German',
        es: 'Spanish',
        fr: 'French',
        nl: 'Dutch',
    },
    tts: {
        title: 'Voice & Speech',
        ttsOutput: 'Speech Output (Text-to-Speech)',
        voiceControlInput: 'Voice Control (Input)',
        ttsEnabled: 'Enable Text-to-Speech',
        ttsEnabledDesc: 'Adds buttons to have app content read aloud.',
        voice: 'Voice',
        noVoices: 'No voices available for the current language.',
        rate: 'Speech Rate',
        pitch: 'Pitch',
        volume: 'Volume',
        highlightSpeakingText: 'Highlight Speaking Text',
        highlightSpeakingTextDesc: 'Visually highlights the block of text currently being read.',
        testVoice: 'Test Voice',
        testVoiceSentence: 'This is a test of the selected voice.',
        voiceControl: {
            browserSpeechConsent: 'Browser speech processing',
            browserSpeechConsentDesc:
                'Allow the browser speech service to process microphone audio. You can revoke this permission at any time; Local-Only Mode still blocks browser speech.',
            allowBrowserSpeechConsent: 'Review and allow',
            revokeBrowserSpeechConsent: 'Revoke permission',
            enabled: 'Enable Voice Control',
            enabledDesc:
                "Control the app using simple voice commands. They use your browser's speech recognition, which some browsers process online; Local-Only Mode turns them off.",
            hotwordEnabled: 'Always-On Hotword',
            hotwordEnabledDesc:
                'Keeps the microphone ready for hands-free wake words when supported by the browser.',
            continuousListening: 'Continuous Listening',
            continuousListeningDesc:
                'Keeps listening after each command so you can chain multiple voice commands without reactivating.',
            confirmationSound: 'Confirmation Sounds',
            confirmationSoundDesc:
                'Plays a short sound when a voice command is successfully recognized.',
            offlineStt: 'Offline Speech Recognition',
            offlineSttDesc:
                'Uses Whisper-Tiny (75 MB) for on-device speech recognition when offline. First use requires a one-time model download.',
            offlineSttStatus: 'Model Status',
            offlineSttReady: 'Ready',
            offlineSttLoading: 'Loading...',
            offlineSttNotLoaded: 'Not loaded',
            offlineSttUnavailable: 'Not supported in this browser',
        },
        commands: {
            title: 'Command Reference',
            description:
                'Here is a list of commands you can use when voice control is active. Simply start with "Go to..." or "Search for...".',
            searchPlaceholder: 'Search commands...',
            groups: {
                navigation: 'Navigation',
                strains: 'Strains',
                plants: 'Plants',
            },
            goTo: 'Go to {{view}}',
            searchFor: 'Search for [strain name]',
            resetFilters: 'Reset filters',
            showFavorites: 'Show favorites',
            waterAll: 'Water all plants',
        },
        readThis: 'Read this section aloud',
        play: 'Play',
        pause: 'Pause',
        next: 'Next',
        stop: 'Stop',
    },
    voice: {
        wakeWord: {
            title: 'Wake-Word Engine',
            engine: 'Wake-Word Engine',
            engineDesc: 'Choose the engine that listens for the wake word.',
            regex: 'Regex (built-in)',
            porcupine: 'Porcupine (WASM)',
            accessKey: 'Porcupine Access Key',
            accessKeyDesc: 'Your Picovoice access key. Stored encrypted locally.',
            accessKeyPlaceholder: 'Enter Porcupine access key...',
            keyword: 'Wake Keyword',
        },
        cloudTts: {
            title: 'Cloud TTS (optional)',
            enabled: 'Enable Cloud TTS',
            enabledDesc: 'Use a cloud text-to-speech provider for higher voice quality.',
            provider: 'Provider',
            apiKey: 'API Key',
            apiKeyDesc: 'Your provider API key. Encrypted locally, never sent to our servers.',
            apiKeyPlaceholder: 'Enter API key...',
            privacyNote: 'Your API key is encrypted locally. No data is sent to our servers.',
        },
        advanced: {
            title: 'Advanced Voice Options',
            workerEnabled: 'Voice Worker (off-thread)',
            workerEnabledDesc:
                'Process voice commands in a background worker. Enables dynamic waveform and smoother UI.',
            analyticsEnabled: 'Voice Analytics (opt-in)',
            analyticsEnabledDesc:
                'Collect anonymous usage statistics. No transcripts or personal data are stored.',
            refreshStats: 'Refresh Stats',
            export: 'Export',
            clear: 'Clear',
            totalCommands: 'Total Commands',
            successRate: 'Success Rate',
            avgLatency: 'Avg Latency',
            hotwordCount: 'Hotword Detections',
        },
    },
    strains: {
        title: 'Strains View Settings',
        defaultSort: 'Default Sort Order',
        defaultViewMode: 'Default View Mode',
        strainsPerPage: 'Items Per Page',
        viewModes: {
            list: 'List',
            grid: 'Grid',
        },
        visibleColumns: 'Visible Columns (List View)',
        visibleColumnsDesc: 'Choose which data columns to display in the list view.',
        columns: {
            type: 'Type',
            thc: 'THC',
            cbd: 'CBD',
            floweringTime: 'Flowering Time',
        },
        sortKeys: {
            name: 'Name',
            thc: 'THC',
            cbd: 'CBD',
            floweringTime: 'Flowering Time',
            difficulty: 'Difficulty',
            type: 'Type',
            yield: 'Yield',
            height: 'Height',
        },
        sortDirections: {
            asc: 'Ascending',
            desc: 'Descending',
        },
        defaults: {
            title: 'Defaults & Behavior',
            prioritizeTitle: 'Prioritize My Strains & Favorites',
            prioritizeDesc: 'Always show your custom and favorite strains at the top of the list.',
            sortDirection: 'Sort Direction',
        },
        listView: {
            title: 'List View Customization',
            description: 'Customize the columns displayed in the list view.',
        },
        advanced: {
            title: 'Advanced Features',
            genealogyLayout: 'Default Genealogy Layout',
            genealogyDepth: 'Default Genealogy Initial Depth',
            aiTipsExperience: 'Default AI Tips Experience Level',
            aiTipsFocus: 'Default AI Tips Focus',
        },
    },
    plants: {
        title: 'Plants & Simulation',
        realtimeEngine: 'Real-Time Engine',
        behavior: 'Simulation Behavior',
        calibration: 'Environmental Calibration',
        physics: 'Advanced Simulation Physics (Expert)',
        showArchived: 'Show Completed Grows',
        showArchivedDesc: 'Displays finished/harvested plants on the dashboard.',
        archivedHiddenTitle: 'Archived grow hidden',
        archivedHiddenDesc:
            'This slot contains a finished grow that is currently hidden for a cleaner live dashboard.',
        inspectArchived: 'Inspect archived grow',
        autoGenerateTasks: 'Auto-Generate Tasks',
        autoGenerateTasksDesc: 'Automatically create tasks for actions like watering.',
        realtimeSimulation: 'Real-time Simulation',
        realtimeSimulationDesc: 'The plant simulation continues to run in the background.',
        autoJournaling: 'Auto-Journaling',
        logStageChanges: 'Log stage changes',
        logProblems: 'Log problems',
        logTasks: 'Log tasks',
        simulationProfile: 'Simulation Profile',
        simulationProfileDesc:
            'Applies a documented response curve set for environment stress, nutrient volatility, pest pressure, and post-harvest precision while keeping the timeline strictly real-time.',
        simulationProfiles: {
            beginner: 'Beginner',
            intermediate: 'Intermediate',
            expert: 'Expert',
        },
        pestPressure: 'Pest Pressure',
        pestPressureDesc:
            'Feeds a non-linear pest pressure curve. Low values stay forgiving; high values escalate outbreak probability much faster.',
        nutrientSensitivity: 'Nutrient Sensitivity',
        nutrientSensitivityDesc: 'How strongly the plant reacts to nutrient imbalances.',
        environmentalStability: 'Environmental Stability',
        environmentalStabilityDesc:
            'Drives a deterministic instability curve for daily temperature and humidity drift. Lower values amplify swings sharply instead of linearly.',
        leafTemperatureOffset: 'Leaf Temperature Offset (°C)',
        leafTemperatureOffsetDesc:
            'Simulates how much cooler (negative) or warmer (positive) the leaves are than the ambient air. Directly impacts VPD calculation.',
        lightExtinctionCoefficient: 'Light Penetration (k-value)',
        lightExtinctionCoefficientDesc:
            'Controls how well light penetrates the canopy. A lower value means better penetration. Affects lower leaf photosynthesis.',
        nutrientConversionEfficiency: 'Nutrient Conversion Efficiency',
        nutrientConversionEfficiencyDesc:
            'How efficiently the plant converts absorbed nutrients into biomass. A higher value means more growth for the same amount of nutrients.',
        stomataSensitivity: 'Stomata Sensitivity',
        stomataSensitivityDesc:
            'Controls how quickly the plant closes its stomata in high VPD conditions to conserve water. A higher value means higher drought tolerance.',
        altitudeM: 'Grow Altitude',
        altitudeMDesc:
            'Applies barometric VPD correction based on the elevation of your grow room above sea level.',
        growTech2026: '2026 Grow Technologies',
        dynamicLighting: 'Dynamic Lighting',
        dynamicLightingDesc:
            'Enable spectrum-adaptive lighting that automatically adjusts LED output (blue for veg, red for flower) based on the current growth phase and VPD.',
        enableAeroponics: 'Aeroponics Mode',
        enableAeroponicsDesc:
            'Activates aeroponic-specific simulation parameters: faster nutrient uptake, reduced water usage model, and mist-cycle timing.',
        co2Enrichment: 'CO2 Enrichment Simulation',
        co2EnrichmentDesc:
            'Enables CO2 enrichment effects in the simulation engine. Set target ppm for yield calculations.',
        co2TargetPpm: 'CO2 Target (ppm)',
        smartFertigationAlerts: 'Smart Fertigation Alerts',
        smartFertigationAlertsDesc:
            'Receive automated alerts when pH or EC drifts outside optimal ranges based on real-time sensor data.',
    },
    notifications: {
        title: 'Notifications',
        enableAll: 'Enable All Notifications',
        enableAllDesc: 'Master switch for browser and service worker grow alerts.',
        browserBlocked:
            'Browser notifications are blocked. Please allow notifications in your browser settings to receive grow alerts.',
        browserUnsupported: 'This browser does not support push notifications.',
        permissionNotGranted: 'Notification permission was not granted. Notifications remain off.',
        permissionRequestFailed:
            'Could not request notification permission. Notifications remain off. You can try again.',
        stageChange: 'Stage Change',
        problemDetected: 'Problem Detected',
        harvestReady: 'Harvest Ready',
        newTask: 'New Task',
        lowWaterWarning: 'Low Water Warning',
        phDriftWarning: 'pH Drift Warning',
        quietHours: 'Quiet Hours',
        enableQuietHours: 'Enable Quiet Hours',
        quietHoursDesc: 'Notifications will be silenced during this time.',
        quietHoursStart: 'Quiet Hours Start',
        quietHoursEnd: 'Quiet Hours End',
    },
    defaults: {
        title: 'Defaults',
        growSetup: 'Default Grow Setup',
        export: 'Default Export Format',
        journalNotesTitle: 'Default Journal Notes',
        wateringNoteLabel: 'Note for Watering',
        feedingNoteLabel: 'Note for Feeding',
    },
    data: {
        title: 'Data Management',
        storageInsights: 'Storage Insights',
        dbStore: {
            title: 'IndexedDB Store Details',
            loading: 'Loading store data...',
            empty: 'Store information unavailable.',
        },
        offlineQueue: {
            title: 'Offline Action Queue',
            description:
                'Actions saved while offline are replayed locally when you are back online. This is separate from cloud Gist sync.',
            loading: 'Loading queue...',
            count: '{{count}} action(s) saved',
            refresh: 'Refresh',
            retrySync: 'Retry sync',
            syncing: 'Requesting sync...',
            syncRequested: 'Background sync requested. Queued actions will replay shortly.',
            syncUnavailable:
                'Background sync is not available in this browser. Actions replay when the app regains focus online.',
            clear: 'Clear queue',
            clearConfirmTitle: 'Clear offline queue?',
            clearConfirmText:
                'Remove all queued offline actions? Unsynced changes that depend on the queue may not replay.',
            clearConfirmButton: 'Clear queue',
            clearSuccess: 'Offline action queue cleared.',
            clearError: 'Could not clear the offline queue.',
            actionJournal: 'Journal entry',
            blocked: 'Not replayable — retained for review',
        },
        crdtDocSize: 'CRDT Document',
        crdtFallback: 'CRDT sync in fallback mode (LWW). Offline merge disabled.',
        crdtSizeWarning: 'CRDT document exceeds 1 MB. Consider running storage cleanup.',
        backupAndRestore: 'Backup & Restore',
        dangerZone: 'Danger Zone',
        importData: 'Import Data',
        importDataDesc:
            'Restore an app backup from a JSON file. This will overwrite all current data.',
        importConfirmTitle: 'Confirm Import',
        importConfirmText:
            'Are you sure? All of your current data will be replaced by the contents of the selected file. This action cannot be undone.',
        importConfirmButton: 'Import & Overwrite',
        importSuccess: 'Data imported successfully. The app will now reload.',
        importError: 'Import failed. Please ensure it is a valid backup file.',
        importNewerVersion:
            'This backup was made with a newer version of CannaGuide. Reload the app to get the newer version, then import the backup again. Nothing was changed.',
        setAside: {
            title: 'Saved data set aside',
            description:
                'CannaGuide could not load this saved data, so it kept a copy instead of deleting it. Download the copy to keep it safe; the download leaves out the app PIN and the sync key, so keep the sync key somewhere else as well. Restore replaces your current data with it and works only if this version can read it.',
            download: 'Download copy',
            restore: 'Restore',
        },
        restoreBlocked: 'Data restore is temporarily blocked by a safe recovery operation.',
        resetError: 'Data reset could not be completed. Your saved data was not changed.',
        sliceResetError: 'This data section could not be reset. Your saved data was not changed.',
        growExportTitle: 'Per-Grow Backup',
        growExportDesc: 'Export "{{name}}" with {{count}} plants as a portable JSON file.',
        exportGrow: 'Export This Grow',
        importGrow: 'Import Grow',
        growImportDesc: 'Import a previously exported grow file (v2.0 format).',
        growImportSuccess: 'Grow "{{name}}" imported successfully.',
        growImportError: 'Import failed. Please ensure it is a valid grow export file (v2.0).',
        growImportLimit:
            'Import refused: you already have the maximum of {{max}} grows. Remove a grow first.',
        growImportAlreadyPresent: 'Import refused: the plants in this file are already in the app.',
        growImportPlantLimit:
            'Import refused: there are not enough free plant slots for the plants in this file. At most three plants can be grown at the same time.',
        totalUsage: 'Total Usage',
        lastBackup: 'Last Backup',
        noBackup: 'No backup created yet',
        autoBackup: 'Automatic Backup',
        persistenceTitle: 'Persistence & Snapshotting',
        persistenceInterval: 'Save cadence',
        backupOptions: {
            off: 'Off',
            daily: 'Daily',
            weekly: 'Weekly',
        },
        persistenceOptions: {
            fast: 'Fast (0.5s)',
            balanced: 'Balanced (1.5s)',
            batterySaver: 'Battery Saver (5s)',
        },
        localOnlyBadge: 'Local Only',
        localOnlyDesc: 'All your data lives on this device. No account needed — ever.',
        sync: {
            title: 'One-Tap Cloud Sync',
            description:
                'Back up & restore your entire app state via anonymous GitHub Gist. No account or sign-up required.',
            unavailableDescription: 'Cloud sync is temporarily unavailable.',
            pushButton: 'Push to Cloud',
            pullButton: 'Pull from Cloud',
            pushSuccess: 'All data synced to Gist successfully.',
            pullSuccess: 'Data restored from Gist. The app will reload.',
            pushFailed: 'Sync push failed (HTTP {{status}}).',
            pullFailed: 'Sync pull failed (HTTP {{status}}).',
            noSyncFile: 'No CannaGuide sync data found in this Gist.',
            invalidPayload: 'The Gist data is corrupted or not a valid CannaGuide backup.',
            invalidGistUrl: 'Invalid Gist URL or ID.',
            lastSynced: 'Last synced',
            never: 'Never',
            gistIdLabel: 'Gist ID',
            gistIdPlaceholder: 'Paste Gist URL or ID to restore',
            enableSync: 'Enable Cloud Sync',
            disableSync: 'Disable Cloud Sync',
            enabled: 'Enabled',
            disabled: 'Disabled',
            confirmPull: 'This will overwrite ALL current data with the Gist backup. Continue?',
            confirmPullTitle: 'Restore from Cloud?',
            syncing: 'Syncing...',
            connected: 'Connected to Gist',
            blockedByLocalOnly:
                'Cloud sync is disabled while Local-Only Mode is active. Disable Local-Only Mode in Privacy & Security to use cloud sync.',
            temporarilyUnavailable:
                "We found a bug that would make every sync fail immediately, so this feature is switched off until it's fixed. No sync data reaches GitHub in the meantime.",
            gistSecurityWarning:
                'Your data is stored in an unlisted GitHub Gist. While encrypted, the Gist URL is publicly accessible if known. Enable E2EE below for protection.',
            encryptionKeyRequired:
                'This backup is encrypted. Please provide the encryption key to restore it.',
            e2ee: {
                title: 'End-to-End Encryption',
                description:
                    'Encrypt your backup before uploading. Without the key, your Gist data is unreadable — even to GitHub.',
                active: 'E2EE active — backups are encrypted',
                generateKey: 'Generate Encryption Key',
                keyGenerated:
                    'Encryption key generated. Save it securely — you need it to restore backups on other devices.',
                showKey: 'Show Key',
                hideKey: 'Hide Key',
                copyKey: 'Copy Key',
                keyCopied: 'Encryption key copied to clipboard.',
            },
            conflictTitle: 'Sync Conflict Detected',
            conflictDescription:
                'Your local data and the cloud version have divergent changes. Choose how to resolve:',
            localChanges: 'Local only',
            remoteChanges: 'Remote only',
            conflictingItems: 'Conflicting',
            merge: 'Smart Merge',
            keepLocal: 'Keep Local',
            useCloud: 'Use Cloud',
            viewDetails: 'View Details',
            pendingSync: 'Sync pending -- will retry when online...',
            synced: 'Synced at {{time}}',
            syncError: 'Sync failed',
            statusIdle: 'Not synced',
            keepLocalConfirm:
                'This will discard all remote changes and push your local state to the cloud. This cannot be undone.',
            useCloudConfirm:
                'This will discard all local-only changes and replace your data with the cloud version. This cannot be undone.',
            migrating: 'Migrating old sync format -- app will reload...',
        },
        replayOnboarding: 'Show Tutorial Again',
        replayOnboardingConfirm:
            'This will show the welcome tutorial on the next app start. Continue?',
        replayOnboardingSuccess: 'Tutorial will be shown on next start.',
        resetPlants: 'Reset Plants',
        resetPlantsConfirm:
            'Are you sure you want to delete all your current plants? This action cannot be undone.',
        resetPlantsSuccess: 'All plants have been reset.',
        resetAll: 'Reset All App Data',
        resetAllConfirm:
            'WARNING: This will permanently delete all your plants, settings, favorites, and custom strains. Are you absolutely sure?',
        resetAllConfirmInput: "To confirm, please type '{{phrase}}'.",
        resetAllConfirmPhrase: 'delete all data',
        resetAllSuccess: 'All app data has been reset. The app will now reload.',
        exportAll: 'Export All Data',
        exportAsJson: 'Export as JSON',
        exportAsXml: 'Export as XML',
        exportConfirm: 'Are you sure you want to export all your app data as a backup?',
        exportSuccess: 'All data exported successfully!',
        exportError: 'Export failed.',
        clearArchives: 'Clear AI Archives',
        clearArchivesDesc: 'Deletes all saved responses from the AI Mentor and Advisor.',
        clearArchivesConfirm: 'Are you sure you want to delete all your saved AI responses?',
        clearArchivesSuccess: 'All AI archives have been cleared.',
        clearArchivesError:
            'An older copy of your data still holds the AI answers. Please clear the archives again.',
        runCleanup: 'Run Storage Cleanup Now',
        runCleanupDesc:
            'Automatically archives old grow logs and removes older photos that no journal entry uses to free up space. Photos in your journal are kept.',
        cleanupRunning: 'Cleaning up storage...',
        cleanupSuccess:
            'Storage cleanup complete. Removed {{count}} unused photos and archived older logs.',
        cleanupError: 'Storage cleanup failed. Please try again.',
        storageWarningTitle: 'Storage getting full.',
        storageWarningBody: 'Consider running cleanup soon to avoid save failures.',
        storageCriticalTitle: 'Storage critically full.',
        storageCriticalBody: 'Run cleanup now to reduce the risk of IndexedDB quota errors.',
        storageCalculating: 'Calculating storage...',
        storageUnavailable: 'Storage information unavailable.',
        storageUsage: 'Storage Usage',
        storageBreakdown: {
            plants: 'Plant Data & Journals',
            images: 'Saved Photos',
            archives: 'AI Archives',
            customStrains: 'Custom Strains',
            savedItems: 'Saved Items',
        },
        sliceReset: {
            title: 'Reset Individual Sections',
            desc: 'Reset a single data section to its factory defaults without affecting other data.',
            confirmTitle: 'Reset "{{slice}}"?',
            confirmText:
                'This will permanently delete all data in the "{{slice}}" section and reload the app. This cannot be undone.',
            confirmButton: 'Reset & Reload',
            slices: {
                simulation: 'Plants & Simulation',
                genealogy: 'Genealogy Cache',
                sandbox: 'Sandbox Experiments',
                favorites: 'Favorites',
                notes: 'Strain Notes',
                archives: 'AI Archives',
                savedItems: 'Saved Items',
                knowledge: 'Knowledge Progress',
                breeding: 'Breeding Data',
                userStrains: 'Custom Strains',
            },
        },
        gdprTitle: 'Privacy (GDPR/DSGVO)',
        gdprExport: 'Export All Personal Data',
        gdprExportDesc: 'Download a complete copy of all data (Art. 20 GDPR).',
        gdprExportError:
            'Not all stored data could be read, so no export was created -- your data is unchanged. Close other CannaGuide tabs or restart the app, then try again.',
        gdprErase: 'Erase All Data',
        gdprEraseDesc:
            'Permanently delete ALL data from this device (Art. 17 GDPR). This cannot be undone.',
        gdprEraseWarning:
            'This will permanently delete ALL databases, local storage, caches, and service workers. Type DELETE ALL to confirm.',
        gdprEraseConfirmPlaceholder: 'DELETE ALL',
        gdprSelectiveTitle: 'Selective Database Deletion',
        gdprSelectiveDesc:
            'Delete individual databases instead of all data at once (Art. 17 GDPR partial erasure).',
        gdprSelectiveDelete: 'Delete',
        gdprSelectiveConfirm:
            'Are you sure you want to delete the database "{{name}}"? This cannot be undone.',
        gdprSelectiveSuccess: 'Database "{{name}}" deleted successfully.',
        gdprSelectiveError: 'Failed to delete database "{{name}}".',
        gdprSelectiveDeleteDesc:
            'Delete individual databases instead of all data at once (Art. 17 GDPR partial erasure).',
        singleDbDeleteFail: 'Failed to delete {{db}}.',
        singleDbDeleteSuccess: '{{db}} deleted. Reloading...',
    },
    privacy: {
        title: 'Privacy & Security',
        localOnlyMode: 'Local-Only Mode',
        localOnlyModeDesc:
            "Keeps your data on this device and your local network. While it is on, CannaGuide sends no error reports and no cloud AI or cloud text-to-speech requests, skips online strain lookups and community sharing, connects MQTT sensors only to brokers on your local network, turns off voice commands and dictation, because the browser's speech recognition may process audio online, and downloads no local AI models: the ones already on this device keep working. That includes the chat model (WebLLM). The image generator does not start in this mode. A download running when you switch it on is stopped, but a file already in progress may still arrive.",
        localOnlyModeActive:
            'Local-Only Mode is active. Error reports, cloud AI, cloud text-to-speech, online strain lookups, community sharing, voice commands, dictation and new local AI model downloads are off, and MQTT is limited to your local network. The image generator does not start in this mode. Turn this off to restore cloud features.',
        requirePin: 'Require PIN on Launch',
        requirePinDesc: 'Protect your app with a 4-digit PIN.',
        setPin: 'Set/Change PIN',
        setPinDesc: 'Store a local 4-digit unlock PIN for app startup protection.',
        pinPlaceholder: 'Enter 4 digits',
        savePin: 'Save PIN',
        clearPin: 'Remove PIN',
        clearAiHistory: 'Clear AI History on Exit',
        clearAiHistoryDesc:
            'Deletes the saved answers of the AI Mentor, the Advisor and the local AI the next time the app starts.',
        unlockTitle: 'Unlock CannaGuide',
        unlockDesc: 'Enter your 4-digit PIN to continue.',
        unlockFailed: 'PIN incorrect. Try again.',
        unlockButton: 'Unlock',
    },
    about: {
        title: 'About the App',
        projectInfo: 'Project Info & README',
        version: 'Version',
        update: {
            title: 'App updates',
            check: 'Check for updates',
            checking: 'Checking for updates...',
            upToDate: 'You have the latest version.',
            available: 'Version {{version}} is available.',
            notes: 'Release notes',
            download: 'Download update',
            downloading: 'Downloading and verifying... {{percent}}%',
            downloadingUnknown: 'Downloading and verifying...',
            ready: 'Version {{version}} is downloaded and its signature is verified. Installing saves your latest changes, replaces the app and restarts it.',
            install: 'Install and restart',
            cancel: 'Cancel download',
            cancelled: 'The update request was stopped.',
            offline: 'You are offline. Connect to the internet to check for updates.',
            installing: 'Saving your data and installing...',
            error: 'The update failed: {{message}}',
            notSaved:
                'Your latest changes could not be saved, so the update was not installed. Try again.',
            localOnly: 'Local-only mode is on, so the app does not contact the update server.',
            notification:
                'CannaGuide {{version}} is available. Install it under Settings > About the App.',
        },
        whatsNew: {
            title: "What's New in v1.12",
            items: {
                ai: 'Gemini keys: The new keys starting with "AQ." are accepted. Saved keys are no longer deleted after 90 days, and a new Gemini key replaces the saved one only after it passed a test.',
                watering:
                    'Watering: "Water All Plants" asks before it writes, from the command palette, by voice and on the dashboard.',
                localAi:
                    'Local AI: If an on-device model cannot run, you get an answer from built-in rules, marked as rule-based, instead of an error.',
                privacy:
                    'Privacy: Photo diagnosis and strain images ask for your consent before data goes to Google, and the microphone is no longer opened while the app is speaking.',
                data: 'Your data: Seed Vault dates show the day you picked, PDF exports with tables work again, and the desktop app shows a recovery screen instead of starting empty when it cannot open your data.',
            },
        },
        techStack: {
            title: 'Technology Stack',
            geminiLabel: 'AI:',
            gemini: 'Optional cloud providers with your own key (Google Gemini, OpenAI, xAI, Anthropic); of these, only Gemini does photo diagnosis and strain images. On-device models and built-in rules work without a key.',
            react: 'React 19 + TypeScript (strict), Redux Toolkit, Zustand, RTK Query, 9 cannabis themes.',
            indexedDb: 'Dual IndexedDB persistence for offline-first use.',
            webWorkersLabel: 'Web Workers:',
            webWorkers:
                'Heavy work such as the plant simulation, genealogy, AI inference and image analysis runs in Web Workers behind a typed message bus.',
        },
        credits: {
            title: 'Acknowledgements & Links',
            phosphorLabel: 'Phosphor Icons:',
            phosphor: 'Icons provided by Phosphor Icons.',
            dataProvidersLabel: 'Data Providers:',
            strainProviders:
                'The bundled strain catalog is local. Online enrichment is switched off in this build. Kushy stays a static offline dataset.',
            webLlmOnnxLabel: 'WebLLM / ONNX:',
            corsProxiesLabel: 'CORS Proxies:',
            corsProxies:
                'This build does not relay strain searches through third-party CORS proxies.',
            transformersJs:
                'On-device NLP and embeddings via Transformers.js (Xenova/Hugging Face).',
            webLlm: 'Local LLM inference via WebLLM (MLC AI).',
            onnx: 'ML runtime by ONNX Runtime Web.',
            radixUi: 'Accessible UI primitives by Radix UI.',
            recharts: 'Chart visualizations by Recharts and D3.js.',
            tailwind: 'Utility-first styling by Tailwind CSS.',
            vite: 'Build tooling by Vite and TurboRepo.',
        },
        githubLinkText: 'View Project on GitHub',
        devJourney: {
            title: 'Development Journey',
            content:
                'CannaGuide grows step by step with AI-assisted development. The first prototype was built in Google AI Studio and exported to GitHub. Development has continued there since, with AI assistants for code and advice. The web app runs on GitHub Pages, Vercel and Cloudflare Pages; desktop builds are on GitHub Releases.',
        },
        disclaimer: {
            title: 'Disclaimer',
            content:
                'All information in this app is for educational and entertainment purposes only. The cultivation of cannabis is subject to strict legal regulations. Please inform yourself about the laws in your region and always act responsibly and in accordance with the law.',
        },
        readmeContent: {
            header: `
          <h1>🌿 CannaGuide 2025 (English)</h1>
          <p><strong>The Definitive AI-Powered Cannabis Cultivation Companion</strong></p>
          <p>CannaGuide 2025 is your definitive AI-powered digital co-pilot for the entire cannabis cultivation lifecycle. Engineered for both novice enthusiasts and master growers, this state-of-the-art <strong>Progressive Web App (PWA)</strong> guides you from seed selection to a perfectly cured harvest.</p>
        `,
            philosophyTitle: 'Project Philosophy',
            philosophyContent: `
            <blockquote><strong>Offline First</strong>: Your garden doesn't stop when your internet does. The app is built <strong>offline-first</strong>: only cloud AI, speech recognition in some browsers and first-time model downloads need a connection.</blockquote>
            <blockquote><strong>Performance is Key</strong>: A fluid, responsive UI is non-negotiable. Heavy lifting, like the multi-plant simulation, is offloaded to <strong>Web Workers</strong>.</blockquote>
            <blockquote><strong>Data Sovereignty</strong>: Your data is stored on your device; there is no CannaGuide server. You can <strong>export a backup</strong> and restore it.</blockquote>
            <blockquote><strong>AI as a Co-pilot</strong>: AI is optional. Use your own key for Gemini, OpenAI, xAI or Anthropic, or stay with the on-device models and built-in rules.</blockquote>
        `,
            featuresTitle: 'Key Features',
            featuresContent: `
            <h4>1. The Grow Room (<code>Plants</code>)</h4>
            <ul>
                <li><strong>Simulation</strong>: Plant growth simulated around <strong>VPD (Vapor Pressure Deficit)</strong>.</li>
                <li><strong>Photo diagnosis</strong>: Upload a photo for an AI diagnosis. It uses Google Gemini, or a simpler on-device analysis.</li>
                <li><strong>Journal</strong>: Track every action in a filterable journal for each plant.</li>
            </ul>
            <h4>2. The Strain Encyclopedia (<code>Strains</code>)</h4>
            <ul>
                <li><strong>Library</strong>: Details on <strong>776 cannabis strains</strong>.</li>
                <li><strong>Genealogy tree</strong>: See the lineage of a strain.</li>
                <li><strong>Breeding Lab</strong>: Cross seeds you collected into new hybrid strains.</li>
                <li><strong>AI grow tips</strong>: Cultivation advice for a strain.</li>
            </ul>
            <h4>3. The Workshop (<code>Equipment</code>)</h4>
            <ul>
                <li><strong>Setup configurator</strong>: An equipment list from AI, or from built-in rules offline.</li>
                <li><strong>Calculators</strong>: Tools for light, ventilation, nutrients and more.</li>
            </ul>
            <h4>4. The Library (<code>Knowledge</code>)</h4>
            <ul>
                <li><strong>AI Mentor</strong>: Ask growing questions; the answer can use your active plant's data.</li>
                <li><strong>Sandbox</strong>: Run "what-if" scenarios without risking your real plants.</li>
            </ul>
            <h4>5. The Help Desk (<code>Help</code>)</h4>
            <ul>
                <li><strong>Help</strong>: User manual, searchable FAQ, lexicon and visual guides.</li>
            </ul>
            <h4>6. The Command Center (<code>Settings</code>)</h4>
            <ul>
                <li><strong>Settings</strong>: Themes, font sizes, accessibility, AI, privacy and backups.</li>
            </ul>
        `,
            techTitle: 'Technical Deep Dive',
            techContent: `
            <h4>Key technologies</h4>
            <ul>
                <li><strong>Frontend</strong>: React 19 with TypeScript, Tailwind CSS, Vite</li>
                <li><strong>State</strong>: Redux Toolkit with RTK Query, Zustand</li>
                <li><strong>AI</strong>: Gemini, OpenAI, xAI and Anthropic with your own key; WebLLM, Transformers.js and ONNX Runtime Web on the device; built-in rules as the last step</li>
                <li><strong>Concurrency</strong>: Web Workers</li>
                <li><strong>Storage</strong>: IndexedDB</li>
                <li><strong>Offline and desktop</strong>: Service Worker (PWA), Tauri 2</li>
            </ul>
            <h4>How an AI request is routed</h4>
            <p>One service (<code>aiService.ts</code>) decides where a request goes: to a cloud provider you consented to, to an on-device model, or to built-in rules. In Local-Only Mode and in the local AI modes no request is sent to a cloud AI provider.</p>
        `,
            devTitle: 'Local Development (Developer Guide)',
            devContent: `
            <h4>Prerequisites</h4>
            <ul>
                <li>Node.js 24.15 or a later 24.x</li>
                <li>pnpm in the version pinned in <code>package.json</code> (via Corepack)</li>
                <li>An AI provider key is optional</li>
            </ul>
            <h4>Installation and start</h4>
            <ol>
                <li>Clone the repository: <code>git clone https://github.com/qnbs/CannaGuide-2025.git</code></li>
                <li>Install dependencies: <code>corepack pnpm install --frozen-lockfile</code></li>
                <li>Run the development server: <code>corepack pnpm --filter @cannaguide/web dev</code></li>
                <li>For cloud AI, open Settings → AI Configuration → AI Security (Multi-Model BYOK) and save your key.</li>
            </ol>
        `,
            troubleshootingTitle: 'Troubleshooting',
            troubleshootingContent: `
            <ul>
                <li><strong>AI features not working</strong>: Open Settings → AI Configuration → AI Security (Multi-Model BYOK), validate your key and make sure it is saved on this device. Local-Only Mode and the local AI modes switch cloud AI off.</li>
                <li><strong>App not updating</strong>: Reload and accept the update prompt. If the old version stays, unregister the Service Worker in the developer tools. Do <strong>not</strong> clear the site data: that deletes your grows. Export a backup first.</li>
            </ul>
        `,
            aiStudioTitle: 'Development Journey & Open Source',
            aiStudioContent: `
            <p>CannaGuide 2025 was built with AI assistance; the About page describes this under Development Journey.</p>
            <p>The project is open source. Read the code, fork it or contribute on GitHub.</p>
            <ul>
                <li><a href="https://github.com/qnbs/CannaGuide-2025" target="_blank" rel="noopener noreferrer">View source code on GitHub</a></li>
                <li><a href="https://deepwiki.com/qnbs/CannaGuide-2025/" target="_blank" rel="noopener noreferrer">View project documentation on DeepWiki</a></li>
            </ul>
        `,
            contributingTitle: 'Contributing',
            contributingContent: `
            <p>We welcome contributions from the community! Whether you want to fix a bug, add a new feature, or improve translations, your help is appreciated.</p>
            <ol>
                <li><strong>Reporting Issues</strong>: If you find a bug or have an idea, please open an issue on GitHub first to discuss it.</li>
                <li><strong>Making Changes</strong>: Fork the repository, create a new branch, commit your changes, and create a new Pull Request.</li>
            </ol>
        `,
            disclaimerTitle: 'Disclaimer',
            disclaimerContent:
                '<p>All information in this app is for educational and entertainment purposes only. The cultivation of cannabis is subject to strict legal regulations. Please inform yourself about the laws in your region and always act responsibly and in accordance with the law.</p>',
        },
    },
    communityShare: {
        title: 'Community Strain Shares',
        description: 'Anonymous sharing via GitHub Gist (lightweight alternative to IPFS).',
        unavailableDescription: 'Anonymous Gist sharing is unavailable in this build.',
        temporarilyUnavailable:
            'Export and import are switched off because they cannot reach GitHub from this app. No strain data is sent.',
        exportButton: 'Export User Strains to Anonymous Gist',
        gistPlaceholder: 'Paste Gist URL or ID',
        importButton: 'Import Strains from Gist',
        exportSuccess: 'Anonymous Gist created.',
        exportError: 'Gist export failed.',
        importSuccess_one: '1 strain imported.',
        importSuccess_other: '{{count}} strains imported.',
        importError: 'Gist import failed.',
    },
    plugins: {
        title: 'Plugins',
        description:
            'Extend CannaGuide with nutrient schedules, hardware integrations, and grow profiles.',
        installed: 'Installed Plugins',
        noPlugins: 'No plugins installed yet.',
        install: 'Install Plugin',
        uninstall: 'Uninstall',
        enable: 'Enable',
        disable: 'Disable',
        importJson: 'Import from JSON',
        exportJson: 'Export as JSON',
        invalidManifest: 'Invalid plugin manifest.',
        installSuccess: 'Plugin "{{name}}" installed successfully.',
        uninstallSuccess: 'Plugin "{{name}}" uninstalled.',
        maxPluginsReached: 'Maximum number of plugins reached.',
        categories: {
            'nutrient-schedule': 'Nutrient Schedule',
            hardware: 'Hardware Integration',
            'grow-profile': 'Grow Profile',
        },
    },
    timeSeries: {
        title: 'Sensor Data Storage',
        description:
            'Sensor readings are automatically compacted: raw data is kept for 24 hours, hourly averages for 7 days, and daily averages indefinitely.',
        entryCount: '{{count}} time-series entries stored',
        compactionRun: 'Compaction completed: {{hourly}} hourly, {{daily}} daily aggregations.',
        clearDevice: 'Clear data for device',
        clearConfirm: 'This will permanently delete all sensor data for this device.',
    },
    predictiveAnalytics: {
        title: 'Predictive Analytics',
        description: 'AI-powered predictions based on historical sensor data.',
        botrytisRisk: 'Botrytis Risk',
        environmentAlerts: 'Environment Alerts',
        yieldImpact: 'Yield Impact',
        noData: 'No sensor data available for analysis.',
        riskLevels: {
            low: 'Low',
            moderate: 'Moderate',
            high: 'High',
            critical: 'Critical',
        },
    },
    pwa: {
        installBannerTitle: 'Install CannaGuide',
        installBannerDesc:
            'Add CannaGuide to your home screen for offline access and a native app experience.',
        installNow: 'Install Now',
        later: 'Later',
        dontShowAgain: 'Do not show again',
        offlineNotice: 'You are offline -- some features may be limited.',
        updateAvailable: 'A new version is available!',
        updateNow: 'Update Now',
        installed: 'App installed',
        notAvailable: 'Installation not available in this browser',
    },
    grows: {
        title: 'Grow Management',
        subtitle: '{{count}} of {{max}} grows',
        createGrow: 'New Grow',
        editGrow: 'Edit Grow',
        name: 'Name',
        namePlaceholder: 'e.g. Indoor Winter 2025',
        description: 'Description',
        descriptionPlaceholder: 'Optional notes about this grow',
        color: 'Color',
        activate: 'Activate',
        active: 'Active',
        archive: 'Archive',
        delete: 'Delete',
        confirmDelete: 'Confirm Delete',
        archiveConfirmTitle: 'Archive Grow',
        archiveConfirmDesc: 'Are you sure you want to archive this grow? You can restore it later.',
        archived: 'Archived Grows',
        limitReached: 'Maximum of {{max}} grows reached (German CanG limit).',
        activeGrow: 'Active grow: {{name}}',
        plantCount_one: '{{count}} plant',
        plantCount_other: '{{count}} plants',
        statsPlants_one: '{{count}} plant',
        statsPlants_other: '{{count}} plants',
        statsJournal_one: '{{count}} entry',
        statsJournal_other: '{{count}} entries',
        statsHealth: 'Health: {{value}}%',
        statsAge: 'Oldest: {{days}}d',
    },
    zipBackup: {
        title: 'ZIP Backup',
        description: 'Export and restore your complete grow data including photos.',
        exportZip: 'Export ZIP Backup',
        exportZipDesc: 'Export all data including photos as a ZIP archive.',
        importZip: 'Import ZIP Backup',
        importZipDesc: 'Restore data from a previously exported ZIP archive.',
        exporting: 'Creating ZIP archive...',
        importing: 'Restoring from ZIP...',
        exportSuccess: 'ZIP backup exported successfully.',
        importSuccess: 'ZIP backup imported successfully. App will reload.',
        importPartialSuccess_one:
            'Backup restored; {{count}} image could not be restored. App will reload.',
        importPartialSuccess_other:
            'Backup restored; {{count}} images could not be restored. App will reload.',
        importError: 'Failed to import ZIP backup. The file may be corrupted.',
        importTooLarge:
            'This backup is larger than CannaGuide can safely restore, so nothing was imported -- your data is unchanged. Use a backup exported by CannaGuide.',
        exportError: 'Failed to create ZIP backup.',
        exportImagesError:
            'Your photos could not be read, so no ZIP backup was created -- your data is unchanged. Close other CannaGuide tabs or restart the app, then try again.',
        exportArchivedJournalError:
            'Your archived journal entries could not be read, so no ZIP backup was created -- your data is unchanged. Close other CannaGuide tabs or restart the app, then try again.',
        includePhotos: 'Include photos',
        photoCount_one: '{{count}} photo',
        photoCount_other: '{{count}} photos',
    },
    csvExport: {
        title: 'CSV Export',
        description: 'Export plant data and tasks as CSV files for spreadsheet analysis.',
        exportPlants: 'Export Plants (CSV)',
        exportTasks: 'Export Tasks (CSV)',
        exportCsv: 'Export CSV',
        exportMetrics: 'Export Plant Metrics (CSV)',
        exportJournal: 'Export Journal Entries (CSV)',
        exportNutrients: 'Export Nutrient Readings (CSV)',
        exportSuccess: 'CSV exported successfully.',
        exportError: 'Failed to export CSV.',
        noData: 'No data available for export.',
    },
    iot: {
        title: 'Hardware & IoT Sensors',
        description:
            'Connect ESP32 or other MQTT-compatible sensors via WebSocket to log environment data automatically.',
        enableLabel: 'Enable IoT Sensors',
        enableDesc: 'When enabled, the app will subscribe to MQTT topics for live sensor data.',
        statusLabel: 'Connection Status',
        statusDisconnected: 'Disconnected',
        statusConnecting: 'Connecting...',
        statusConnected: 'Connected',
        statusError: 'Error',
        brokerUrl: 'MQTT Broker URL',
        brokerUrlHint: 'WebSocket URL (ws:// or wss://) of your MQTT broker',
        username: 'Username (optional)',
        password: 'Password (optional)',
        topicPrefix: 'Topic Prefix',
        topicPrefixHint: 'The app subscribes to {prefix}/+/temperature, {prefix}/+/humidity, etc.',
        testing: 'Testing...',
        testConnection: 'Test Connection',
        testOk: 'The broker answered and accepts the topic of the sensors.',
        testFailed: 'The test failed: {{reason}}',
        testNoAnswer: 'The broker did not answer within 10 seconds.',
        testLoginRefused: 'The broker refused the user name or password.',
        testRefused: 'The broker refused the connection (code {{code}}).',
        testTopicRefused:
            'The broker accepted the connection but refused the topic of the sensors.',
        telemetryTitle: 'MQTT Telemetry',
        messages: 'Messages',
        validRate: 'Valid Rate',
        latencyMs: 'Latency (ms)',
        errors: 'Errors',
        dashboardDisabled: 'IoT Sensors Disabled',
        dashboardEnableHint:
            'Enable IoT sensors in Settings to see live data from your ESP32 devices.',
    },
    workerTelemetry: {
        title: 'Worker Telemetry',
        sabActive: 'SAB Mode: Active',
        sabFallback: 'Fallback: Transferable',
        poolStatus: 'Pool Status',
        noPool: 'Worker pool not initialized',
        active: 'Active',
        idle: 'Idle',
        spawned: 'Spawned',
        terminated: 'Terminated',
        maxPool: 'Max pool size',
        perWorker: 'Per-Worker Metrics',
        noWorkers: 'No workers active',
        workerName: 'Worker',
        dispatches: 'Dispatches',
        errors: 'Errors',
        avgLatency: 'Avg Latency',
        preemptions: 'Preemptions',
        concurrency: 'Concurrency',
        lastUpdated: 'Last updated',
        sabLiveData: 'Live SAB Data',
        sabVpdStatus: 'VPD Status',
        sabVpdValue: 'VPD Value',
        sabNoData: 'No SAB data available (requires cross-origin isolation)',
        sabBufferUtil: 'Buffer Utilization',
    },
}
