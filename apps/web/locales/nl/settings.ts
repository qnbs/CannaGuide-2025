export const settingsView = {
    title: 'Instellingen',
    searchPlaceholder: 'Instellingen zoeken...',
    saveSuccess: 'Instellingen opgeslagen!',
    categories: {
        general: 'Algemeen & UI',
        strains: 'Rassen weergave',
        plants: 'Planten & Simulatie',
        notifications: 'Meldingen',
        defaults: 'Standaardwaarden',
        data: 'Gegevensbeheer',
        about: 'Over',
        tts: 'Spraak & Stem',
        privacy: 'Privacy & Beveiliging',
        accessibility: 'Toegankelijkheid',
        lookAndFeel: 'Uiterlijk',
        interactivity: 'Interactiviteit',
        ai: 'AI-configuratie',
        iot: 'Hardware & IoT', // machine-translated, review needed
        grows: 'Teeltbeheer',
        workerTelemetry: 'Worker Telemetrie',
    },
    security: {
        title: 'AI-beveiliging (Multi-Model BYOK)',
        warning:
            'Je API-sleutel wordt alleen op dit apparaat opgeslagen in IndexedDB. Deel je sleutel nooit en verwijder deze op gedeelde apparaten.',
        geminiFreeNote:
            'Tip: De Gemini API-sleutel van Google AI Studio is gratis met een Google-account op aistudio.google.com.', // machine-translated, review needed
        provider: 'AI-provider',
        providerDesc: 'Selecteer de AI-modelprovider. Elke provider vereist een eigen API-sleutel.',
        apiKey: 'API-sleutel',
        apiKeyDesc: 'Vereist voor alle AI-functies in deze statische app-implementatie.',
        save: 'Sleutel opslaan',
        test: 'Sleutel valideren',
        clear: 'Sleutel verwijderen',
        openAiStudio: 'API-sleutel ophalen',
        stored: 'Er is momenteel een API-sleutel opgeslagen op dit apparaat.',
        notStored: 'Er is nog geen API-sleutel opgeslagen.',
        maskedPrefix: 'Opgeslagen sleutel:',
        invalid: 'Voer een geldige API-sleutel in.',
        wrongProviderKey:
            'Deze sleutel hoort bij {{provider}}. Kies hierboven {{provider}} en plak hem daar.',
        openRouterNote:
            'OpenRouter is optioneel: er zijn gratis modellen beschikbaar, verzoeken weigeren standaard gegevensverzameling en de alleen-lokaal-modus blokkeert elke netwerkverbinding.',
        openRouterKeySummaryFree: 'OpenRouter-account: gratis pakket.',
        openRouterKeySummaryPaid: 'OpenRouter-account: betaald abonnement.',
        openRouterKeyFreeRequests:
            'Gratis verzoeken vandaag: nog {{remaining}} van {{limit}} over.',
        openRouterKeyCreditLimit: 'Resterende sleutellimiet: ${{remaining}} van ${{limit}}.',
        saved: 'API-sleutel succesvol opgeslagen.',
        testSuccessStored: 'Opgeslagen API-sleutel is geldig en gereed voor alle AI-functies.',
        testSuccessUnsaved:
            'Ingevoerde API-sleutel is geldig. Sla deze op om alle AI-functies in te schakelen.',
        cleared: 'API-sleutel verwijderd.',
        loadError: 'Kon de status van de API-sleutel niet laden.',
        saveError: 'Kon de API-sleutel niet opslaan.',
        testError:
            'Validatie van de API-sleutel mislukt. Controleer de geldigheid en machtigingen.',
        testBlockedLocalOnly:
            'De alleen-lokaal-modus staat aan, dus de sleuteltest wordt niet verstuurd. Zet de alleen-lokaal-modus uit om de sleutel te testen.',
        clearError: 'Kon de API-sleutel niet verwijderen.',
        usageToday:
            'Vandaag: {{requests}} verzoeken, ~{{tokens}} tokens geschat, {{remaining}} verzoeken resterend (per minuut).',
        rotationLabel: 'Sleutelrotatie',
        rotationToday: 'vandaag bijgewerkt',
        rotationAge: '{{days}} dagen geleden bijgewerkt',
        rotationUnknown: 'rotatiedatum onbekend',
        rotationAdvice:
            'Roteer opgeslagen sleutels regelmatig en verwijder ze onmiddellijk na gebruik op gedeelde apparaten.',
        rotationDue:
            'Deze sleutel is ouder dan 90 dagen. Hij blijft werken; sla een nieuwe op wanneer het je uitkomt.',
        rotationBadge: 'Binnenkort vervangen',
        oldKeyKept: 'Je opgeslagen sleutel is niet gewijzigd.',
        auditLog: 'Lokaal AI-auditlogboek',
        auditLogEmpty: 'Er zijn nog geen AI-verzoeken geregistreerd.',
        clearAuditLog: 'Auditlogboek wissen',
        panicButton: 'Noodwissing sleutels', // machine-translated, review needed
        panicButtonDesc:
            'Verwijder onmiddellijk ALLE opgeslagen API-sleutels en de versleutelingssleutel van dit apparaat. Dit kan niet ongedaan worden gemaakt.',
        panicButtonConfirm: 'Alle sleutels wissen',
        panicButtonSuccess: 'Alle API-sleutels en versleutelingssleutel zijn verwijderd.',
        encryptionNotice: 'Transparantie van versleuteling',
        encryptionNoticeDesc:
            'API-sleutels worden versleuteld met AES-256-GCM met een niet-exporteerbare sleutel in IndexedDB. Beschermt tegen toevallig browsen en basis XSS-aanvallen.',
        providerConsent: 'Toestemming gegevensoverdracht',
        providerConsentPrompt:
            'Je staat op het punt plantengegevens (inclusief fotos) te sturen naar {{provider}}. Stem je in?',
        providerConsentDeny: 'Gebruik in plaats daarvan lokale AI',
        providerDpaLink: 'Gegevensverwerkingsovereenkomst bekijken',
    },
    openRouter: {
        catalogTitle: 'OpenRouter-modellen',
        refreshCatalog: 'Modellen vernieuwen',
        loadingCatalog: 'Modellen laden...',
        catalogError: 'De OpenRouter-modellijst kon niet worden geladen.',
        saveSelectionError:
            'Je modelkeuze kon niet worden opgeslagen. Controleer de opslaginstellingen van je browser.',
        catalogBlockedLocalOnly:
            'De alleen-lokaal-modus staat aan: de OpenRouter-modellijst wordt voor elke netwerkverbinding geblokkeerd.',
        activeModelLabel: 'Actief model:',
        activeModelMeta: 'Prijs: {{price}} | Beeld: {{vision}}',
        autoFreeNotice:
            'Je hebt openrouter/free (automatische gratis router van OpenRouter) gekozen. Het gebruikte model kan per verzoek verschillen.',
        jsonUnsupportedNotice:
            '{{model}} meldt geen JSON-modus. Gestructureerde taken (Mentor, Soorttips, Apparatuur, Gidsen) kunnen mislukken zonder JSON-geschikt model.',
        searchLabel: 'Zoek OpenRouter-modellen',
        searchPlaceholder: 'Zoek op modelnaam of ID...',
        minContextLabel: 'Minimale contextgrootte',
        contextAny: 'Elke context',
        context32k: '32k+ tokens',
        context128k: '128k+ tokens',
        context256k: '256k+ tokens',
        filterFree: 'Gratis',
        filterVision: 'Foto / Beeld',
        filterJson: 'JSON',
        filterFavorites: 'Favorieten',
        priceFree: 'Gratis',
        priceUnknown: 'Prijs onbekend',
        pricePerMillion: '{{input}} in / {{output}} uit per 1M',
        pricePerRequest: '{{fee}} per aanvraag',
        pricePerImage: '{{fee}} per afbeelding',
        badgeVision: 'Ondersteunt foto\u2019s',
        badgeTextOnly: 'Alleen tekst',
        badgeJson: 'JSON',
        badgeNoJson: 'Geen JSON',
        badgeJsonUnknown: 'JSON onbekend',
        contextBadge: 'Context: {{context}}',
        unknown: 'Onbekend',
        select: 'Kiezen',
        selected: 'Actief',
        toggleFavoriteAria: 'Favoriet wisselen voor {{model}}',
        matchCount: '{{shown}} van {{total}} modellen getoond',
        emptyCatalog: 'Geen enkel model past bij je huidige filter.',
        showMore: 'Meer tonen (nog {{remaining}})',
        perTaskTitle: 'Model per AI-taak (optioneel)',
        perTaskDesc:
            'Standaard gebruiken alle teksttaken je actieve OpenRouter-model. Hier kun je per tekst- of JSON-taak afwijken.',
        useDefaultModel: 'Standaard gebruiken ({{model}})',
        tasks: {
            mentor: 'AI-mentor',
            advice: 'Plantadvies & tuinoverzicht',
            strainTips: 'Soorttips',
            equipment: 'Apparatuurplanner',
            nutrients: 'Voedingsplanner',
            journal: 'Kweekdagboek-vragen',
            deepDive: 'Verdiepende gidsen',
        },
    },
    costTracking: {
        title: 'AI-kostentracking',
        disclaimer:
            'Kostenschattingen zijn bij benadering en gebaseerd op gepubliceerde API-prijzen. Werkelijke kosten kunnen verschillen.',
        tokensToday: 'Tokens vandaag',
        costToday: 'Gesch. kosten vandaag',
        last7Days: 'Laatste 7 dagen',
        monthlyBudget: 'Maandbudget',
        unlimited: 'Onbeperkt',
        budgetPlaceholder: 'Tokenlimiet (0 = uit)',
        setBudget: 'Instellen',
        resetHistory: 'Kostengeschiedenis wissen',
        budgetWarning: 'Je hebt je maandelijkse tokenbudget bereikt.',
    },
    aiMode: {
        title: 'AI-uitvoeringsmodus',
        description:
            'Kies hoe de app AI-verzoeken verwerkt. Cloudmodus gebruikt je API-sleutel voor de beste kwaliteit, Lokale modus draait alles op je apparaat voor maximale privacy, en Hybride modus kiest automatisch de beste optie.',
        label: 'AI-modus',
        cloud: 'Cloud',
        cloudDesc:
            'Alle AI-verzoeken worden naar de cloudprovider gestuurd (Gemini, OpenAI, etc.). Beste kwaliteit, vereist een API-sleutel en internetverbinding.',
        local: 'Lokaal',
        localDesc:
            'Alle AI draait op je apparaat met lokale modellen. Er verlaten geen gegevens het apparaat. Werkt volledig offline zodra modellen zijn voorgeladen.',
        hybrid: 'Hybride (Slim)',
        hybridDesc:
            'Gebruikt automatisch lokale modellen wanneer voorgeladen, anders terugval naar de cloud. Het beste van beide werelden.',
        eco: 'Eco',
        ecoDesc:
            'Batterijbesparende modus voor low-end of mobiele apparaten. Gebruikt alleen het kleine 0.5B-tekstmodel en regelgebaseerde heuristieken. Geen cloud, geen zware modellen.',
        ecoAutoDetected:
            'Eco-modus is automatisch geactiveerd omdat je apparaat weinig geheugen of batterij heeft.',
        activeIndicator: 'Actieve modus: {{mode}}',
        localNotReady:
            'Lokale AI-modellen zijn nog niet voorgeladen. Laad ze hieronder voor de beste lokale ervaring.',
        localReady: 'Lokale AI-modellen zijn geladen en gereed voor inferentie.',
        switchingToLocal:
            'Overschakelen naar lokale modus -- modellen worden automatisch voorgeladen.',
        imageGenCloudOnly:
            'Let op: Beeldgeneratie is alleen beschikbaar in Cloud- of Hybride modus.',
    },
    offlineAi: {
        title: 'Lokale AI Offline Cache',
        description:
            'Laad de lokale tekst- en visiemodellen voor terwijl je online bent, zodat diagnoses nog steeds werken wanneer het netwerk niet beschikbaar is.',
        preload: 'Offline modellen voorladen',
        preloading: 'Voorladen...',
        ready: 'Offline modellen zijn gereed.',
        partial: 'Sommige modelbestanden zijn gereed, maar de cache-opwarming is onvolledig.',
        error: 'Voorladen van modellen mislukt. Probeer het opnieuw met een stabiele verbinding.',
        idle: 'Er is nog geen offline model voorgeladen.',
        cacheState: 'Cachedetails: {{value}}',
        persistentStorage: 'Persistente opslag: {{value}}',
        webGpuSupported: 'WebGPU is beschikbaar op dit apparaat.',
        webGpuUnavailable:
            'WebGPU is niet beschikbaar, dus de app gebruikt de Transformer.js-terugval.',
        onnxBackend: 'ONNX-backend: {{value}}',
        webLlmReady: 'WebLLM is gereed als krachtige lokale runtime.',
        webLlmFallback: 'WebLLM is niet actief; lokale AI valt terug op Transformer.js.',
        readyAt: 'Laatste succesvolle voorlading: {{value}}',
        yes: 'toegekend',
        no: 'niet toegekend',
        unknown: 'onbekend',
        offlineHint:
            'Breng de app online om de modelcache op te warmen voordat je op offline AI vertrouwt.',
        forceWasm: 'WASM-backend forceren',
        autoPreload: 'Modellen downloaden bij opstarten',
        preloadBlockedLocalOnly:
            'De alleen-lokaal-modus staat aan, dus modeldownloads zijn geblokkeerd. Schakel deze uit bij Privacy om te downloaden.',
        preloadFailed:
            'De modeldownload is niet voltooid. Controleer de verbinding en probeer het opnieuw.',
        autoPreloadHint:
            'Haalt de offline AI-modellen op de achtergrond op bij het starten. Standaard uit -- dit zijn enkele honderden megabytes van de HuggingFace-CDN. Wordt automatisch overgeslagen op datalimiet- of trage verbindingen, in browsers die verbindingsinformatie doorgeven.',
        forceWasmHint:
            'Overschrijf WebGPU-autodetectie en gebruik altijd de WASM-backend. Nuttig voor foutopsporing.',
        enableWebGpu: 'WebGPU-versnelling inschakelen', // machine-translated, review needed
        enableWebGpuHint:
            'Gebruik de GPU voor lokale AI-inferentie indien beschikbaar. Levert 3-8x snellere inferentie op ondersteunde apparaten. Schakel uit voor CPU-only modus.',
        webGpuTier: 'GPU-niveau: {{value}}',
        webGpuVram: 'GPU VRAM: {{value}} MB',
        webGpuVendor: 'GPU: {{value}}',
        webGpuBatteryGated:
            'WebGPU gepauzeerd -- batterij onder 15%. Sluit aan om GPU-versnelling opnieuw in te schakelen.',
        webGpuFeatureF16: 'shader-f16: {{value}}',
        webGpuDeviceCleanup:
            'GPU-geheugen wordt automatisch vrijgegeven wanneer het tabblad 30 seconden verborgen is.',
        preferredModel: 'Voorkeurstekstmodel',
        modelAuto: 'Automatisch (Qwen2.5-1.5B)',
        modelQwen25: 'Qwen2.5-1.5B (Gebalanceerd)',
        modelQwen3: 'Qwen2.5-0.5B (Lichtgewicht)',
        benchPreloadTime: 'Laatste voorlading: {{value}} s',
        benchInferenceSpeed: 'Inferentiesnelheid: {{value}} tok/s',
        benchNotAvailable: 'Voer een voorlading uit om prestatiegegevens te zien.',
        // LLM-modelselectie
        modelSelector: {
            title: 'LLM-modelselectie',
            subtitle: 'Kies welk lokaal AI-model wordt gebruikt voor tekstgeneratie.',
            autoLabel: 'Auto (Aanbevolen)',
            autoDesc: 'Selecteert automatisch het beste model voor je apparaat.',
            currentAuto: 'Jouw apparaat: {{model}}',
            recommended: 'Aanbevolen',
            downloadSize: '{{size}} MB download',
            largeDownload: 'Grote download',
            loading: 'Model laden...',
            model_05B_desc: 'Ultralicht model voor elk apparaat. Snel maar beperkte kwaliteit.',
            model_15B_desc:
                'Gebalanceerd model voor middenklasse GPUs. Goede meertalige ondersteuning.',
            model_3B_desc: 'Hoge kwaliteit redenering. Beste keuze voor krachtige GPUs.',
            model_4B_desc: 'Sterk redeneren en instructies volgen. Grootste optie.',
            webGpu: 'WebGPU',
        },
        // Embedding & Semantic RAG
        embeddingModelReady: 'Embeddingmodel (MiniLM) is gereed voor semantisch zoeken.',
        embeddingModelMissing:
            'Embeddingmodel niet geladen. Semantische RAG gebruikt zoekwoord-terugval.',
        enableSemanticRag: 'Semantisch RAG zoeken',
        enableSemanticRagHint:
            'Gebruik vectorembeddings voor nauwkeurigere ophaling van kweeklogboekcontext in plaats van zoekwoordovereenkomst.',
        // NLP Models
        sentimentModelReady: 'Sentimentanalysemodel is gereed.',
        sentimentModelMissing: 'Sentimentmodel niet geladen.',
        summarizationModelReady: 'Samenvattingsmodel is gereed.',
        summarizationModelMissing: 'Samenvattingsmodel niet geladen.',
        zeroShotTextModelReady: 'Vraagclassificatiemodel is gereed.',
        zeroShotTextModelMissing: 'Vraagclassificatiemodel niet geladen.',
        enableSentiment: 'Dagboek sentimentanalyse',
        enableSentimentHint:
            'Analyseer de emotionele toon van dagboeknotities om de stemming van de kweker te volgen en patronen te detecteren.',
        enableSummarization: 'Tekstsamenvatting',
        enableSummarizationHint:
            'Vat lange kweeklogboeken en mentorchatgeschiedenissen samen tot beknopte samenvattingen.',
        enableQueryClassification: 'Slimme vraagroutering',
        enableQueryClassificationHint:
            'Categoriseer vragen automatisch om de relevantie van AI-antwoorden te verbeteren.',
        // Eco Mode
        ecoMode: 'Eco-modus',
        ecoModeHint:
            'Forceer WASM-backend en kleinste modellen om CPU/GPU-gebruik tot 70% te verminderen. Ideaal voor low-end apparaten of batterijbesparing.',
        ecoModeForced: 'Eco-modus forceren',
        ecoModeForcedHint:
            'Altijd in eco-modus draaien, ongeacht batterij- of geheugenstatus. Overschrijft automatische detectie.',
        batteryGatingToast:
            'Batterij op {{level}}% -- lokale AI gepauzeerd, doorverwijzing naar cloud/heuristieken.',
        ecoAutoActivatedToast: 'Eco-modus automatisch geactiveerd vanwege lage batterij (<25%).',
        ecoAutoDeactivatedToast:
            'Batterij hersteld -- eco-modus gedeactiveerd, terugkeer naar hybride modus.',
        oomPressureToast:
            'Geheugendruk ({{percent}}% heap) -- {{level}}: workers beeindigd om crash te voorkomen.',
        batteryStatusLabel: 'Batterij',
        gpuStatusAvailable: 'GPU: Beschikbaar',
        gpuStatusGated: 'GPU: Gepauzeerd (batterij)',
        ecoStatusActive: 'Eco: Actief',
        ecoStatusInactive: 'Eco: Inactief',
        // OPFS Model Cache
        opfsCacheTitle: 'ML-modelcache (OPFS)',
        opfsAvailable: 'OPFS beschikbaar',
        opfsUnavailable:
            'OPFS niet beschikbaar -- modellen worden opnieuw gedownload bij koude start',
        opfsCachedModels: 'Gecachte modellen: {{count}}',
        opfsCacheSize: 'Cachegrootte: {{size}}',
        opfsClearCache: 'Modelcache wissen',
        opfsClearCacheConfirm: 'Modellen worden opnieuw gedownload bij volgend gebruik.',
        persistentStorageGranted: 'Persistente opslag: Verleend',
        persistentStorageDenied:
            'Persistente opslag: Niet verleend (browser kan gegevens verwijderen)',
        // Persistent Cache
        enablePersistentCache: 'Persistente inferentiecache',
        enablePersistentCacheHint:
            'Sla AI-antwoorden op in IndexedDB zodat herhaalde vragen direct worden beantwoord, zelfs na het herladen van de app.',
        persistentCacheSize: 'Gecachte antwoorden: {{value}}',
        clearPersistentCache: 'Inferentiecache wissen',
        // Telemetry
        enableTelemetry: 'Lokale AI-telemetrie',
        enableTelemetryHint:
            'Volg inferentiesnelheid, tokendoorvoer en modelgebruik lokaal. Er verlaten geen gegevens het apparaat.',
        telemetryInferences: 'Totaal aantal inferenties: {{value}}',
        telemetryAvgLatency: 'Gem. latentie: {{value}} ms',
        telemetryAvgSpeed: 'Gem. snelheid: {{value}} tok/s',
        telemetryCacheHitRate: 'Cache-hitpercentage: {{value}}%',
        telemetrySuccessRate: 'Slagingspercentage: {{value}}%',
        telemetryPeakSpeed: 'Pieksnelheid: {{value}} tok/s',
        // Advanced
        inferenceTimeout: 'Inferentie-timeout',
        inferenceTimeoutHint: 'Maximale wachttijd in seconden voor een enkel lokaal AI-antwoord.',
        maxCacheSize: 'Max. cache-items',
        maxCacheSizeHint: 'Maximaal aantal gecachte inferentieresultaten opgeslagen in IndexedDB.',
        // Progressive Quantization
        quantizationLevel: 'Modelkwantisatie',
        quantizationLevelHint:
            "Regelt modelprecisie en -grootte. Automatisch selecteert de beste optie op basis van je GPU en geheugen. q4f16 gebruikt 4-bit float16 voor high-end GPU's, q4 gebruikt het lichtgewicht 0.5B-model voor brede compatibiliteit.",
        quantAuto: 'Automatisch (VRAM-gebaseerd)',
        quantQ4f16: 'q4f16 (Premium, 1.5B)',
        quantQ4: 'q4 (Standaard, 0.5B)',
        quantNone: 'Geen (Volledige precisie)',
        quantActiveProfile:
            'Actief profiel: {{sizeTier}} {{quantLevel}} -- ~{{savings}}% besparing',
        // Model Status Section
        modelStatusTitle: 'Modelstatusoverzicht',
        modelsLoaded: '{{loaded}} van {{total}} modellen gereed',
        // Health & Device
        healthStatus: 'AI-gezondheid: {{value}}',
        deviceClass: 'Apparaatklasse: {{value}}',
        // Language Detection
        langDetectionReady: 'Taaldetectiemodel is gereed.',
        langDetectionMissing: 'Taaldetectiemodel niet geladen.',
        // Image Similarity
        imgSimilarityReady: 'Beeldgelijkenis (CLIP-kenmerken) is gereed.',
        imgSimilarityMissing: 'Beeldgelijkenismodel niet geladen.',
        // Performance Alerts
        perfDegradedWarning:
            'Lokale AI draait traag ({{tokPerSec}} tok/s). Overweeg andere tabbladen te sluiten of over te schakelen naar een lichter model.',
        perfDegradedDowngrade:
            'Inferentiesnelheid is gedaald. Overschakelen naar een lichter model wordt aanbevolen.',
        perfDegradedCloseTabs:
            'Inferentiesnelheid is gedaald. Het sluiten van ongebruikte tabbladen kan GPU-geheugen vrijmaken.',
        // Error Messages (detailed, stage-specific)
        errorModelDownload: 'Model download mislukt. Controleer je verbinding en vrije opslag.',
        errorQuotaExceeded:
            'Onvoldoende opslagruimte ({{available}} MB vrij, ~{{required}} MB nodig). Maak ruimte vrij en probeer opnieuw.',
        errorDeviceLost: 'GPU-verbinding verloren. Het model wordt automatisch opnieuw geladen.',
        errorInferenceTimeout: 'AI-inferentie verlopen. Terugvallen op snelle analyse.',
        errorNetworkRequired: 'Eerste model-download vereist een internetverbinding.',
        errorMemoryPressure: 'Apparaatgeheugen is laag. Lichtgewicht analysemodus wordt gebruikt.',
        errorBatteryLow: 'Batterij onder 15%. GPU-versnelling gepauzeerd om stroom te besparen.',
        errorModelCorrupted: 'Gecachte modelgegevens lijken beschadigd. Opnieuw downloaden...',
        // Warnings & Info
        warningFallbackActive: 'Snelle analyse actief (offline modus)',
        warningMobileData: 'Dit downloadt ongeveer {{size}} MB. Doorgaan op mobiele data?',
        warningMobileDataTitle: 'Grote download',
        warningMobileDataConfirm: 'Downloaden',
        warningMobileDataCancel: 'Annuleren',
        infoUsingLocal: 'Draait lokaal op je apparaat',
        infoUsingCloud: 'Cloud-AI wordt gebruikt',
        infoUsingHeuristic: 'Snelle analyse wordt gebruikt',
        // Download Progress Stages
        downloadStageDownloading: 'Model wordt gedownload...',
        downloadStageInitializing: 'Model wordt geinitialiseerd...',
        downloadStageReady: 'Model gereed',
        downloadStageFailed: 'Download mislukt',
        downloadCancelButton: 'Download annuleren',
        downloadRetryButton: 'Opnieuw proberen',
        // Storage Info
        storageAvailable: 'Beschikbare opslag: {{value}} MB',
        storageInsufficient: 'Onvoldoende opslag voor model-download',
    },
    localAiDiag: {
        reasons: {
            active: 'WebLLM is actief en draait op GPU.',
            'insecure-context': 'WebGPU vereist een beveiligde context (HTTPS of localhost).',
            'no-webgpu-api': 'Deze browser ondersteunt geen WebGPU.',
            'no-gpu-adapter': 'Geen compatibele GPU-adapter gevonden.',
            'vram-insufficient': 'Niet genoeg GPU-geheugen (VRAM) voor het geselecteerde model.',
            'no-model-profile':
                'Geen modelprofiel komt overeen met de huidige apparaatmogelijkheden.',
            'force-wasm-override':
                'WebGPU uitgeschakeld -- WASM forceren is ingeschakeld in instellingen.',
            'browser-unsupported': 'Je browser ondersteunt de vereiste WebGPU-functies niet.',
            'adapter-request-timeout': 'GPU-adapterverzoek verlopen na 5 seconden.',
            'unknown-error': 'Er is een onverwachte fout opgetreden tijdens WebGPU-initialisatie.',
        },
    },
    general: {
        title: 'Algemene instellingen',
        language: 'Taal',
        theme: 'Thema',
        themes: {
            midnight: 'Middernacht',
            forest: 'Bos',
            purpleHaze: 'Paarse Nevel',
            desertSky: 'Woestijnlucht',
            roseQuartz: 'Rozenkwarts',
            rainbowKush: 'Rainbow Kush',
            ogKushGreen: 'OG Kush Green',
            runtzRainbow: 'Runtz Rainbow',
            lemonSkunk: 'Lemon Skunk',
        },
        fontSize: 'Lettergrootte',
        fontSizes: {
            sm: 'Klein',
            base: 'Normaal',
            lg: 'Groot',
        },
        defaultView: 'Standaardweergave bij opstarten',
        installApp: 'App installeren',
        installAppDesc:
            'Installeer CannaGuide 2025 op je apparaat voor een native app-ervaring, inclusief offline toegang.',
        uiDensity: 'UI-dichtheid',
        uiDensities: {
            comfortable: 'Comfortabel',
            compact: 'Compact',
        },
        dyslexiaFont: 'Dyslexievriendelijk lettertype',
        dyslexiaFontDesc:
            'Gebruikt het Atkinson Hyperlegible lettertype voor verbeterde leesbaarheid.',
        reducedMotion: 'Verminderde beweging',
        reducedMotionDesc:
            'Schakelt animaties en op beweging gebaseerde effecten uit of vermindert ze.',
        highContrastMode: 'Hoog contrast',
        highContrastModeDesc: 'Verhoogt contrast en randdefinitie voor kritieke UI-elementen.',
        colorblindMode: 'Kleurenblindmodus',
        colorblindModeDesc: 'Past app-kleuren aan voor verschillende typen kleurenzienstoornissen.',
        colorblindModes: {
            none: 'Geen',
            protanopia: 'Protanopie (Roodblind)',
            deuteranopia: 'Deuteranopie (Groenblind)',
            tritanopia: 'Tritanopie (Blauwblind)',
        },
    },
    languages: {
        en: 'Engels',
        de: 'Duits',
        es: 'Spaans',
        fr: 'Frans',
        nl: 'Nederlands',
    },
    tts: {
        title: 'Spraak & Stem',
        ttsOutput: 'Spraakuitvoer (Tekst-naar-spraak)',
        voiceControlInput: 'Spraakbesturing (Invoer)',
        ttsEnabled: 'Tekst-naar-spraak inschakelen',
        ttsEnabledDesc: 'Voegt knoppen toe om app-inhoud voor te laten lezen.',
        voice: 'Stem',
        noVoices: 'Geen stemmen beschikbaar voor de huidige taal.',
        rate: 'Spraaksnelheid',
        pitch: 'Toonhoogte',
        volume: 'Volume',
        highlightSpeakingText: 'Gesproken tekst markeren',
        highlightSpeakingTextDesc:
            'Markeert visueel het tekstblok dat momenteel wordt voorgelezen.',
        testVoice: 'Stem testen',
        testVoiceSentence: 'Dit is een test van de geselecteerde stem.',
        voiceControl: {
            browserSpeechConsent: 'Spraakverwerking door browser',
            browserSpeechConsentDesc:
                'Sta toe dat de spraakdienst van de browser microfoonaudio verwerkt. Je kunt deze toestemming altijd intrekken; de modus Alleen lokaal blijft browserspraak blokkeren.',
            allowBrowserSpeechConsent: 'Bekijken en toestaan',
            revokeBrowserSpeechConsent: 'Toestemming intrekken',
            enabled: 'Spraakbesturing inschakelen',
            enabledDesc:
                'Bedien de app met eenvoudige spraakopdrachten. Ze gebruiken de spraakherkenning van je browser, die sommige browsers online verwerken; de alleen-lokaal-modus zet ze uit.',
            hotwordEnabled: 'Altijd-aan wekwoord',
            hotwordEnabledDesc:
                'Houdt de microfoon gereed voor handsfree wekwoorden wanneer ondersteund door de browser.',
            continuousListening: 'Doorlopend Luisteren',
            continuousListeningDesc:
                'Blijft luisteren na elke opdracht zodat meerdere spraakopdrachten zonder heractivering kunnen worden gekoppeld.',
            confirmationSound: 'Bevestigingsgeluiden',
            confirmationSoundDesc:
                'Speelt een kort geluid af wanneer een spraakopdracht succesvol wordt herkend.',
            offlineStt: 'Offline Spraakherkenning',
            offlineSttDesc:
                'Gebruikt Whisper-Tiny (75 MB) voor spraakherkenning op het apparaat wanneer offline. Eerste gebruik vereist een eenmalige modeldownload.',
            offlineSttStatus: 'Modelstatus',
            offlineSttReady: 'Gereed',
            offlineSttLoading: 'Laden...',
            offlineSttNotLoaded: 'Niet geladen',
            offlineSttUnavailable: 'Niet ondersteund in deze browser',
        },
        commands: {
            title: 'Opdrachtenoverzicht',
            description:
                'Hier is een lijst met opdrachten die je kunt gebruiken wanneer spraakbesturing actief is. Begin simpelweg met "Ga naar..." of "Zoek naar...".',
            searchPlaceholder: 'Opdrachten zoeken...',
            groups: {
                navigation: 'Navigatie',
                strains: 'Rassen',
                plants: 'Planten',
            },
            goTo: 'Ga naar {{view}}',
            searchFor: 'Zoek naar [rasnaam]',
            resetFilters: 'Filters resetten',
            showFavorites: 'Favorieten tonen',
            waterAll: 'Alle planten water geven',
        },
        readThis: 'Dit gedeelte voorlezen',
        play: 'Afspelen',
        pause: 'Pauzeren',
        next: 'Volgende',
        stop: 'Stoppen',
    },
    voice: {
        wakeWord: {
            title: 'Wake-Word Engine',
            engine: 'Wake-Word Engine',
            engineDesc: 'Kies de engine die luistert naar het activeringswoord.',
            regex: 'Regex (ingebouwd)',
            porcupine: 'Porcupine (WASM)',
            accessKey: 'Porcupine Toegangssleutel',
            accessKeyDesc: 'Je Picovoice-toegangssleutel. Lokaal versleuteld opgeslagen.',
            accessKeyPlaceholder: 'Voer toegangssleutel in...',
            keyword: 'Activeringswoord',
        },
        cloudTts: {
            title: 'Cloud TTS (optioneel)',
            enabled: 'Cloud TTS inschakelen',
            enabledDesc: 'Gebruik een cloud-spraakprovider voor hogere spraakkwaliteit.',
            provider: 'Provider',
            apiKey: 'API-sleutel',
            apiKeyDesc:
                'Je provider API-sleutel. Lokaal versleuteld, wordt nooit naar onze servers gestuurd.',
            apiKeyPlaceholder: 'Voer API-sleutel in...',
            privacyNote:
                'Je API-sleutel wordt lokaal versleuteld. Er worden geen gegevens naar onze servers gestuurd.',
        },
        advanced: {
            title: 'Geavanceerde Spraakopties',
            workerEnabled: 'Spraak Worker (achtergrond)',
            workerEnabledDesc:
                'Verwerk spraakopdrachten in een achtergrond-worker. Schakelt dynamische golfvorm en vloeiendere UI in.',
            analyticsEnabled: 'Spraakanalyse (opt-in)',
            analyticsEnabledDesc:
                'Verzamel anonieme gebruiksstatistieken. Er worden geen transcripties of persoonlijke gegevens opgeslagen.',
            refreshStats: 'Vernieuwen',
            export: 'Exporteren',
            clear: 'Wissen',
            totalCommands: 'Totaal Opdrachten',
            successRate: 'Slagingspercentage',
            avgLatency: 'Gem. Latentie',
            hotwordCount: 'Hotword Detecties',
        },
    },
    strains: {
        title: 'Instellingen rassenweergave',
        defaultSort: 'Standaard sorteervolgorde',
        defaultViewMode: 'Standaard weergavemodus',
        strainsPerPage: 'Items per pagina',
        viewModes: {
            list: 'Lijst',
            grid: 'Raster',
        },
        visibleColumns: 'Zichtbare kolommen (Lijstweergave)',
        visibleColumnsDesc: 'Kies welke gegevenskolommen in de lijstweergave worden weergegeven.',
        columns: {
            type: 'Type',
            thc: 'THC',
            cbd: 'CBD',
            floweringTime: 'Bloeitijd',
        },
        sortKeys: {
            name: 'Naam',
            thc: 'THC',
            cbd: 'CBD',
            floweringTime: 'Bloeitijd',
            difficulty: 'Moeilijkheid',
            type: 'Type',
            yield: 'Opbrengst',
            height: 'Hoogte',
        },
        sortDirections: {
            asc: 'Oplopend',
            desc: 'Aflopend',
        },
        defaults: {
            title: 'Standaardwaarden & Gedrag',
            prioritizeTitle: 'Mijn rassen & favorieten prioriteren',
            prioritizeDesc: 'Toon je aangepaste en favoriete rassen altijd bovenaan de lijst.',
            sortDirection: 'Sorteerrichting',
        },
        listView: {
            title: 'Lijstweergave aanpassen',
            description: 'Pas de kolommen aan die in de lijstweergave worden weergegeven.',
        },
        advanced: {
            title: 'Geavanceerde functies',
            genealogyLayout: 'Standaard genealogie-indeling',
            genealogyDepth: 'Standaard genealogie begindiepte',
            aiTipsExperience: 'Standaard ervaringsniveau AI-tips',
            aiTipsFocus: 'Standaard focus AI-tips',
        },
    },
    plants: {
        title: 'Planten & Simulatie',
        realtimeEngine: 'Realtime-engine',
        behavior: 'Simulatiegedrag',
        calibration: 'Omgevingskalibratie',
        physics: 'Geavanceerde simulatiefysica (Expert)',
        showArchived: 'Voltooide kweekrondes tonen',
        showArchivedDesc: 'Toont voltooide/geoogste planten op het dashboard.',
        archivedHiddenTitle: 'Gearchiveerde kweekronde verborgen',
        archivedHiddenDesc:
            'Dit slot bevat een voltooide kweekronde die momenteel verborgen is voor een overzichtelijker live dashboard.',
        inspectArchived: 'Gearchiveerde kweekronde bekijken',
        autoGenerateTasks: 'Taken automatisch genereren',
        autoGenerateTasksDesc: 'Maakt automatisch taken aan voor acties zoals water geven.',
        realtimeSimulation: 'Realtime simulatie',
        realtimeSimulationDesc: 'De plantensimulatie blijft op de achtergrond draaien.',
        autoJournaling: 'Automatisch dagboek',
        logStageChanges: 'Fasewijzigingen loggen',
        logProblems: 'Problemen loggen',
        logTasks: 'Taken loggen',
        simulationProfile: 'Simulatieprofiel',
        simulationProfileDesc:
            'Past een gedocumenteerde responscurveset toe voor omgevingsstress, voedingsstofvolatiliteit, plaagdruk en naoogstprecisie, terwijl de tijdlijn strikt realtime blijft.',
        simulationProfiles: {
            beginner: 'Beginner',
            intermediate: 'Gevorderd',
            expert: 'Expert',
        },
        pestPressure: 'Plaagdruk',
        pestPressureDesc:
            'Voedt een niet-lineaire plaagdrukcurve. Lage waarden blijven vergevingsgezind; hoge waarden escaleren de uitbraakkans veel sneller.',
        nutrientSensitivity: 'Voedingsstofgevoeligheid',
        nutrientSensitivityDesc: 'Hoe sterk de plant reageert op voedingsstofonevenwichtigheden.',
        environmentalStability: 'Omgevingsstabiliteit',
        environmentalStabilityDesc:
            'Stuurt een deterministische instabiliteitscurve aan voor dagelijkse temperatuur- en vochtigheidsdrift. Lagere waarden versterken schommelingen scherp in plaats van lineair.',
        leafTemperatureOffset: 'Bladtemperatuurverschil (graden C)',
        leafTemperatureOffsetDesc:
            'Simuleert hoeveel koeler (negatief) of warmer (positief) de bladeren zijn dan de omgevingslucht. Heeft direct invloed op de VPD-berekening.',
        lightExtinctionCoefficient: 'Lichtpenetratie (k-waarde)',
        lightExtinctionCoefficientDesc:
            'Regelt hoe goed licht het bladerdak binnendringt. Een lagere waarde betekent betere penetratie. Beinvloedt fotosynthese van lagere bladeren.',
        nutrientConversionEfficiency: 'Voedingsstofconversie-efficientie',
        nutrientConversionEfficiencyDesc:
            'Hoe efficient de plant opgenomen voedingsstoffen omzet in biomassa. Een hogere waarde betekent meer groei bij dezelfde hoeveelheid voedingsstoffen.',
        stomataSensitivity: 'Huidmondjesgevoeligheid',
        stomataSensitivityDesc:
            'Regelt hoe snel de plant haar huidmondjes sluit bij hoge VPD-omstandigheden om water te besparen. Een hogere waarde betekent hogere droogtetolerantie.',
        altitudeM: 'Kweekhoogte',
        altitudeMDesc:
            'Past barometrische VPD-correctie toe op basis van de hoogte van je kweekruimte boven zeeniveau.',
        growTech2026: '2026 Kweeektechnologieen', // machine-translated, review needed
        dynamicLighting: 'Dynamische verlichting',
        dynamicLightingDesc:
            'Schakel spectrumadaptieve verlichting in die automatisch de LED-uitvoer aanpast (blauw voor veg, rood voor bloei) op basis van de groeifase en VPD.',
        enableAeroponics: 'Aeroponiemodus',
        enableAeroponicsDesc:
            'Activeert aeroponiespecifieke simulatieparameters: snellere nutrientopname, verminderd waterverbruiksmodel en mist-cyclustiming.',
        co2Enrichment: 'CO2-verrijkingssimulatie',
        co2EnrichmentDesc:
            'Schakelt CO2-verrijkingseffecten in de simulatie-engine in. Stel doel-ppm in voor opbrengstberekeningen.',
        co2TargetPpm: 'CO2-doel (ppm)',
        smartFertigationAlerts: 'Slimme fertigatiewaarschuwingen',
        smartFertigationAlertsDesc:
            'Ontvang geautomatiseerde waarschuwingen wanneer pH of EC buiten de optimale bereiken drifts op basis van realtime sensorgegevens.',
    },
    notifications: {
        title: 'Meldingen',
        enableAll: 'Alle meldingen inschakelen',
        enableAllDesc: 'Hoofdschakelaar voor browser- en service worker-kweekmeldingen.',
        browserBlocked:
            'Browsermeldingen zijn geblokkeerd. Sta meldingen toe in je browserinstellingen om kweekmeldingen te ontvangen.',
        browserUnsupported: 'Deze browser ondersteunt geen pushmeldingen.',
        permissionNotGranted:
            'Meldingsmachtiging is niet verleend. Meldingen blijven uitgeschakeld.',
        permissionRequestFailed:
            'De meldingsmachtiging kon niet worden aangevraagd. Meldingen blijven uitgeschakeld. Je kunt het opnieuw proberen.',
        stageChange: 'Fasewijziging',
        problemDetected: 'Probleem gedetecteerd',
        harvestReady: 'Oogstklaar',
        newTask: 'Nieuwe taak',
        lowWaterWarning: 'Laag water waarschuwing',
        phDriftWarning: 'pH-driftwaarschuwing',
        quietHours: 'Stille uren',
        enableQuietHours: 'Stille uren inschakelen',
        quietHoursDesc: 'Meldingen worden gedempt tijdens deze periode.',
        quietHoursStart: 'Begin stille uren',
        quietHoursEnd: 'Einde stille uren',
    },
    defaults: {
        title: 'Standaardwaarden',
        growSetup: 'Standaard kweekopstelling',
        export: 'Standaard exportformaat',
        journalNotesTitle: 'Standaard dagboeknotities',
        wateringNoteLabel: 'Notitie voor water geven',
        feedingNoteLabel: 'Notitie voor voeding',
    },
    data: {
        title: 'Gegevensbeheer',
        storageInsights: 'Opslaginzichten',
        dbStore: {
            title: 'IndexedDB-opslagdetails',
            loading: 'Opslaggegevens laden...',
            empty: 'Opslaginformatie niet beschikbaar.',
        },
        offlineQueue: {
            title: 'Offline-actiewachtrij',
            description:
                'Offline opgeslagen acties worden lokaal afgespeeld zodra je weer online bent. Los van cloud Gist-sync.',
            loading: 'Wachtrij laden...',
            count: '{{count}} actie(s) opgeslagen',
            refresh: 'Vernieuwen',
            retrySync: 'Sync opnieuw aanvragen',
            syncing: 'Sync wordt aangevraagd...',
            syncRequested:
                'Achtergrondsync aangevraagd. Acties in de wachtrij worden binnenkort afgespeeld.',
            syncUnavailable:
                'Achtergrondsync is niet beschikbaar in deze browser. Acties worden afgespeeld wanneer de app weer online is.',
            clear: 'Wachtrij legen',
            clearConfirmTitle: 'Offline-wachtrij legen?',
            clearConfirmText:
                'Alle offline-acties in de wachtrij verwijderen? Niet-gesynchroniseerde wijzigingen uit de wachtrij worden mogelijk niet afgespeeld.',
            clearConfirmButton: 'Wachtrij legen',
            clearSuccess: 'Offline-actiewachtrij geleegd.',
            clearError: 'Kon de offline-wachtrij niet legen.',
            actionJournal: 'Journalnotitie',
            blocked: 'Niet opnieuw af te spelen; bewaard ter beoordeling',
        },
        crdtDocSize: 'CRDT-document',
        crdtFallback:
            'CRDT-synchronisatie in terugvalmodus (LWW). Offline samenvoegen uitgeschakeld.',
        crdtSizeWarning: 'CRDT-document overschrijdt 1 MB. Overweeg opslagruiming.',
        backupAndRestore: 'Back-up & Herstel',
        dangerZone: 'Gevarenzone',
        importData: 'Gegevens importeren',
        importDataDesc:
            'Herstel een app-back-up vanuit een JSON-bestand. Dit overschrijft alle huidige gegevens.',
        importConfirmTitle: 'Import bevestigen',
        importConfirmText:
            'Weet je het zeker? Al je huidige gegevens worden vervangen door de inhoud van het geselecteerde bestand. Deze actie kan niet ongedaan worden gemaakt.',
        importConfirmButton: 'Importeren & Overschrijven',
        importSuccess: 'Gegevens succesvol geimporteerd. De app wordt nu herladen.',
        importError: 'Import mislukt. Controleer of het een geldig back-upbestand is.',
        importNewerVersion:
            'Deze back-up is gemaakt met een nieuwere versie van CannaGuide. Laad de app opnieuw om de nieuwere versie te krijgen en importeer de back-up daarna opnieuw. Er is niets gewijzigd.',
        setAside: {
            title: 'Apart gezette gegevens',
            description:
                'CannaGuide kon deze opgeslagen gegevens niet laden en heeft daarom een kopie bewaard in plaats van ze te verwijderen. Download de kopie om ze veilig te bewaren; de download bevat de app-pincode en de synchronisatiesleutel niet, dus bewaar de synchronisatiesleutel ook ergens anders. Herstellen vervangt je huidige gegevens door de kopie en werkt alleen als deze versie ze kan lezen.',
            download: 'Kopie downloaden',
            restore: 'Herstellen',
        },
        restoreBlocked:
            'Gegevensherstel is tijdelijk geblokkeerd door een veilige herstelbewerking.',
        resetError:
            'De gegevens konden niet worden gereset. Je opgeslagen gegevens zijn niet gewijzigd.',
        sliceResetError:
            'Dit gegevensonderdeel kon niet worden gereset. Je opgeslagen gegevens zijn niet gewijzigd.',
        growExportTitle: 'Back-up per Kweek',
        growExportDesc: '"{{name}}" exporteren met {{count}} planten als draagbaar JSON-bestand.',
        exportGrow: 'Deze Kweek exporteren',
        importGrow: 'Kweek importeren',
        growImportDesc: 'Een eerder geexporteerd kweekbestand importeren (v2.0-formaat).',
        growImportSuccess: 'Kweek "{{name}}" succesvol geimporteerd.',
        growImportError:
            'Import mislukt. Controleer of het een geldig kweek-exportbestand (v2.0) is.',
        growImportLimit:
            'Import geweigerd: je hebt al het maximum van {{max}} kweken. Verwijder eerst een kweek.',
        growImportAlreadyPresent:
            'Import geweigerd: de planten uit dit bestand staan al in de app.',
        growImportPlantLimit:
            'Import geweigerd: er zijn niet genoeg vrije plantplaatsen voor de planten in dit bestand. Er mogen maximaal drie planten tegelijk worden gekweekt.',
        totalUsage: 'Totaal gebruik',
        lastBackup: 'Laatste back-up',
        noBackup: 'Nog geen back-up gemaakt',
        autoBackup: 'Automatische back-up',
        persistenceTitle: 'Persistentie & Snapshots',
        persistenceInterval: 'Opslagfrequentie',
        backupOptions: {
            off: 'Uit',
            daily: 'Dagelijks',
            weekly: 'Wekelijks',
        },
        persistenceOptions: {
            fast: 'Snel (0.5s)',
            balanced: 'Gebalanceerd (1.5s)',
            batterySaver: 'Batterijbesparing (5s)',
        },
        localOnlyBadge: 'Alleen lokaal',
        localOnlyDesc: 'Al je gegevens staan op dit apparaat. Geen account nodig -- nooit.',
        sync: {
            title: 'One-Tap Cloud Sync',
            description:
                'Maak een back-up en herstel je volledige app-status via anonieme GitHub Gist. Geen account of registratie vereist.',
            unavailableDescription: 'Cloud Sync is tijdelijk niet beschikbaar.',
            pushButton: 'Naar cloud pushen',
            pullButton: 'Van cloud ophalen',
            pushSuccess: 'Alle gegevens succesvol gesynchroniseerd naar Gist.',
            pullSuccess: 'Gegevens hersteld vanuit Gist. De app wordt herladen.',
            pushFailed: 'Synchronisatie-push mislukt (HTTP {{status}}).',
            pullFailed: 'Synchronisatie-pull mislukt (HTTP {{status}}).',
            noSyncFile: 'Geen CannaGuide-synchronisatiegegevens gevonden in deze Gist.',
            invalidPayload: 'De Gist-gegevens zijn beschadigd of geen geldige CannaGuide-back-up.',
            invalidGistUrl: 'Ongeldige Gist-URL of ID.',
            lastSynced: 'Laatst gesynchroniseerd',
            never: 'Nooit',
            gistIdLabel: 'Gist-ID',
            gistIdPlaceholder: 'Plak Gist-URL of ID om te herstellen',
            enableSync: 'Cloud Sync inschakelen',
            disableSync: 'Cloud Sync uitschakelen',
            enabled: 'Ingeschakeld',
            disabled: 'Uitgeschakeld',
            confirmPull: 'Dit overschrijft ALLE huidige gegevens met de Gist-back-up. Doorgaan?',
            confirmPullTitle: 'Herstellen vanuit cloud?',
            syncing: 'Synchroniseren...',
            connected: 'Verbonden met Gist',
            blockedByLocalOnly:
                'Cloud Sync is uitgeschakeld zolang de Alleen-lokaal-modus actief is. Schakel de Alleen-lokaal-modus uit in Privacy & Beveiliging om Cloud Sync te gebruiken.',
            temporarilyUnavailable:
                'We hebben een fout gevonden waardoor elke synchronisatie meteen zou mislukken, dus deze functie is uitgeschakeld totdat dit is opgelost. Ondertussen worden er geen synchronisatiegegevens naar GitHub verzonden.',
            gistSecurityWarning:
                'Je gegevens worden opgeslagen in een niet-vindbare GitHub Gist. Hoewel versleuteld, is de Gist-URL publiek toegankelijk als deze bekend is. Schakel E2EE in voor bescherming.', // machine-translated, review needed
            encryptionKeyRequired:
                'Deze back-up is versleuteld. Voer de versleutelingssleutel in om deze te herstellen.',
            e2ee: {
                title: 'End-to-end-versleuteling',
                description:
                    'Versleutel je back-up voor het uploaden. Zonder de sleutel zijn je Gist-gegevens onleesbaar -- zelfs voor GitHub.',
                active: 'E2EE actief -- back-ups zijn versleuteld',
                generateKey: 'Versleutelingssleutel genereren',
                keyGenerated:
                    'Versleutelingssleutel gegenereerd. Bewaar deze veilig -- je hebt deze nodig om back-ups op andere apparaten te herstellen.',
                showKey: 'Sleutel tonen',
                hideKey: 'Sleutel verbergen',
                copyKey: 'Sleutel kopieren',
                keyCopied: 'Versleutelingssleutel gekopieerd naar klembord.',
            },
            conflictTitle: 'Sync-conflict gedetecteerd',
            conflictDescription:
                'Je lokale gegevens en de cloudversie hebben afwijkende wijzigingen. Kies hoe je dit wilt oplossen:',
            localChanges: 'Alleen lokaal',
            remoteChanges: 'Alleen remote',
            conflictingItems: 'Conflicterend',
            merge: 'Slim samenvoegen',
            keepLocal: 'Lokaal behouden',
            useCloud: 'Cloud gebruiken',
            viewDetails: 'Details bekijken',
            pendingSync: 'Sync in behandeling -- wordt opnieuw geprobeerd bij verbinding...',
            synced: 'Gesynchroniseerd om {{time}}',
            syncError: 'Sync mislukt',
            statusIdle: 'Niet gesynchroniseerd',
            keepLocalConfirm:
                'Dit verwijdert alle remote wijzigingen en uploadt je lokale status naar de cloud. Dit kan niet ongedaan worden gemaakt.',
            useCloudConfirm:
                'Dit verwijdert alle lokale wijzigingen en vervangt je gegevens door de cloudversie. Dit kan niet ongedaan worden gemaakt.',
            migrating: 'Oud sync-formaat wordt gemigreerd -- app wordt opnieuw geladen...',
        },
        replayOnboarding: 'Handleiding opnieuw tonen',
        replayOnboardingConfirm:
            'Dit toont de welkomsthandleiding bij de volgende app-start. Doorgaan?',
        replayOnboardingSuccess: 'Handleiding wordt getoond bij de volgende start.',
        resetPlants: 'Planten resetten',
        resetPlantsConfirm:
            'Weet je zeker dat je al je huidige planten wilt verwijderen? Deze actie kan niet ongedaan worden gemaakt.',
        resetPlantsSuccess: 'Alle planten zijn gereset.',
        resetAll: 'Alle app-gegevens resetten',
        resetAllConfirm:
            'WAARSCHUWING: Dit verwijdert permanent al je planten, instellingen, favorieten en aangepaste rassen. Weet je het absoluut zeker?',
        resetAllConfirmInput: "Typ '{{phrase}}' om te bevestigen.",
        resetAllConfirmPhrase: 'alle gegevens verwijderen',
        resetAllSuccess: 'Alle app-gegevens zijn gereset. De app wordt nu herladen.',
        exportAll: 'Alle gegevens exporteren',
        exportAsJson: 'Exporteren als JSON',
        exportAsXml: 'Exporteren als XML',
        exportConfirm: 'Weet je zeker dat je al je app-gegevens als back-up wilt exporteren?',
        exportSuccess: 'Alle gegevens succesvol geexporteerd!',
        exportError: 'Export mislukt.',
        clearArchives: 'AI-archieven wissen',
        clearArchivesDesc: 'Verwijdert alle opgeslagen antwoorden van de AI-mentor en -adviseur.',
        clearArchivesConfirm:
            'Weet je zeker dat je al je opgeslagen AI-antwoorden wilt verwijderen?',
        clearArchivesSuccess: 'Alle AI-archieven zijn gewist.',
        clearArchivesError:
            'Een oudere kopie van je gegevens bevat de AI-antwoorden nog. Wis de archieven opnieuw.',
        runCleanup: 'Opslagruimte nu opschonen',
        runCleanupDesc:
            "Archiveert automatisch oude kweeklogboeken en verwijdert oudere foto's die geen logboekitem meer gebruikt om ruimte vrij te maken. Foto's in je logboek blijven bewaard.",
        cleanupRunning: 'Opslagruimte opschonen...',
        cleanupSuccess:
            "Opschoning voltooid. {{count}} ongebruikte foto's verwijderd en oudere logboeken gearchiveerd.",
        cleanupError: 'Opschoning mislukt. Probeer het opnieuw.',
        storageWarningTitle: 'Opslagruimte raakt vol.',
        storageWarningBody:
            'Overweeg binnenkort opschoning uit te voeren om opslagfouten te voorkomen.',
        storageCriticalTitle: 'Opslagruimte kritiek vol.',
        storageCriticalBody:
            'Voer nu opschoning uit om het risico op IndexedDB-quotafouten te verminderen.',
        storageCalculating: 'Opslagruimte berekenen...',
        storageUnavailable: 'Opslaginformatie niet beschikbaar.',
        storageUsage: 'Opslaggebruik',
        storageBreakdown: {
            plants: 'Plantgegevens & Dagboeken',
            images: "Opgeslagen foto's",
            archives: 'AI-archieven',
            customStrains: 'Aangepaste rassen',
            savedItems: 'Opgeslagen items',
        },
        sliceReset: {
            title: 'Individuele secties resetten',
            desc: 'Reset een enkele gegevenssectie naar de fabrieksinstellingen zonder andere gegevens te beinvloeden.',
            confirmTitle: '"{{slice}}" resetten?',
            confirmText:
                'Dit verwijdert permanent alle gegevens in de sectie "{{slice}}" en herlaadt de app. Dit kan niet ongedaan worden gemaakt.',
            confirmButton: 'Resetten & Herladen',
            slices: {
                simulation: 'Planten & Simulatie',
                genealogy: 'Genealogiecache',
                sandbox: 'Sandbox-experimenten',
                favorites: 'Favorieten',
                notes: 'Rasnotities',
                archives: 'AI-archieven',
                savedItems: 'Opgeslagen items',
                knowledge: 'Kennisvoortgang',
                breeding: 'Kweekgegevens',
                userStrains: 'Aangepaste rassen',
            },
        },
        gdprTitle: 'Privacy (GDPR/DSGVO)',
        gdprExport: 'Alle persoonlijke gegevens exporteren',
        gdprExportDesc: 'Download een volledige kopie van alle gegevens (Art. 20 GDPR).',
        gdprExportError:
            'Niet alle opgeslagen gegevens konden worden gelezen, daarom is er geen export gemaakt; je gegevens zijn ongewijzigd. Sluit andere CannaGuide-tabbladen of herstart de app en probeer het opnieuw.',
        gdprErase: 'Alle gegevens wissen',
        gdprEraseDesc:
            'Verwijder permanent ALLE gegevens van dit apparaat (Art. 17 GDPR). Dit kan niet ongedaan worden gemaakt.',
        gdprEraseWarning:
            'Dit verwijdert permanent ALLE databases, lokale opslag, caches en service workers. Typ DELETE ALL om te bevestigen.',
        gdprEraseConfirmPlaceholder: 'DELETE ALL',
        gdprSelectiveTitle: 'Selectieve Database-Verwijdering',
        gdprSelectiveDesc:
            'Verwijder individuele databases in plaats van alle gegevens tegelijk (Art. 17 GDPR gedeeltelijke verwijdering).',
        gdprSelectiveDelete: 'Verwijderen',
        gdprSelectiveConfirm:
            'Weet je zeker dat je de database "{{name}}" wilt verwijderen? Dit kan niet ongedaan worden gemaakt.',
        gdprSelectiveSuccess: 'Database "{{name}}" succesvol verwijderd.',
        gdprSelectiveError: 'Verwijderen van database "{{name}}" mislukt.',
    },
    privacy: {
        title: 'Privacy & Beveiliging',
        localOnlyMode: 'Alleen-lokaal-modus',
        localOnlyModeDesc:
            'Houdt je gegevens op dit apparaat en in je lokale netwerk. Zolang deze modus aan staat, verstuurt CannaGuide geen foutrapporten en geen verzoeken aan cloud-AI of cloud-spraakuitvoer, slaat het online rasopzoekingen en delen met de community over, verbindt het MQTT-sensoren alleen met brokers in je lokale netwerk, zet het spraakopdrachten en dicteren uit, omdat de spraakherkenning van de browser audio online kan verwerken, en downloadt het geen lokale AI-modellen: de modellen die al op dit apparaat staan blijven werken. Dat geldt ook voor het chatmodel (WebLLM). De afbeeldingsgenerator start niet in deze modus. Een download die loopt als je de modus aanzet, wordt gestopt, maar een al gestart bestand kan nog binnenkomen.',
        localOnlyModeActive:
            'De alleen-lokaal-modus is actief. Foutrapporten, cloud-AI, cloud-spraakuitvoer, online rasopzoekingen, delen met de community, spraakopdrachten, dicteren en nieuwe downloads van lokale AI-modellen staan uit, en MQTT is beperkt tot je lokale netwerk. De afbeeldingsgenerator start niet in deze modus. Zet deze modus uit om cloudfuncties te herstellen.',
        requirePin: 'PIN vereisen bij opstarten',
        requirePinDesc: 'Bescherm je app met een 4-cijferige PIN.',
        setPin: 'PIN instellen/wijzigen',
        setPinDesc: 'Sla een lokale 4-cijferige ontgrendelings-PIN op voor app-opstartbeveiliging.',
        pinPlaceholder: 'Voer 4 cijfers in',
        savePin: 'PIN opslaan',
        clearPin: 'PIN verwijderen',
        clearAiHistory: 'AI-geschiedenis wissen bij afsluiten',
        clearAiHistoryDesc:
            'Wist de opgeslagen antwoorden van de AI-mentor, de adviseur en de lokale AI bij de volgende start van de app.',
        unlockTitle: 'CannaGuide ontgrendelen',
        unlockDesc: 'Voer je 4-cijferige PIN in om door te gaan.',
        unlockFailed: 'PIN onjuist. Probeer het opnieuw.',
        unlockButton: 'Ontgrendelen',
    },
    about: {
        title: 'Over de app',
        projectInfo: 'Projectinfo & README',
        version: 'Versie',
        update: {
            title: 'App-updates',
            check: 'Controleren op updates',
            checking: 'Zoeken naar updates...',
            upToDate: 'Je hebt de nieuwste versie.',
            available: 'Versie {{version}} is beschikbaar.',
            notes: 'Releaseopmerkingen',
            download: 'Update downloaden',
            downloading: 'Downloaden en controleren... {{percent}}%',
            downloadingUnknown: 'Downloaden en controleren...',
            ready: 'Versie {{version}} is gedownload en de handtekening is gecontroleerd. Bij het installeren worden je laatste wijzigingen opgeslagen, wordt de app vervangen en opnieuw gestart.',
            install: 'Installeren en opnieuw starten',
            cancel: 'Download annuleren',
            cancelled: 'Het updateverzoek is gestopt.',
            offline: 'Je bent offline. Maak verbinding met internet om op updates te controleren.',
            installing: 'Je gegevens worden opgeslagen en de update wordt ge\u00EFnstalleerd...',
            error: 'De update is mislukt: {{message}}',
            notSaved:
                'Je laatste wijzigingen konden niet worden opgeslagen, dus de update is niet ge\u00EFnstalleerd. Probeer het opnieuw.',
            localOnly:
                'De alleen-lokaal-modus staat aan, dus de app neemt geen contact op met de updateserver.',
            notification:
                'CannaGuide {{version}} is beschikbaar. Installeer het via Instellingen > Over de app.',
        },
        whatsNew: {
            title: 'Nieuw in v1.12',
            items: {
                ai: 'Gemini-sleutels: De nieuwe sleutels die met "AQ." beginnen worden geaccepteerd. Opgeslagen sleutels worden niet meer na 90 dagen gewist, en een nieuwe Gemini-sleutel vervangt de oude pas na een geslaagde test.',
                watering:
                    'Water geven: "Alle Planten Water Geven" vraagt eerst om bevestiging, via het commandopalet, per spraak en op het dashboard.',
                localAi:
                    'Lokale AI: Kan een model op het apparaat niet draaien, dan krijg je een als op regels gebaseerd gemarkeerd antwoord in plaats van een fout.',
                privacy:
                    'Privacy: Fotodiagnose en soortafbeeldingen vragen je toestemming voordat gegevens naar Google gaan, en de microfoon wordt niet meer geopend terwijl de app spreekt.',
                data: 'Je gegevens: De zadenkluis toont de gekozen datum, PDF-exports met tabellen werken weer en de desktop-app toont een herstelscherm in plaats van leeg te starten als hij je gegevens niet kan openen.',
            },
        },
        techStack: {
            title: 'Technologiestack',
            geminiLabel: 'AI:',
            gemini: 'Optionele cloudaanbieders met je eigen sleutel (Google Gemini, OpenAI, xAI, Anthropic); daarvan doet alleen Gemini de fotodiagnose en de soortafbeeldingen. Modellen op het apparaat en ingebouwde regels werken zonder sleutel.',
            react: 'React 19 + TypeScript (strikt), Redux Toolkit, Zustand, RTK Query, 9 cannabisthema s.',
            indexedDb: 'Dubbele IndexedDB-opslag voor offline-first gebruik.',
            webWorkersLabel: 'Web Workers:',
            webWorkers:
                'Zwaar werk zoals de plantsimulatie, genealogie, AI-inferentie en beeldanalyse draait in Web Workers achter een getypeerde berichtenbus.',
        },
        credits: {
            title: 'Dankbetuigingen & Links',
            phosphorLabel: 'Phosphor Icons:',
            phosphor: 'Pictogrammen geleverd door Phosphor Icons.',
            dataProvidersLabel: 'Gegevensproviders:',
            strainProviders:
                'De meegeleverde catalogus is lokaal. Online verrijking staat uit in deze build. Kushy blijft een statische offline dataset.', // machine-translated, review needed
            webLlmOnnxLabel: 'WebLLM / ONNX:',
            corsProxiesLabel: 'CORS-proxies:',
            corsProxies:
                'Deze build stuurt soortzoekopdrachten niet door via CORS-proxys van derden.',
            transformersJs:
                'On-device NLP en embeddings via Transformers.js (Xenova/Hugging Face).',
            webLlm: 'Lokale LLM-inferentie via WebLLM (MLC AI).',
            onnx: 'ML-runtime door ONNX Runtime Web.',
            radixUi: 'Toegankelijke UI-primitieven door Radix UI.',
            recharts: 'Grafiekvisualisaties door Recharts en D3.js.',
            tailwind: 'Utility-first stijlen door Tailwind CSS.',
            vite: 'Build-tooling door Vite en TurboRepo.',
        },
        githubLinkText: 'Project bekijken op GitHub',
        devJourney: {
            title: 'Ontwikkelingsreis',
            content:
                'CannaGuide groeit stap voor stap met AI-ondersteunde ontwikkeling. Het eerste prototype is gebouwd in Google AI Studio en naar GitHub geëxporteerd. Sindsdien gaat de ontwikkeling daar verder, met AI-assistenten voor code en advies. De webapp draait op GitHub Pages, Vercel en Cloudflare Pages; de desktopversies staan bij GitHub Releases.',
        },
        disclaimer: {
            title: 'Disclaimer',
            content:
                'Alle informatie in deze app is uitsluitend bedoeld voor educatieve en entertainmentdoeleinden. De teelt van cannabis is onderworpen aan strenge wettelijke regelgeving. Informeer jezelf over de wetten in je regio en handel altijd verantwoordelijk en in overeenstemming met de wet.',
        },
        readmeContent: {
            header: `
          <h1>🌿 CannaGuide 2025 (Nederlands)</h1>
          <p><strong>De Ultieme AI-Aangedreven Cannabis Teeltbegeleider</strong></p>
          <p>CannaGuide 2025 is je ultieme AI-aangedreven digitale co-piloot voor de volledige levenscyclus van cannabisteelt. Ontworpen voor zowel beginnende enthousiastelingen als meesterkwekers, begeleidt deze geavanceerde <strong>Progressive Web App (PWA)</strong> je van rasselectie tot een perfect gedroogde oogst.</p>
        `,
            philosophyTitle: 'Projectfilosofie',
            philosophyContent: `
            <blockquote><strong>Offline First</strong>: Je tuin stopt niet wanneer je internet uitvalt. De app is <strong>offline-first</strong>: alleen cloud-AI, spraakherkenning in sommige browsers en de eerste modeldownload hebben een verbinding nodig.</blockquote>
            <blockquote><strong>Prestaties tellen</strong>: De interface blijft vlot. Zwaar werk, zoals de simulatie van meerdere planten, gaat naar <strong>Web Workers</strong>.</blockquote>
            <blockquote><strong>Eigen baas over je gegevens</strong>: Je gegevens staan op je apparaat; er is geen CannaGuide-server. Je kunt een <strong>back-up exporteren</strong> en terugzetten.</blockquote>
            <blockquote><strong>AI als co-piloot</strong>: AI is optioneel. Gebruik je eigen sleutel voor Gemini, OpenAI, xAI of Anthropic, of blijf bij de modellen op het apparaat en de ingebouwde regels.</blockquote>
        `,
            featuresTitle: 'Belangrijkste functies',
            featuresContent: `
            <h4>1. De kweekruimte (<code>Planten</code>)</h4>
            <ul>
                <li><strong>Simulatie</strong>: Groei gesimuleerd rond <strong>VPD (dampdrukdeficit)</strong>.</li>
                <li><strong>Fotodiagnose</strong>: Upload een foto voor een AI-diagnose. Die gebruikt Google Gemini, of een eenvoudigere analyse op het apparaat.</li>
                <li><strong>Logboek</strong>: Elke handeling in een filterbaar logboek per plant.</li>
            </ul>
            <h4>2. De soortenencyclopedie (<code>Soorten</code>)</h4>
            <ul>
                <li><strong>Bibliotheek</strong>: Details over <strong>776 cannabissoorten</strong>.</li>
                <li><strong>Stamboom</strong>: Bekijk de afstamming van een soort.</li>
                <li><strong>Kweeklab</strong>: Kruis verzamelde zaden tot nieuwe hybriden.</li>
                <li><strong>AI-kweektips</strong>: Advies voor het kweken van een soort.</li>
            </ul>
            <h4>3. De werkplaats (<code>Uitrusting</code>)</h4>
            <ul>
                <li><strong>Setup-configurator</strong>: Een uitrustingslijst via AI, of offline via ingebouwde regels.</li>
                <li><strong>Rekenhulpen</strong>: Hulpmiddelen voor licht, ventilatie, voeding en meer.</li>
            </ul>
            <h4>4. De bibliotheek (<code>Kennis</code>)</h4>
            <ul>
                <li><strong>AI-mentor</strong>: Stel kweekvragen; het antwoord kan de gegevens van je actieve plant gebruiken.</li>
                <li><strong>Sandbox</strong>: Wat-als-scenario's zonder risico voor je echte planten.</li>
            </ul>
            <h4>5. De hulp (<code>Help</code>)</h4>
            <ul>
                <li><strong>Help</strong>: Handleiding, doorzoekbare FAQ, lexicon en visuele gidsen.</li>
            </ul>
            <h4>6. Het commandocentrum (<code>Instellingen</code>)</h4>
            <ul>
                <li><strong>Instellingen</strong>: Thema's, lettergroottes, toegankelijkheid, AI, privacy en back-ups.</li>
            </ul>
        `,
            techTitle: 'Technische Verdieping',
            techContent: `
            <h4>Belangrijkste technologieën</h4>
            <ul>
                <li><strong>Frontend</strong>: React 19 met TypeScript, Tailwind CSS, Vite</li>
                <li><strong>State</strong>: Redux Toolkit met RTK Query, Zustand</li>
                <li><strong>AI</strong>: Gemini, OpenAI, xAI en Anthropic met je eigen sleutel; WebLLM, Transformers.js en ONNX Runtime Web op het apparaat; ingebouwde regels als laatste stap</li>
                <li><strong>Gelijktijdigheid</strong>: Web Workers</li>
                <li><strong>Opslag</strong>: IndexedDB</li>
                <li><strong>Offline en desktop</strong>: Service Worker (PWA), Tauri 2</li>
            </ul>
            <h4>Waar een AI-verzoek heen gaat</h4>
            <p>Eén dienst (<code>aiService.ts</code>) bepaalt de bestemming: een cloudaanbieder waarvoor je toestemming gaf, een model op het apparaat of de ingebouwde regels. In de alleen-lokale modus en de lokale AI-modi gaat er geen verzoek naar een cloud-AI-aanbieder.</p>
        `,
            devTitle: 'Lokale Ontwikkeling (Ontwikkelaarsgids)',
            devContent: `
            <h4>Vereisten</h4>
            <ul>
                <li>Node.js 24.15 of een latere 24.x</li>
                <li>pnpm in de versie die in <code>package.json</code> is vastgelegd (via Corepack)</li>
                <li>Een sleutel van een AI-aanbieder is optioneel</li>
            </ul>
            <h4>Installatie en start</h4>
            <ol>
                <li>Kloon de repository: <code>git clone https://github.com/qnbs/CannaGuide-2025.git</code></li>
                <li>Installeer de afhankelijkheden: <code>corepack pnpm install --frozen-lockfile</code></li>
                <li>Start de ontwikkelserver: <code>corepack pnpm --filter @cannaguide/web dev</code></li>
                <li>Voor cloud-AI open je Instellingen → AI-configuratie → AI-beveiliging (Multi-Model BYOK) en sla je sleutel op.</li>
            </ol>
        `,
            troubleshootingTitle: 'Probleemoplossing',
            troubleshootingContent: `
            <ul>
                <li><strong>AI-functies werken niet</strong>: Open Instellingen → AI-configuratie → AI-beveiliging (Multi-Model BYOK), valideer je sleutel en controleer of hij op dit apparaat is opgeslagen. De alleen-lokale modus en de lokale AI-modi schakelen cloud-AI uit.</li>
                <li><strong>App wordt niet bijgewerkt</strong>: Herlaad en accepteer de updatemelding. Blijft de oude versie, meld dan de Service Worker af in de ontwikkelaarstools. Wis <strong>niet</strong> de sitegegevens: dan zijn je kweken weg. Exporteer eerst een back-up.</li>
            </ul>
        `,
            aiStudioTitle: 'Ontwikkelingsreis & Open Source',
            aiStudioContent: `
            <p>CannaGuide 2025 is met hulp van AI gebouwd; de infopagina beschrijft dit onder ‘Ontwikkelingsreis’.</p>
            <p>Het project is open source. Lees de code, fork het of draag bij op GitHub.</p>
            <ul>
                <li><a href="https://github.com/qnbs/CannaGuide-2025" target="_blank" rel="noopener noreferrer">Broncode op GitHub bekijken</a></li>
                <li><a href="https://deepwiki.com/qnbs/CannaGuide-2025/" target="_blank" rel="noopener noreferrer">Projectdocumentatie op DeepWiki bekijken</a></li>
            </ul>
        `,
            contributingTitle: 'Bijdragen',
            contributingContent: `
            <p>We verwelkomen bijdragen van de community! Of je nu een bug wilt oplossen, een nieuwe functie wilt toevoegen of vertalingen wilt verbeteren, je hulp wordt gewaardeerd.</p>
            <ol>
                <li><strong>Problemen melden</strong>: Als je een bug vindt of een idee hebt, open dan eerst een issue op GitHub om het te bespreken.</li>
                <li><strong>Wijzigingen aanbrengen</strong>: Fork de repository, maak een nieuwe branch aan, commit je wijzigingen en maak een nieuw Pull Request aan.</li>
            </ol>
        `,
            disclaimerTitle: 'Disclaimer',
            disclaimerContent:
                '<p>Alle informatie in deze app is uitsluitend bedoeld voor educatieve en entertainmentdoeleinden. De teelt van cannabis is onderworpen aan strenge wettelijke regelgeving. Informeer jezelf over de wetten in je regio en handel altijd verantwoordelijk en in overeenstemming met de wet.</p>',
        },
    },
    communityShare: {
        title: 'Community rassenuitwisseling',
        description: 'Anoniem delen via GitHub Gist (lichtgewicht alternatief voor IPFS).',
        unavailableDescription: 'Anoniem delen via Gist is niet beschikbaar in deze build.',
        temporarilyUnavailable:
            'Exporteren en importeren staan uit omdat ze GitHub vanuit deze app niet kunnen bereiken. Er worden geen soortgegevens verzonden.',
        exportButton: 'Gebruikersrassen exporteren naar anonieme Gist',
        gistPlaceholder: 'Plak Gist-URL of ID',
        importButton: 'Rassen importeren vanuit Gist',
        exportSuccess: 'Anonieme Gist aangemaakt.',
        exportError: 'Gist-export mislukt.',
        importSuccess_one: '1 ras geimporteerd.',
        importSuccess_other: '{{count}} rassen geimporteerd.',
        importError: 'Gist-import mislukt.',
    },
    plugins: {
        title: 'Plugins',
        description:
            "Breid CannaGuide uit met voedingsschema's, hardware-integraties en kweekprofielen.",
        installed: 'Geinstalleerde plugins',
        noPlugins: 'Nog geen plugins geinstalleerd.',
        install: 'Plugin installeren',
        uninstall: 'Verwijderen',
        enable: 'Inschakelen',
        disable: 'Uitschakelen',
        importJson: 'Importeren vanuit JSON',
        exportJson: 'Exporteren als JSON',
        invalidManifest: 'Ongeldig pluginmanifest.',
        installSuccess: 'Plugin "{{name}}" succesvol geinstalleerd.',
        uninstallSuccess: 'Plugin "{{name}}" verwijderd.',
        maxPluginsReached: 'Maximaal aantal plugins bereikt.',
        categories: {
            'nutrient-schedule': 'Voedingsschema',
            hardware: 'Hardware-integratie',
            'grow-profile': 'Kweekprofiel',
        },
    },
    timeSeries: {
        title: 'Sensorgegevensopslag',
        description:
            'Sensormetingen worden automatisch gecomprimeerd: ruwe gegevens worden 24 uur bewaard, uurgemiddelden 7 dagen en daggemiddelden onbeperkt.',
        entryCount: '{{count}} tijdreeksitems opgeslagen',
        compactionRun: 'Compactie voltooid: {{hourly}} uur-, {{daily}} dagaggregaties.',
        clearDevice: 'Gegevens voor apparaat wissen',
        clearConfirm: 'Dit verwijdert permanent alle sensorgegevens voor dit apparaat.',
    },
    predictiveAnalytics: {
        title: 'Voorspellende Analyse',
        description: 'AI-aangedreven voorspellingen op basis van historische sensorgegevens.',
        botrytisRisk: 'Botrytisrisico',
        environmentAlerts: 'Omgevingsmeldingen',
        yieldImpact: 'Opbrengsteffect',
        noData: 'Geen sensorgegevens beschikbaar voor analyse.',
        riskLevels: {
            low: 'Laag',
            moderate: 'Matig',
            high: 'Hoog',
            critical: 'Kritiek',
        },
    },
    pwa: {
        installBannerTitle: 'CannaGuide installeren',
        installBannerDesc:
            'Voeg CannaGuide toe aan je startscherm voor offline toegang en een native app-ervaring.',
        installNow: 'Nu installeren',
        later: 'Later',
        dontShowAgain: 'Niet meer tonen',
        offlineNotice: 'Je bent offline -- sommige functies zijn mogelijk beperkt.',
        updateAvailable: 'Er is een nieuwe versie beschikbaar!',
        updateNow: 'Nu bijwerken',
        installed: 'App geinstalleerd',
        notAvailable: 'Installatie niet beschikbaar in deze browser',
    },
    grows: {
        title: 'Teeltbeheer',
        subtitle: '{{count}} van {{max}} teelten',
        createGrow: 'Nieuwe teelt',
        editGrow: 'Teelt bewerken',
        name: 'Naam',
        namePlaceholder: 'Bijv. Indoor Winter 2025',
        description: 'Beschrijving',
        descriptionPlaceholder: 'Optionele notities over deze teelt',
        color: 'Kleur',
        activate: 'Activeren',
        active: 'Actief',
        archive: 'Archiveren',
        delete: 'Verwijderen',
        confirmDelete: 'Verwijderen bevestigen',
        archiveConfirmTitle: 'Teelt archiveren',
        archiveConfirmDesc:
            'Weet je zeker dat je deze teelt wilt archiveren? Je kunt deze later herstellen.',
        archived: 'Gearchiveerde teelten',
        limitReached: 'Maximum van {{max}} teelten bereikt (Duitse CanG-limiet).',
        activeGrow: 'Actieve teelt: {{name}}',
        plantCount_one: '{{count}} plant',
        plantCount_other: '{{count}} planten',
        statsPlants_one: '{{count}} plant',
        statsPlants_other: '{{count}} planten',
        statsJournal_one: '{{count}} vermelding',
        statsJournal_other: '{{count}} vermeldingen',
        statsHealth: 'Gezondheid: {{value}}%',
        statsAge: 'Oudste: {{days}}d',
    },
    zipBackup: {
        title: 'ZIP-back-up',
        description: "Exporteer en herstel je volledige kweekgegevens inclusief foto's.",
        exportZip: 'ZIP-backup exporteren',
        exportZipDesc: "Alle gegevens inclusief foto's exporteren als ZIP-archief.",
        importZip: 'ZIP-backup importeren',
        importZipDesc: 'Gegevens herstellen uit een eerder geexporteerd ZIP-archief.',
        exporting: 'ZIP-archief wordt aangemaakt...',
        importing: 'Herstellen vanuit ZIP...',
        exportSuccess: 'ZIP-backup succesvol geexporteerd.',
        importSuccess: 'ZIP-backup succesvol geimporteerd. App wordt herladen.',
        importPartialSuccess_one:
            'Back-up hersteld; {{count}} afbeelding kon niet worden hersteld. De app wordt herladen.',
        importPartialSuccess_other:
            'Back-up hersteld; {{count}} afbeeldingen konden niet worden hersteld. De app wordt herladen.',
        importError: 'ZIP-backup kon niet worden geimporteerd. Het bestand is mogelijk beschadigd.',
        importTooLarge:
            'Deze back-up is groter dan CannaGuide veilig kan herstellen, daarom is er niets geimporteerd; je gegevens zijn ongewijzigd. Gebruik een back-up die door CannaGuide is geexporteerd.',
        exportError: 'ZIP-backup kon niet worden aangemaakt.',
        exportImagesError:
            "Je foto's konden niet worden gelezen, daarom is er geen ZIP-backup gemaakt; je gegevens zijn ongewijzigd. Sluit andere CannaGuide-tabbladen of herstart de app en probeer het opnieuw.",
        exportArchivedJournalError:
            'Je gearchiveerde dagboekitems konden niet worden gelezen, daarom is er geen ZIP-backup gemaakt; je gegevens zijn ongewijzigd. Sluit andere CannaGuide-tabbladen of herstart de app en probeer het opnieuw.',
        includePhotos: "Foto's opnemen",
        photoCount_one: '{{count}} foto',
        photoCount_other: "{{count}} foto's",
    },
    csvExport: {
        title: 'CSV-export',
        description: 'Exporteer plant- en taakgegevens als CSV-bestanden voor spreadsheet-analyse.',
        exportPlants: 'Planten exporteren (CSV)',
        exportTasks: 'Taken exporteren (CSV)',
        exportCsv: 'CSV exporteren',
        exportMetrics: 'Plantmetingen exporteren (CSV)',
        exportJournal: 'Dagboekitems exporteren (CSV)',
        exportNutrients: 'Voedingsmetingen exporteren (CSV)',
        exportSuccess: 'CSV succesvol geexporteerd.',
        exportError: 'CSV-export mislukt.',
        noData: 'Geen gegevens beschikbaar voor export.',
    },
    iot: {
        title: 'Hardware & IoT-sensoren',
        description:
            'Verbind ESP32 of andere MQTT-compatibele sensoren via WebSocket om automatisch omgevingsgegevens te registreren.',
        enableLabel: 'IoT-sensoren inschakelen',
        enableDesc:
            'Indien ingeschakeld, abonneert de app op MQTT-topics voor live sensorgegevens.',
        statusLabel: 'Verbindingsstatus',
        statusDisconnected: 'Niet verbonden',
        statusConnecting: 'Verbinden...',
        statusConnected: 'Verbonden',
        statusError: 'Fout',
        brokerUrl: 'MQTT Broker URL',
        brokerUrlHint: 'WebSocket URL (ws:// of wss://) van je MQTT broker',
        username: 'Gebruikersnaam (optioneel)',
        password: 'Wachtwoord (optioneel)',
        topicPrefix: 'Topic Prefix',
        topicPrefixHint: 'De app abonneert op {prefix}/+/temperature, {prefix}/+/humidity, enz.',
        testing: 'Testen...',
        testConnection: 'Verbinding Testen',
        testOk: 'De broker antwoordt en accepteert het onderwerp van de sensoren.',
        testFailed: 'De test is mislukt: {{reason}}',
        testNoAnswer: 'De broker heeft niet binnen 10 seconden geantwoord.',
        testLoginRefused: 'De broker heeft de gebruikersnaam of het wachtwoord geweigerd.',
        testRefused: 'De broker heeft de verbinding geweigerd (code {{code}}).',
        testTopicRefused:
            'De broker heeft de verbinding geaccepteerd, maar het onderwerp van de sensoren geweigerd.',
        telemetryTitle: 'MQTT Telemetrie',
        messages: 'Berichten',
        validRate: 'Geldigheidspercentage',
        latencyMs: 'Latentie (ms)',
        errors: 'Fouten',
    },
    workerTelemetry: {
        title: 'Worker Telemetrie',
        sabActive: 'SAB-modus: Actief',
        sabFallback: 'Fallback: Transferable',
        poolStatus: 'Pool Status',
        noPool: 'Worker pool niet geinitialiseerd',
        active: 'Actief',
        idle: 'Inactief',
        spawned: 'Gestart',
        terminated: 'Beeindigd',
        maxPool: 'Max. pool grootte',
        perWorker: 'Worker Metrieken',
        noWorkers: 'Geen actieve workers',
        workerName: 'Worker',
        dispatches: 'Verzendingen',
        errors: 'Fouten',
        avgLatency: 'Gem. Latentie',
        preemptions: 'Verdringingen',
        concurrency: 'Gelijktijdigheid',
        lastUpdated: 'Laatst bijgewerkt',
        sabLiveData: 'Live SAB-gegevens',
        sabVpdStatus: 'VPD Status',
        sabVpdValue: 'VPD Waarde',
        sabNoData: 'Geen SAB-gegevens beschikbaar (vereist cross-origin isolatie)',
        sabBufferUtil: 'Buffergebruik',
    },
}
