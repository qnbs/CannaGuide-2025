export const settingsView = {
    title: 'Param\u00E8tres',
    searchPlaceholder: 'Rechercher dans les parametres...',
    saveSuccess: 'Parametres enregistres !',
    categories: {
        general: 'General & Interface',
        strains: 'Vue des varietes',
        plants: 'Plantes & Simulation',
        notifications: 'Notifications',
        defaults: 'Valeurs par defaut',
        data: 'Gestion des donnees',
        about: 'A propos',
        tts: 'Voix & Synthese vocale',
        privacy: 'Confidentialite & Securite',
        accessibility: 'Accessibilite',
        lookAndFeel: 'Apparence & Style',
        interactivity: 'Interactivite',
        ai: 'Configuration IA',
        iot: 'Materiel & IoT', // machine-translated, review needed
        grows: 'Gestion des cultures',
        workerTelemetry: 'Telemetrie des Workers',
    },
    security: {
        title: 'Securite IA (Multi-Model BYOK)',
        warning:
            'Votre cle API est stockee uniquement sur cet appareil dans IndexedDB. Ne partagez jamais votre cle et supprimez-la sur les appareils partages.',
        geminiFreeNote:
            'Astuce : La cle API Gemini de Google AI Studio est gratuite avec un compte Google sur aistudio.google.com.', // machine-translated, review needed
        provider: 'Fournisseur IA',
        providerDesc:
            'Selectionnez le fournisseur de modele IA. Chaque fournisseur necessite sa propre cle API.',
        apiKey: 'Cle API',
        apiKeyDesc: 'Requise pour toutes les fonctionnalites IA dans ce deploiement statique.',
        save: 'Enregistrer la cle',
        test: 'Valider la cle',
        clear: 'Supprimer la cle',
        openAiStudio: 'Obtenir une cle API',
        stored: 'Une cle API est actuellement enregistree sur cet appareil.',
        notStored: 'Aucune cle API enregistree.',
        maskedPrefix: 'Cle enregistree :',
        invalid: 'Veuillez entrer une cle API valide.',
        wrongProviderKey:
            'Cette cle appartient a {{provider}}. Selectionnez {{provider}} ci-dessus et collez-la a cet endroit.',
        openRouterNote:
            'OpenRouter est facultatif : des modeles gratuits sont disponibles, les requetes refusent la collecte de donnees par defaut et le mode local uniquement bloque tout acces reseau.',
        openRouterKeySummaryFree: 'Compte OpenRouter : offre gratuite.',
        openRouterKeySummaryPaid: 'Compte OpenRouter : formule payante.',
        openRouterKeyFreeRequests:
            "Requetes gratuites aujourd'hui : {{remaining}} sur {{limit}} restantes.",
        openRouterKeyCreditLimit: 'Plafond restant de la cle : ${{remaining}} sur ${{limit}}.',
        saved: 'Cle API enregistree avec succes.',
        testSuccessStored:
            'La cle API enregistree est valide et prete pour toutes les fonctionnalites IA.',
        testSuccessUnsaved:
            'La cle API saisie est valide. Enregistrez-la pour activer toutes les fonctionnalites IA.',
        cleared: 'Cle API supprimee.',
        loadError: 'Impossible de charger le statut de la cle API.',
        saveError: "Impossible d'enregistrer la cle API.",
        testError:
            'La validation de la cle API a echoue. Veuillez verifier la validite et les permissions de la cle.',
        testBlockedLocalOnly:
            "Le mode local uniquement est actif : le test de la cl\u00E9 n'est donc pas envoy\u00E9. D\u00E9sactivez le mode local uniquement pour tester la cl\u00E9.",
        clearError: 'Impossible de supprimer la cle API.',
        usageToday:
            "Aujourd'hui : {{requests}} requetes, ~{{tokens}} tokens estimes, {{remaining}} requetes restantes (par minute).",
        rotationLabel: 'Rotation de la cle',
        rotationToday: "mise a jour aujourd'hui",
        rotationAge: 'mise a jour il y a {{days}} jours',
        rotationUnknown: 'date de rotation inconnue',
        rotationAdvice:
            'Changez regulierement les cles stockees et supprimez-les immediatement apres utilisation sur les appareils partages.',
        rotationDue:
            'Cette clé a plus de 90 jours. Elle fonctionne toujours ; enregistrez-en une nouvelle quand cela vous convient.',
        rotationBadge: 'À remplacer bientôt',
        oldKeyKept: 'Votre clé enregistrée n’a pas été modifiée.',
        auditLog: "Journal d'audit IA local",
        auditLogEmpty: "Aucune requete IA n'a encore ete enregistree.",
        clearAuditLog: "Effacer le journal d'audit",
        panicButton: "Effacement d'urgence des cles", // machine-translated, review needed
        panicButtonDesc:
            'Supprimez immediatement TOUTES les cles API stockees et la cle de chiffrement de cet appareil. Cette action est irreversible.',
        panicButtonConfirm: 'Effacer toutes les cles',
        panicButtonSuccess: 'Toutes les cles API et la cle de chiffrement ont ete supprimees.',
        encryptionNotice: 'Transparence du chiffrement',
        encryptionNoticeDesc:
            'Les cles API sont chiffrees avec AES-256-GCM via une cle non exportable dans IndexedDB. Protege contre la navigation desinvolte et les attaques XSS basiques.',
        providerConsent: 'Consentement de transmission de donnees',
        providerConsentPrompt:
            "Vous etes sur le point d'envoyer des donnees de plante (y compris des photos) a {{provider}}. Acceptez-vous ?",
        providerConsentDeny: "Utiliser l'IA locale a la place",
        providerDpaLink: "Voir l'accord de traitement des donnees",
    },
    openRouter: {
        catalogTitle: 'Mod\u00e8les OpenRouter',
        refreshCatalog: 'Actualiser les mod\u00e8les',
        loadingCatalog: 'Chargement des mod\u00e8les...',
        catalogError: 'Impossible de charger la liste des mod\u00e8les OpenRouter.',
        saveSelectionError:
            'Impossible d\u2019enregistrer la s\u00e9lection du mod\u00e8le. V\u00e9rifiez le stockage du navigateur.',
        catalogBlockedLocalOnly:
            'Le mode local uniquement est actif : le catalogue OpenRouter est bloqu\u00e9 avant tout acc\u00e8s r\u00e9seau.',
        activeModelLabel: 'Mod\u00e8le actif :',
        activeModelMeta: 'Prix : {{price}} | Vision : {{vision}}',
        autoFreeNotice:
            'Vous avez choisi openrouter/free (routeur gratuit automatique OpenRouter). Le mod\u00e8le utilis\u00e9 peut varier selon la requ\u00eate.',
        jsonUnsupportedNotice:
            '{{model}} n\u2019annonce pas de mode JSON. Les t\u00e2ches structur\u00e9es (Mentor, Conseils vari\u00e9t\u00e9, \u00c9quipement, Guides) peuvent \u00e9chouer sans mod\u00e8le compatible JSON.',
        searchLabel: 'Rechercher des mod\u00e8les OpenRouter',
        searchPlaceholder: 'Rechercher par nom ou ID de mod\u00e8le...',
        minContextLabel: 'Taille de contexte minimale',
        contextAny: 'Tout contexte',
        context32k: '32k+ tokens',
        context128k: '128k+ tokens',
        context256k: '256k+ tokens',
        filterFree: 'Gratuit',
        filterVision: 'Photos / Vision',
        filterJson: 'JSON',
        filterFavorites: 'Favoris',
        priceFree: 'Gratuit',
        priceUnknown: 'Prix inconnu',
        pricePerMillion: '{{input}} entr\u00e9e / {{output}} sortie par 1M',
        pricePerRequest: '{{fee}} par requête',
        pricePerImage: '{{fee}} par image',
        badgeVision: 'Compatible photos',
        badgeTextOnly: 'Texte uniquement',
        badgeJson: 'JSON',
        badgeNoJson: 'Sans JSON',
        badgeJsonUnknown: 'JSON inconnu',
        contextBadge: 'Contexte : {{context}}',
        unknown: 'Inconnu',
        select: 'Choisir',
        selected: 'Actif',
        toggleFavoriteAria: 'Basculer le favori pour {{model}}',
        matchCount: '{{shown}} sur {{total}} mod\u00e8les affich\u00e9s',
        emptyCatalog: 'Aucun mod\u00e8le ne correspond \u00e0 votre filtre actuel.',
        showMore: 'Afficher plus ({{remaining}} restants)',
        perTaskTitle: 'Mod\u00e8le par t\u00e2che IA (facultatif)',
        perTaskDesc:
            'Par d\u00e9faut toutes les t\u00e2ches texte utilisent votre mod\u00e8le OpenRouter actif. Vous pouvez surcharger chaque t\u00e2che texte ou JSON ici.',
        useDefaultModel: 'Utiliser par d\u00e9faut ({{model}})',
        tasks: {
            mentor: 'Mentor IA',
            advice: 'Conseils plante & r\u00e9sum\u00e9',
            strainTips: 'Conseils vari\u00e9t\u00e9',
            equipment: 'Planificateur \u00e9quipement',
            nutrients: 'Planificateur nutriments',
            journal: 'Questions journal de culture',
            deepDive: 'Guides approfondis',
        },
    },
    costTracking: {
        title: 'Suivi des couts IA',
        disclaimer:
            'Les estimations de couts sont approximatives et basees sur les tarifs publies des API. Les frais reels peuvent varier.',
        tokensToday: "Tokens aujourd'hui",
        costToday: "Cout est. aujourd'hui",
        last7Days: '7 derniers jours',
        monthlyBudget: 'Budget mensuel',
        unlimited: 'Illimite',
        budgetPlaceholder: 'Limite de tokens (0 = desactive)',
        setBudget: 'Definir',
        resetHistory: "Reinitialiser l'historique des couts",
        budgetWarning: 'Vous avez atteint votre budget mensuel de tokens.',
    },
    aiMode: {
        title: "Mode d'execution IA",
        description:
            "Choisissez comment l'application traite les requetes IA. Le mode Cloud utilise votre cle API pour la meilleure qualite, le mode Local execute tout sur votre appareil pour une confidentialite maximale, et le mode Hybride choisit automatiquement la meilleure option.",
        label: 'Mode IA',
        cloud: 'Cloud',
        cloudDesc:
            'Toutes les requetes IA sont envoyees au fournisseur cloud (Gemini, OpenAI, etc.). Meilleure qualite, necessite une cle API et une connexion internet.',
        local: 'Local',
        localDesc:
            "Toute l'IA s'execute sur votre appareil avec des modeles locaux. Aucune donnee ne quitte l'appareil. Fonctionne entierement hors ligne une fois les modeles precharges.",
        hybrid: 'Hybride (Intelligent)',
        hybridDesc:
            "Utilise automatiquement les modeles locaux lorsqu'ils sont precharges, sinon bascule vers le cloud. Le meilleur des deux mondes.",
        eco: 'Eco',
        ecoDesc:
            'Mode economie de batterie pour appareils bas de gamme ou mobiles. Utilise uniquement le petit modele texte 0.5B et des heuristiques basees sur des regles. Pas de cloud, pas de modeles lourds.',
        ecoAutoDetected:
            'Le mode Eco a ete active automatiquement car votre appareil dispose de peu de memoire ou de batterie.',
        activeIndicator: 'Mode actif : {{mode}}',
        localNotReady:
            'Les modeles IA locaux ne sont pas encore precharges. Prechargez-les ci-dessous pour une meilleure experience locale.',
        localReady: "Les modeles IA locaux sont charges et prets pour l'inference.",
        switchingToLocal: 'Passage en mode local -- les modeles seront precharges automatiquement.',
        imageGenCloudOnly:
            "Remarque : La generation d'images est disponible uniquement en mode Cloud ou Hybride.",
    },
    offlineAi: {
        title: 'Cache IA locale hors ligne',
        description:
            'Prechargez les modeles locaux de texte et de vision pendant que vous etes en ligne afin que les diagnostics fonctionnent encore lorsque le reseau est indisponible.',
        preload: 'Precharger les modeles hors ligne',
        preloading: 'Prechargement...',
        ready: 'Les modeles hors ligne sont prets.',
        partial:
            'Certains actifs de modeles sont prets, mais le prechauffage du cache est incomplet.',
        error: 'Le prechargement du modele a echoue. Reessayez avec une connexion stable.',
        idle: "Aucun prechargement de modele hors ligne n'a encore ete effectue.",
        cacheState: 'Details du cache : {{value}}',
        persistentStorage: 'Stockage persistant : {{value}}',
        webGpuSupported: 'WebGPU est disponible sur cet appareil.',
        webGpuUnavailable:
            "WebGPU n'est pas disponible, l'application utilisera le repli Transformer.js.",
        onnxBackend: 'Backend ONNX : {{value}}',
        webLlmReady: 'WebLLM est pret comme runtime local haute performance.',
        webLlmFallback: "WebLLM n'est pas actif ; l'IA locale utilisera le repli Transformer.js.",
        readyAt: 'Dernier prechargement reussi : {{value}}',
        yes: 'accorde',
        no: 'non accorde',
        unknown: 'inconnu',
        offlineHint:
            "Mettez l'application en ligne pour prechauffer le cache de modeles avant de compter sur l'IA hors ligne.",
        forceWasm: 'Forcer le backend WASM',
        autoPreload: 'Telecharger les modeles au demarrage',
        preloadBlockedLocalOnly:
            'Le mode local uniquement est actif, les telechargements de modeles sont donc bloques. Desactivez-le dans Confidentialite pour telecharger.',
        preloadFailed:
            "Le telechargement du modele ne s'est pas termine. Verifiez la connexion et reessayez.",
        autoPreloadHint:
            "Telecharge les modeles d'IA hors ligne en arriere-plan au demarrage. Desactive par defaut : plusieurs centaines de megaoctets depuis le CDN HuggingFace. Ignore automatiquement sur les connexions limitees ou lentes, dans les navigateurs qui exposent les informations de connexion.",
        forceWasmHint:
            'Ignorer la detection automatique de WebGPU et toujours utiliser le backend WASM. Utile pour le debogage.',
        enableWebGpu: "Activer l'acceleration WebGPU", // machine-translated, review needed
        enableWebGpuHint:
            "Utiliser le GPU pour l'inference IA locale lorsque disponible. Offre une inference 3-8x plus rapide. Desactivez pour forcer le mode CPU uniquement.",
        webGpuTier: 'Niveau GPU : {{value}}',
        webGpuVram: 'VRAM GPU : {{value}} Mo',
        webGpuVendor: 'GPU : {{value}}',
        webGpuBatteryGated:
            'WebGPU en pause -- batterie en dessous de 15%. Branchez pour reactiver.',
        webGpuFeatureF16: 'shader-f16 : {{value}}',
        webGpuDeviceCleanup:
            "La memoire GPU est automatiquement liberee lorsque l'onglet est masque pendant 30 secondes.",
        preferredModel: 'Modele texte prefere',
        modelAuto: 'Auto (Qwen2.5-1.5B)',
        modelQwen25: 'Qwen2.5-1.5B (Equilibre)',
        modelQwen3: 'Qwen2.5-0.5B (Leger)',
        benchPreloadTime: 'Dernier prechargement : {{value}} s',
        benchInferenceSpeed: "Vitesse d'inference : {{value}} tok/s",
        benchNotAvailable: 'Lancez un prechargement pour voir les donnees de performance.',
        // Selecteur de modele LLM
        modelSelector: {
            title: 'Selection du modele LLM',
            subtitle: 'Choisissez quel modele IA local utiliser pour la generation de texte.',
            autoLabel: 'Auto (Recommande)',
            autoDesc: 'Selectionne automatiquement le meilleur modele pour votre appareil.',
            currentAuto: 'Votre appareil : {{model}}',
            recommended: 'Recommande',
            downloadSize: '{{size}} Mo telechargement',
            largeDownload: 'Telechargement volumineux',
            loading: 'Chargement du modele...',
            model_05B_desc: 'Modele ultra-leger pour tout appareil. Rapide mais qualite limitee.',
            model_15B_desc: 'Modele equilibre pour GPUs milieu de gamme. Bon support multilingue.',
            model_3B_desc: 'Raisonnement de haute qualite. Meilleur choix pour GPUs performants.',
            model_4B_desc: 'Raisonnement fort et suivi des instructions. Option la plus grande.',
            webGpu: 'WebGPU',
        },
        // Embedding & Semantic RAG
        embeddingModelReady:
            "Le modele d'embedding (MiniLM) est pret pour la recherche semantique.",
        embeddingModelMissing:
            "Modele d'embedding non charge. Le RAG semantique utilisera le repli par mots-cles.",
        enableSemanticRag: 'Recherche RAG semantique',
        enableSemanticRagHint:
            'Utiliser des embeddings vectoriels pour une recuperation plus precise du contexte du journal de culture au lieu de la correspondance par mots-cles.',
        // NLP Models
        sentimentModelReady: "Le modele d'analyse de sentiment est pret.",
        sentimentModelMissing: 'Modele de sentiment non charge.',
        summarizationModelReady: 'Le modele de resume est pret.',
        summarizationModelMissing: 'Modele de resume non charge.',
        zeroShotTextModelReady: 'Le modele de classification de requetes est pret.',
        zeroShotTextModelMissing: 'Modele de classification de requetes non charge.',
        enableSentiment: 'Analyse de sentiment du journal',
        enableSentimentHint:
            "Analyser le ton emotionnel des entrees du journal pour suivre l'humeur du cultivateur et detecter des tendances.",
        enableSummarization: 'Resume de texte',
        enableSummarizationHint:
            'Condenser les longs journaux de culture et les historiques de chat du mentor en resumes concis.',
        enableQueryClassification: 'Routage intelligent des requetes',
        enableQueryClassificationHint:
            'Categoriser automatiquement les questions pour ameliorer la pertinence des reponses IA.',
        // Eco Mode
        ecoMode: 'Mode Eco',
        ecoModeHint:
            "Forcer le backend WASM et les modeles les plus petits pour reduire l'utilisation CPU/GPU jusqu'a 70 %. Ideal pour les appareils bas de gamme ou les economies de batterie.",
        ecoModeForced: 'Forcer le Mode Eco',
        ecoModeForcedHint:
            "Toujours executer en mode eco, quel que soit l'etat de la batterie ou de la memoire. Remplace la detection automatique.",
        batteryGatingToast:
            'Batterie a {{level}}% -- IA locale en pause, redirection vers cloud/heuristiques.',
        ecoAutoActivatedToast:
            'Mode eco active automatiquement en raison de batterie faible (<25%).',
        ecoAutoDeactivatedToast:
            'Batterie recuperee -- mode eco desactive, retour au mode hybride.',
        oomPressureToast:
            'Pression memoire ({{percent}}% heap) -- {{level}}: workers termines pour eviter un crash.',
        batteryStatusLabel: 'Batterie',
        gpuStatusAvailable: 'GPU : Disponible',
        gpuStatusGated: 'GPU : En pause (batterie)',
        ecoStatusActive: 'Eco : Actif',
        ecoStatusInactive: 'Eco : Inactif',
        // OPFS Model Cache
        opfsCacheTitle: 'Cache de modeles ML (OPFS)',
        opfsAvailable: 'OPFS disponible',
        opfsUnavailable:
            'OPFS indisponible -- les modeles seront retelecharges au demarrage a froid',
        opfsCachedModels: 'Modeles en cache : {{count}}',
        opfsCacheSize: 'Taille du cache : {{size}}',
        opfsClearCache: 'Vider le cache de modeles',
        opfsClearCacheConfirm: 'Les modeles seront retelecharges lors de la prochaine utilisation.',
        persistentStorageGranted: 'Stockage persistant : Accorde',
        persistentStorageDenied:
            'Stockage persistant : Non accorde (le navigateur peut supprimer les donnees)',
        // Persistent Cache
        enablePersistentCache: "Cache d'inference persistant",
        enablePersistentCacheHint:
            "Stocker les reponses IA dans IndexedDB afin que les requetes repetees retournent instantanement, meme apres le rechargement de l'application.",
        persistentCacheSize: 'Reponses en cache : {{value}}',
        clearPersistentCache: "Vider le cache d'inference",
        // Telemetry
        enableTelemetry: 'Telemetrie IA locale',
        enableTelemetryHint:
            "Suivre la vitesse d'inference, le debit de tokens et l'utilisation des modeles localement. Aucune donnee ne quitte l'appareil.",
        telemetryInferences: 'Total des inferences : {{value}}',
        telemetryAvgLatency: 'Latence moyenne : {{value}} ms',
        telemetryAvgSpeed: 'Vitesse moyenne : {{value}} tok/s',
        telemetryCacheHitRate: 'Taux de succes du cache : {{value}}%',
        telemetrySuccessRate: 'Taux de reussite : {{value}}%',
        telemetryPeakSpeed: 'Vitesse maximale : {{value}} tok/s',
        // Advanced
        inferenceTimeout: "Delai d'inference",
        inferenceTimeoutHint:
            'Temps maximum en secondes pour attendre une reponse IA locale unique.',
        maxCacheSize: "Nombre max d'entrees en cache",
        maxCacheSizeHint: "Nombre maximum de resultats d'inference mis en cache dans IndexedDB.",
        // Progressive Quantization
        quantizationLevel: 'Quantification du modele',
        quantizationLevelHint:
            'Controle la precision et la taille du modele. Auto selectionne la meilleure option en fonction de votre GPU et de votre memoire. q4f16 utilise le float16 4 bits pour les GPU haut de gamme, q4 utilise le modele leger 0.5B pour une compatibilite elargie.',
        quantAuto: 'Auto (base sur la VRAM)',
        quantQ4f16: 'q4f16 (Premium, 1.5B)',
        quantQ4: 'q4 (Standard, 0.5B)',
        quantNone: 'Aucune (Precision complete)',
        quantActiveProfile:
            "Profil actif : {{sizeTier}} {{quantLevel}} -- ~{{savings}}% d'economies",
        // Model Status Section
        modelStatusTitle: "Apercu de l'etat des modeles",
        modelsLoaded: '{{loaded}} sur {{total}} modeles prets',
        // Health & Device
        healthStatus: 'Sante IA : {{value}}',
        deviceClass: "Classe d'appareil : {{value}}",
        // Language Detection
        langDetectionReady: 'Le modele de detection de langue est pret.',
        langDetectionMissing: 'Modele de detection de langue non charge.',
        // Image Similarity
        imgSimilarityReady: "La similarite d'images (caracteristiques CLIP) est prete.",
        imgSimilarityMissing: "Modele de similarite d'images non charge.",
        // Performance Alerts
        perfDegradedWarning:
            "L'IA locale est lente ({{tokPerSec}} tok/s). Envisagez de fermer d'autres onglets ou de passer a un modele plus leger.",
        perfDegradedDowngrade:
            "La vitesse d'inference a diminue. Il est recommande de passer a un modele plus leger.",
        perfDegradedCloseTabs:
            "La vitesse d'inference a diminue. Fermer les onglets inutilises peut liberer de la memoire GPU.",
        // Error Messages (detailed, stage-specific)
        errorModelDownload:
            "Echec du telechargement du modele. Verifiez votre connexion et l'espace libre.",
        errorQuotaExceeded:
            "Espace de stockage insuffisant ({{available}} Mo libres, ~{{required}} Mo necessaires). Liberez de l'espace et reessayez.",
        errorDeviceLost: 'Connexion GPU perdue. Le modele sera recharge automatiquement.',
        errorInferenceTimeout: "L'inference IA a expire. Passage a l'analyse rapide.",
        errorNetworkRequired:
            'Le telechargement initial du modele necessite une connexion internet.',
        errorMemoryPressure: "Memoire du dispositif faible. Mode d'analyse leger en cours.",
        errorBatteryLow:
            "Batterie en dessous de 15%. Acceleration GPU en pause pour economiser l'energie.",
        errorModelCorrupted:
            'Les donnees du modele en cache semblent corrompues. Re-telechargement...',
        // Warnings & Info
        warningFallbackActive: 'Analyse rapide active (mode hors ligne)',
        warningMobileData:
            'Ceci telechargera environ {{size}} Mo. Continuer sur les donnees mobiles?',
        warningMobileDataTitle: 'Gros telechargement',
        warningMobileDataConfirm: 'Telecharger',
        warningMobileDataCancel: 'Annuler',
        infoUsingLocal: 'Execution locale sur votre appareil',
        infoUsingCloud: "Utilisation de l'IA cloud",
        infoUsingHeuristic: "Utilisation de l'analyse rapide",
        // Download Progress Stages
        downloadStageDownloading: 'Telechargement du modele...',
        downloadStageInitializing: 'Initialisation du modele...',
        downloadStageReady: 'Modele pret',
        downloadStageFailed: 'Echec du telechargement',
        downloadCancelButton: 'Annuler le telechargement',
        downloadRetryButton: 'Reessayer le telechargement',
        // Storage Info
        storageAvailable: 'Stockage disponible: {{value}} Mo',
        storageInsufficient: 'Stockage insuffisant pour le telechargement du modele',
    },
    localAiDiag: {
        reasons: {
            active: 'WebLLM est actif et fonctionne sur le GPU.',
            'insecure-context': 'WebGPU necessite un contexte securise (HTTPS ou localhost).',
            'no-webgpu-api': 'Ce navigateur ne prend pas en charge WebGPU.',
            'no-gpu-adapter': "Aucun adaptateur GPU compatible n'a ete trouve.",
            'vram-insufficient': 'Pas assez de memoire GPU (VRAM) pour le modele selectionne.',
            'no-model-profile':
                "Aucun profil de modele ne correspond aux capacites actuelles de l'appareil.",
            'force-wasm-override':
                'WebGPU desactive -- Forcer WASM est active dans les parametres.',
            'browser-unsupported':
                'Votre navigateur ne prend pas en charge les fonctionnalites WebGPU requises.',
            'adapter-request-timeout': "La requete de l'adaptateur GPU a expire apres 5 secondes.",
            'unknown-error':
                "Une erreur inattendue s'est produite lors de l'initialisation de WebGPU.",
        },
    },
    general: {
        title: 'Parametres generaux',
        language: 'Langue',
        theme: 'Theme',
        themes: {
            midnight: 'Minuit',
            forest: 'Foret',
            purpleHaze: 'Brume violette',
            desertSky: 'Ciel du desert',
            roseQuartz: 'Quartz rose',
            rainbowKush: 'Rainbow Kush',
            ogKushGreen: 'OG Kush Green',
            runtzRainbow: 'Runtz Rainbow',
            lemonSkunk: 'Lemon Skunk',
        },
        fontSize: 'Taille de police',
        fontSizes: {
            sm: 'Petite',
            base: 'Normale',
            lg: 'Grande',
        },
        defaultView: 'Vue par defaut au demarrage',
        installApp: "Installer l'application",
        installAppDesc:
            "Installez CannaGuide 2025 sur votre appareil pour une experience native, y compris l'acces hors ligne.",
        uiDensity: "Densite de l'interface",
        uiDensities: {
            comfortable: 'Confortable',
            compact: 'Compact',
        },
        dyslexiaFont: 'Police adaptee a la dyslexie',
        dyslexiaFontDesc: 'Utilise la police Atkinson Hyperlegible pour une meilleure lisibilite.',
        reducedMotion: 'Mouvement reduit',
        reducedMotionDesc: 'Desactive ou reduit les animations et les effets de mouvement.',
        highContrastMode: 'Mode contraste eleve',
        highContrastModeDesc:
            "Augmente le contraste et la definition des bords pour les surfaces critiques de l'interface.",
        colorblindMode: 'Mode daltonien',
        colorblindModeDesc:
            "Ajuste les couleurs de l'application pour differents types de deficience de la vision des couleurs.",
        colorblindModes: {
            none: 'Aucun',
            protanopia: 'Protanopie (daltonisme rouge)',
            deuteranopia: 'Deuteranopie (daltonisme vert)',
            tritanopia: 'Tritanopie (daltonisme bleu)',
        },
    },
    languages: {
        en: 'Anglais',
        de: 'Allemand',
        es: 'Espagnol',
        fr: 'Francais',
        nl: 'Neerlandais',
    },
    tts: {
        title: 'Voix & Synthese vocale',
        ttsOutput: 'Sortie vocale (Synthese vocale)',
        voiceControlInput: 'Commande vocale (Entree)',
        ttsEnabled: 'Activer la synthese vocale',
        ttsEnabledDesc:
            "Ajoute des boutons pour faire lire le contenu de l'application a voix haute.",
        voice: 'Voix',
        noVoices: 'Aucune voix disponible pour la langue actuelle.',
        rate: 'Debit vocal',
        pitch: 'Hauteur',
        volume: 'Volume',
        highlightSpeakingText: 'Surligner le texte en cours de lecture',
        highlightSpeakingTextDesc:
            'Met visuellement en evidence le bloc de texte en cours de lecture.',
        testVoice: 'Tester la voix',
        testVoiceSentence: 'Ceci est un test de la voix selectionnee.',
        voiceControl: {
            browserSpeechConsent: 'Traitement vocal du navigateur',
            browserSpeechConsentDesc:
                "Autorisez le service vocal du navigateur \u00E0 traiter l'audio du microphone. Vous pouvez r\u00E9voquer cette autorisation \u00E0 tout moment ; le mode local uniquement bloque toujours la reconnaissance vocale du navigateur.",
            allowBrowserSpeechConsent: 'Verifier et autoriser',
            revokeBrowserSpeechConsent: "R\u00E9voquer l'autorisation",
            enabled: 'Activer la commande vocale',
            enabledDesc:
                "Contr\u00F4lez l'application \u00E0 l'aide de commandes vocales simples. Elles utilisent la reconnaissance vocale de votre navigateur, que certains navigateurs traitent en ligne ; le mode local uniquement les d\u00E9sactive.",
            hotwordEnabled: 'Mot-cle permanent',
            hotwordEnabledDesc:
                'Garde le microphone pret pour les mots de reveil mains libres lorsque le navigateur le prend en charge.',
            continuousListening: 'Ecoute Continue',
            continuousListeningDesc:
                "Continue d'ecouter apres chaque commande pour enchainer plusieurs commandes vocales sans reactiver.",
            confirmationSound: 'Sons de confirmation',
            confirmationSoundDesc:
                "Joue un court son lorsqu'une commande vocale est reconnue avec succes.",
            offlineStt: 'Reconnaissance vocale hors ligne',
            offlineSttDesc:
                "Utilise Whisper-Tiny (75 Mo) pour la reconnaissance vocale sur l'appareil en mode hors ligne. La premiere utilisation necessite un telechargement unique du modele.",
            offlineSttStatus: 'Etat du modele',
            offlineSttReady: 'Pret',
            offlineSttLoading: 'Chargement...',
            offlineSttNotLoaded: 'Non charge',
            offlineSttUnavailable: 'Non pris en charge dans ce navigateur',
        },
        commands: {
            title: 'Reference des commandes',
            description:
                'Voici une liste de commandes que vous pouvez utiliser lorsque la commande vocale est active. Commencez simplement par "Aller a..." ou "Rechercher...".',
            searchPlaceholder: 'Rechercher des commandes...',
            groups: {
                navigation: 'Navigation',
                strains: 'Varietes',
                plants: 'Plantes',
            },
            goTo: 'Aller a {{view}}',
            searchFor: 'Rechercher [nom de la variete]',
            resetFilters: 'Reinitialiser les filtres',
            showFavorites: 'Afficher les favoris',
            waterAll: 'Arroser toutes les plantes',
        },
        readThis: 'Lire cette section a voix haute',
        play: 'Lecture',
        pause: 'Pause',
        next: 'Suivant',
        stop: 'Arreter',
    },
    voice: {
        wakeWord: {
            title: "Moteur de Mot d'Activation",
            engine: "Moteur de Mot d'Activation",
            engineDesc: "Choisissez le moteur qui ecoute le mot d'activation.",
            regex: 'Regex (integre)',
            porcupine: 'Porcupine (WASM)',
            accessKey: "Cle d'Acces Porcupine",
            accessKeyDesc: "Votre cle d'acces Picovoice. Stockee chiffree localement.",
            accessKeyPlaceholder: "Entrez la cle d'acces...",
            keyword: "Mot d'Activation",
        },
        cloudTts: {
            title: 'TTS Cloud (optionnel)',
            enabled: 'Activer le TTS Cloud',
            enabledDesc: 'Utilisez un fournisseur vocal cloud pour une meilleure qualite vocale.',
            provider: 'Fournisseur',
            apiKey: 'Cle API',
            apiKeyDesc:
                'Votre cle API fournisseur. Chiffree localement, jamais envoyee a nos serveurs.',
            apiKeyPlaceholder: 'Entrez la cle API...',
            privacyNote:
                'Votre cle API est chiffree localement. Aucune donnee nest envoyee a nos serveurs.',
        },
        advanced: {
            title: 'Options Vocales Avancees',
            workerEnabled: 'Worker Vocal (arriere-plan)',
            workerEnabledDesc:
                "Traite les commandes vocales dans un worker en arriere-plan. Active la forme d'onde dynamique et une UI plus fluide.",
            analyticsEnabled: 'Analyse Vocale (opt-in)',
            analyticsEnabledDesc:
                "Collecte des statistiques d'utilisation anonymes. Aucune transcription ni donnee personnelle n'est stockee.",
            refreshStats: 'Actualiser',
            export: 'Exporter',
            clear: 'Effacer',
            totalCommands: 'Commandes Totales',
            successRate: 'Taux de Reussite',
            avgLatency: 'Latence Moy.',
            hotwordCount: 'Detections de Hotword',
        },
    },
    strains: {
        title: 'Parametres de la vue des varietes',
        defaultSort: 'Ordre de tri par defaut',
        defaultViewMode: "Mode d'affichage par defaut",
        strainsPerPage: 'Elements par page',
        viewModes: {
            list: 'Liste',
            grid: 'Grille',
        },
        visibleColumns: 'Colonnes visibles (vue liste)',
        visibleColumnsDesc: 'Choisissez les colonnes de donnees a afficher dans la vue liste.',
        columns: {
            type: 'Type',
            thc: 'THC',
            cbd: 'CBD',
            floweringTime: 'Temps de floraison',
        },
        sortKeys: {
            name: 'Nom',
            thc: 'THC',
            cbd: 'CBD',
            floweringTime: 'Temps de floraison',
            difficulty: 'Difficulte',
            type: 'Type',
            yield: 'Rendement',
            height: 'Hauteur',
        },
        sortDirections: {
            asc: 'Croissant',
            desc: 'Decroissant',
        },
        defaults: {
            title: 'Valeurs par defaut & Comportement',
            prioritizeTitle: 'Prioriser mes varietes & favoris',
            prioritizeDesc:
                'Toujours afficher vos varietes personnalisees et favorites en haut de la liste.',
            sortDirection: 'Direction du tri',
        },
        listView: {
            title: 'Personnalisation de la vue liste',
            description: 'Personnalisez les colonnes affichees dans la vue liste.',
        },
        advanced: {
            title: 'Fonctionnalites avancees',
            genealogyLayout: 'Disposition genealogique par defaut',
            genealogyDepth: 'Profondeur initiale de la genealogie par defaut',
            aiTipsExperience: "Niveau d'experience par defaut pour les conseils IA",
            aiTipsFocus: 'Focus par defaut des conseils IA',
        },
    },
    plants: {
        title: 'Plantes & Simulation',
        realtimeEngine: 'Moteur temps reel',
        behavior: 'Comportement de la simulation',
        calibration: 'Calibration environnementale',
        physics: 'Physique avancee de simulation (Expert)',
        showArchived: 'Afficher les cultures terminees',
        showArchivedDesc: 'Affiche les plantes terminees/recoltees sur le tableau de bord.',
        archivedHiddenTitle: 'Culture archivee masquee',
        archivedHiddenDesc:
            'Cet emplacement contient une culture terminee actuellement masquee pour un tableau de bord en direct plus propre.',
        inspectArchived: 'Inspecter la culture archivee',
        autoGenerateTasks: 'Generation automatique des taches',
        autoGenerateTasksDesc: "Cree automatiquement des taches pour les actions comme l'arrosage.",
        realtimeSimulation: 'Simulation en temps reel',
        realtimeSimulationDesc: 'La simulation de plantes continue de fonctionner en arriere-plan.',
        autoJournaling: 'Journalisation automatique',
        logStageChanges: "Enregistrer les changements d'etape",
        logProblems: 'Enregistrer les problemes',
        logTasks: 'Enregistrer les taches',
        simulationProfile: 'Profil de simulation',
        simulationProfileDesc:
            'Applique un ensemble documente de courbes de reponse pour le stress environnemental, la volatilite des nutriments, la pression parasitaire et la precision post-recolte tout en gardant la chronologie strictement en temps reel.',
        simulationProfiles: {
            beginner: 'Debutant',
            intermediate: 'Intermediaire',
            expert: 'Expert',
        },
        pestPressure: 'Pression parasitaire',
        pestPressureDesc:
            "Alimente une courbe de pression parasitaire non lineaire. Les valeurs basses restent indulgentes ; les valeurs elevees augmentent la probabilite d'epidemie beaucoup plus rapidement.",
        nutrientSensitivity: 'Sensibilite aux nutriments',
        nutrientSensitivityDesc:
            'Intensite de la reaction de la plante aux desequilibres nutritifs.',
        environmentalStability: 'Stabilite environnementale',
        environmentalStabilityDesc:
            "Pilote une courbe d'instabilite deterministe pour la derive quotidienne de temperature et d'humidite. Les valeurs basses amplifient les oscillations de maniere forte au lieu de lineaire.",
        leafTemperatureOffset: 'Decalage de temperature foliaire (degC)',
        leafTemperatureOffsetDesc:
            "Simule combien les feuilles sont plus froides (negatif) ou plus chaudes (positif) que l'air ambiant. Impact direct sur le calcul du VPD.",
        lightExtinctionCoefficient: 'Penetration de la lumiere (valeur k)',
        lightExtinctionCoefficientDesc:
            'Controle la penetration de la lumiere dans la canopee. Une valeur plus basse signifie une meilleure penetration. Affecte la photosynthese des feuilles inferieures.',
        nutrientConversionEfficiency: 'Efficacite de conversion des nutriments',
        nutrientConversionEfficiencyDesc:
            'Efficacite avec laquelle la plante convertit les nutriments absorbes en biomasse. Une valeur plus elevee signifie plus de croissance pour la meme quantite de nutriments.',
        stomataSensitivity: 'Sensibilite des stomates',
        stomataSensitivityDesc:
            "Controle la rapidite avec laquelle la plante ferme ses stomates en conditions de VPD eleve pour conserver l'eau. Une valeur plus elevee signifie une meilleure tolerance a la secheresse.",
        altitudeM: 'Altitude de culture',
        altitudeMDesc:
            "Applique une correction barometrique du VPD basee sur l'elevation de votre salle de culture au-dessus du niveau de la mer.",
        growTech2026: 'Technologies de culture 2026', // machine-translated, review needed
        dynamicLighting: 'Eclairage dynamique',
        dynamicLightingDesc:
            "Active l'eclairage adaptatif au spectre qui ajuste automatiquement la sortie LED (bleu pour veg, rouge pour floraison) selon la phase de croissance et le VPD.",
        enableAeroponics: 'Mode aeroponique',
        enableAeroponicsDesc:
            "Active les parametres de simulation specifiques a l'aeroponique : absorption plus rapide, modele de consommation d'eau reduite et timings de brumisation.",
        co2Enrichment: "Simulation d'enrichissement CO2",
        co2EnrichmentDesc:
            'Active les effets CO2 dans le moteur de simulation. Definissez la ppm cible pour les calculs de rendement.',
        co2TargetPpm: 'Cible CO2 (ppm)',
        smartFertigationAlerts: 'Alertes de fertirrigation intelligentes',
        smartFertigationAlertsDesc:
            'Recevez des alertes automatisees lorsque le pH ou la CE sort des plages optimales.',
    },
    notifications: {
        title: 'Notifications',
        enableAll: 'Activer toutes les notifications',
        enableAllDesc:
            'Interrupteur principal pour les alertes du navigateur et du service worker.',
        browserBlocked:
            'Les notifications du navigateur sont bloqu\u00e9es. Veuillez autoriser les notifications dans les param\u00e8tres de votre navigateur pour recevoir les alertes de culture.',
        browserUnsupported: 'Ce navigateur ne prend pas en charge les notifications push.',
        permissionNotGranted:
            "L'autorisation des notifications n'a pas \u00e9t\u00e9 accord\u00e9e. Elles restent d\u00e9sactiv\u00e9es.",
        permissionRequestFailed:
            "Impossible de demander l'autorisation des notifications. Elles restent d\u00e9sactiv\u00e9es. Vous pouvez r\u00e9essayer.",
        stageChange: "Changement d'etape",
        problemDetected: 'Probleme detecte',
        harvestReady: 'Recolte prete',
        newTask: 'Nouvelle tache',
        lowWaterWarning: "Avertissement niveau d'eau bas",
        phDriftWarning: 'Avertissement derive du pH',
        quietHours: 'Heures calmes',
        enableQuietHours: 'Activer les heures calmes',
        quietHoursDesc: 'Les notifications seront mises en sourdine pendant cette periode.',
        quietHoursStart: 'Debut des heures calmes',
        quietHoursEnd: 'Fin des heures calmes',
    },
    defaults: {
        title: 'Valeurs par defaut',
        growSetup: 'Configuration de culture par defaut',
        export: "Format d'export par defaut",
        journalNotesTitle: 'Notes de journal par defaut',
        wateringNoteLabel: "Note pour l'arrosage",
        feedingNoteLabel: "Note pour l'alimentation",
    },
    data: {
        title: 'Gestion des donnees',
        storageInsights: 'Apercu du stockage',
        dbStore: {
            title: 'Details du stockage IndexedDB',
            loading: 'Chargement des donnees...',
            empty: 'Informations de stockage indisponibles.',
        },
        offlineQueue: {
            title: "File d'attente hors ligne",
            description:
                'Les actions enregistrees hors ligne sont rejouees localement une fois en ligne. Distinct de la synchronisation Gist cloud.',
            loading: 'Chargement de la file...',
            count: '{{count}} action(s) enregistrée(s)',
            refresh: 'Actualiser',
            retrySync: 'Relancer la synchronisation',
            syncing: 'Synchronisation demandee...',
            syncRequested:
                'Synchronisation en arriere-plan demandee. Les actions en file seront rejouees sous peu.',
            syncUnavailable:
                "La synchronisation en arriere-plan n'est pas disponible dans ce navigateur. Les actions sont rejouees lorsque l'app est de nouveau en ligne.",
            clear: 'Vider la file',
            clearConfirmTitle: 'Vider la file hors ligne ?',
            clearConfirmText:
                'Supprimer toutes les actions hors ligne en attente ? Les modifications non synchronisees liees a la file peuvent ne pas etre rejouees.',
            clearConfirmButton: 'Vider la file',
            clearSuccess: "File d'actions hors ligne videe.",
            clearError: 'Impossible de vider la file hors ligne.',
            actionJournal: 'Entree de journal',
            blocked: 'Non rejouable ; conservée pour examen',
        },
        crdtDocSize: 'Document CRDT',
        crdtFallback:
            'Synchronisation CRDT en mode de secours (LWW). Fusion hors ligne desactivee.',
        crdtSizeWarning: 'Le document CRDT depasse 1 Mo. Envisagez un nettoyage du stockage.',
        backupAndRestore: 'Sauvegarde & Restauration',
        dangerZone: 'Zone de danger',
        importData: 'Importer des donnees',
        importDataDesc:
            "Restaurer une sauvegarde de l'application a partir d'un fichier JSON. Cela ecrasera toutes les donnees actuelles.",
        importConfirmTitle: "Confirmer l'importation",
        importConfirmText:
            'Etes-vous sur ? Toutes vos donnees actuelles seront remplacees par le contenu du fichier selectionne. Cette action est irreversible.',
        importConfirmButton: 'Importer & Ecraser',
        importSuccess: "Donnees importees avec succes. L'application va maintenant se recharger.",
        importError:
            "L'importation a echoue. Veuillez vous assurer qu'il s'agit d'un fichier de sauvegarde valide.",
        importNewerVersion:
            "Cette sauvegarde a \u00E9t\u00E9 cr\u00E9\u00E9e avec une version plus r\u00E9cente de CannaGuide. Rechargez l'application pour obtenir la version plus r\u00E9cente, puis importez \u00E0 nouveau la sauvegarde. Rien n'a \u00E9t\u00E9 modifi\u00E9.",
        setAside: {
            title: 'Donn\u00E9es mises de c\u00F4t\u00E9',
            description:
                "CannaGuide n'a pas pu charger ces donn\u00E9es enregistr\u00E9es et en a donc gard\u00E9 une copie au lieu de les supprimer. T\u00E9l\u00E9chargez la copie pour la conserver ; le t\u00E9l\u00E9chargement ne contient ni le code PIN de l'application ni la cl\u00E9 de synchronisation, conservez donc aussi la cl\u00E9 de synchronisation ailleurs. Restaurer remplace vos donn\u00E9es actuelles par celle-ci et ne fonctionne que si cette version peut la lire.",
            download: 'T\u00E9l\u00E9charger la copie',
            restore: 'Restaurer',
        },
        restoreBlocked:
            'La restauration des donnees est temporairement bloquee par une operation de recuperation securisee.',
        resetError:
            "La reinitialisation n'a pas pu aboutir. Vos donnees enregistrees n'ont pas ete modifiees.",
        sliceResetError:
            "Cette section n'a pas pu etre reinitialisee. Vos donnees enregistrees n'ont pas ete modifiees.",
        growExportTitle: 'Sauvegarde par Culture',
        growExportDesc: 'Exporter "{{name}}" avec {{count}} plantes en fichier JSON portable.',
        exportGrow: 'Exporter cette Culture',
        importGrow: 'Importer une Culture',
        growImportDesc: 'Importer un fichier de culture exporte precedemment (format v2.0).',
        growImportSuccess: 'Culture "{{name}}" importee avec succes.',
        growImportError:
            "Importation echouee. Veuillez verifier qu'il s'agit d'un fichier d'exportation de culture valide (v2.0).",
        growImportLimit:
            "Importation refus\u00E9e : vous avez d\u00E9j\u00E0 le maximum de {{max}} cultures. Supprimez d'abord une culture.",
        growImportAlreadyPresent:
            "Importation refus\u00E9e : les plantes de ce fichier sont d\u00E9j\u00E0 dans l'app.",
        growImportPlantLimit:
            "Importation refus\u00E9e : il n'y a pas assez d'emplacements libres pour les plantes de ce fichier. Au plus trois plantes peuvent \u00EAtre cultiv\u00E9es en m\u00EAme temps.",
        totalUsage: 'Utilisation totale',
        lastBackup: 'Derniere sauvegarde',
        noBackup: 'Aucune sauvegarde creee',
        autoBackup: 'Sauvegarde automatique',
        persistenceTitle: 'Persistance & Instantanes',
        persistenceInterval: 'Cadence de sauvegarde',
        backupOptions: {
            off: 'Desactive',
            daily: 'Quotidien',
            weekly: 'Hebdomadaire',
        },
        persistenceOptions: {
            fast: 'Rapide (0.5s)',
            balanced: 'Equilibre (1.5s)',
            batterySaver: 'Economie de batterie (5s)',
        },
        localOnlyBadge: 'Local uniquement',
        localOnlyDesc:
            'Toutes vos donnees restent sur cet appareil. Aucun compte necessaire -- jamais.',
        sync: {
            title: 'Synchronisation cloud en un clic',
            description:
                "Sauvegardez et restaurez l'integralite de l'etat de votre application via un Gist GitHub anonyme. Aucun compte ni inscription requis.",
            unavailableDescription: 'La synchronisation cloud est temporairement indisponible.',
            pushButton: 'Envoyer vers le cloud',
            pullButton: 'Recuperer depuis le cloud',
            pushSuccess: 'Toutes les donnees synchronisees vers le Gist avec succes.',
            pullSuccess: "Donnees restaurees depuis le Gist. L'application va se recharger.",
            pushFailed: 'La synchronisation a echoue (HTTP {{status}}).',
            pullFailed: 'La recuperation a echoue (HTTP {{status}}).',
            noSyncFile: 'Aucune donnee de synchronisation CannaGuide trouvee dans ce Gist.',
            invalidPayload:
                'Les donnees du Gist sont corrompues ou ne constituent pas une sauvegarde CannaGuide valide.',
            invalidGistUrl: 'URL ou ID de Gist invalide.',
            lastSynced: 'Derniere synchronisation',
            never: 'Jamais',
            gistIdLabel: 'ID du Gist',
            gistIdPlaceholder: "Collez l'URL ou l'ID du Gist pour restaurer",
            enableSync: 'Activer la synchronisation cloud',
            disableSync: 'Desactiver la synchronisation cloud',
            enabled: 'Active',
            disabled: 'Desactive',
            confirmPull:
                'Cela ecrasera TOUTES les donnees actuelles avec la sauvegarde du Gist. Continuer ?',
            confirmPullTitle: 'Restaurer depuis le cloud ?',
            syncing: 'Synchronisation...',
            connected: 'Connecte au Gist',
            blockedByLocalOnly:
                'La synchronisation cloud est desactivee tant que le mode Local uniquement est actif. Desactivez le mode Local uniquement dans Confidentialite & Securite pour utiliser la synchronisation cloud.',
            temporarilyUnavailable:
                "Nous avons trouve un bug qui ferait echouer chaque synchronisation immediatement, cette fonctionnalite est donc desactivee en attendant sa correction. Aucune donnee de synchronisation n'est envoyee a GitHub entre-temps.",
            gistSecurityWarning:
                "Vos donnees sont dans un Gist GitHub non liste. Bien que chiffrees, l'URL du Gist est accessible publiquement si elle est connue. Activez E2EE ci-dessous pour la protection.", // machine-translated, review needed
            encryptionKeyRequired:
                'Cette sauvegarde est chiffree. Veuillez fournir la cle de chiffrement pour la restaurer.',
            e2ee: {
                title: 'Chiffrement de bout en bout',
                description:
                    "Chiffrez votre sauvegarde avant l'envoi. Sans la cle, vos donnees Gist sont illisibles -- meme pour GitHub.",
                active: 'E2EE actif -- les sauvegardes sont chiffrees',
                generateKey: 'Generer une cle de chiffrement',
                keyGenerated:
                    "Cle de chiffrement generee. Conservez-la en securite -- vous en aurez besoin pour restaurer les sauvegardes sur d'autres appareils.",
                showKey: 'Afficher la cle',
                hideKey: 'Masquer la cle',
                copyKey: 'Copier la cle',
                keyCopied: 'Cle de chiffrement copiee dans le presse-papiers.',
            },
            conflictTitle: 'Conflit de synchronisation detecte',
            conflictDescription:
                'Vos donnees locales et la version cloud ont des modifications divergentes. Choisissez comment resoudre :',
            localChanges: 'Local uniquement',
            remoteChanges: 'Distant uniquement',
            conflictingItems: 'En conflit',
            merge: 'Fusion intelligente',
            keepLocal: 'Garder local',
            useCloud: 'Utiliser le cloud',
            viewDetails: 'Voir les details',
            pendingSync: 'Synchronisation en attente -- nouvelle tentative des la connexion...',
            synced: 'Synchronise a {{time}}',
            syncError: 'Echec de la synchronisation',
            statusIdle: 'Non synchronise',
            keepLocalConfirm:
                'Ceci supprimera toutes les modifications distantes et enverra votre etat local vers le cloud. Cette action est irreversible.',
            useCloudConfirm:
                'Ceci supprimera toutes les modifications locales et remplacera vos donnees par la version cloud. Cette action est irreversible.',
            migrating:
                'Migration de l ancien format de synchronisation -- l application va se recharger...',
        },
        replayOnboarding: 'Revoir le tutoriel',
        replayOnboardingConfirm:
            "Cela affichera le tutoriel de bienvenue au prochain demarrage de l'application. Continuer ?",
        replayOnboardingSuccess: 'Le tutoriel sera affiche au prochain demarrage.',
        resetPlants: 'Reinitialiser les plantes',
        resetPlantsConfirm:
            'Etes-vous sur de vouloir supprimer toutes vos plantes actuelles ? Cette action est irreversible.',
        resetPlantsSuccess: 'Toutes les plantes ont ete reinitialisees.',
        resetAll: 'Reinitialiser toutes les donnees',
        resetAllConfirm:
            'ATTENTION : Cela supprimera definitivement toutes vos plantes, parametres, favoris et varietes personnalisees. Etes-vous absolument sur ?',
        resetAllConfirmInput: "Pour confirmer, veuillez taper '{{phrase}}'.",
        resetAllConfirmPhrase: 'supprimer toutes les donnees',
        resetAllSuccess:
            "Toutes les donnees de l'application ont ete reinitialisees. L'application va se recharger.",
        exportAll: 'Exporter toutes les donnees',
        exportAsJson: 'Exporter en JSON',
        exportAsXml: 'Exporter en XML',
        exportConfirm:
            'Etes-vous sur de vouloir exporter toutes les donnees de votre application comme sauvegarde ?',
        exportSuccess: 'Toutes les donnees exportees avec succes !',
        exportError: "L'exportation a echoue.",
        clearArchives: 'Effacer les archives IA',
        clearArchivesDesc:
            'Supprime toutes les reponses sauvegardees du Mentor et du Conseiller IA.',
        clearArchivesConfirm:
            'Etes-vous sur de vouloir supprimer toutes vos reponses IA sauvegardees ?',
        clearArchivesSuccess: 'Toutes les archives IA ont ete effacees.',
        clearArchivesError:
            "Une copie plus ancienne de vos données contient encore les réponses de l'IA. Veuillez effacer à nouveau les archives.",
        runCleanup: 'Lancer le nettoyage du stockage maintenant',
        runCleanupDesc:
            "Archive automatiquement les anciens journaux de culture et supprime les anciennes photos qu'aucune entree du journal n'utilise pour liberer de l'espace. Les photos de votre journal sont conservees.",
        cleanupRunning: 'Nettoyage du stockage...',
        cleanupSuccess:
            'Nettoyage du stockage termine. {{count}} photos inutilisees supprimees et anciens journaux archives.',
        cleanupError: 'Le nettoyage du stockage a echoue. Veuillez reessayer.',
        storageWarningTitle: 'Le stockage se remplit.',
        storageWarningBody:
            "Envisagez de lancer un nettoyage bientot pour eviter les echecs d'enregistrement.",
        storageCriticalTitle: 'Stockage critiquement plein.',
        storageCriticalBody:
            "Lancez un nettoyage maintenant pour reduire le risque d'erreurs de quota IndexedDB.",
        storageCalculating: 'Calcul du stockage...',
        storageUnavailable: 'Informations de stockage indisponibles.',
        storageUsage: 'Utilisation du stockage',
        storageBreakdown: {
            plants: 'Donnees des plantes & Journaux',
            images: 'Photos sauvegardees',
            archives: 'Archives IA',
            customStrains: 'Varietes personnalisees',
            savedItems: 'Elements sauvegardes',
        },
        sliceReset: {
            title: 'Reinitialiser des sections individuelles',
            desc: 'Reinitialiser une seule section de donnees a ses valeurs par defaut sans affecter les autres donnees.',
            confirmTitle: 'Reinitialiser "{{slice}}" ?',
            confirmText:
                'Cela supprimera definitivement toutes les donnees de la section "{{slice}}" et rechargera l\'application. Cette action est irreversible.',
            confirmButton: 'Reinitialiser & Recharger',
            slices: {
                simulation: 'Plantes & Simulation',
                genealogy: 'Cache de genealogie',
                sandbox: 'Experiences sandbox',
                favorites: 'Favoris',
                notes: 'Notes sur les varietes',
                archives: 'Archives IA',
                savedItems: 'Elements sauvegardes',
                knowledge: 'Progression des connaissances',
                breeding: 'Donnees de croisement',
                userStrains: 'Varietes personnalisees',
            },
        },
        gdprTitle: 'Confidentialite (GDPR/DSGVO)',
        gdprExport: 'Exporter toutes les donnees personnelles',
        gdprExportDesc: 'Telecharger une copie complete de toutes les donnees (Art. 20 GDPR).',
        gdprExportError:
            "Toutes les donnees enregistrees n'ont pas pu etre lues, aucune exportation n'a donc ete creee ; vos donnees sont inchangees. Fermez les autres onglets CannaGuide ou redemarrez l'application, puis reessayez.",
        gdprErase: 'Effacer toutes les donnees',
        gdprEraseDesc:
            'Supprimer definitivement TOUTES les donnees de cet appareil (Art. 17 GDPR). Cette action est irreversible.',
        gdprEraseWarning:
            'Cela supprimera definitivement TOUTES les bases de donnees, le stockage local, les caches et les service workers. Tapez DELETE ALL pour confirmer.',
        gdprEraseConfirmPlaceholder: 'DELETE ALL',
        gdprSelectiveTitle: 'Suppression Selective de Bases de Donnees',
        gdprSelectiveDesc:
            'Supprimer des bases de donnees individuelles au lieu de toutes les donnees en une fois (Art. 17 GDPR suppression partielle).',
        gdprSelectiveDelete: 'Supprimer',
        gdprSelectiveConfirm:
            'Etes-vous sur de vouloir supprimer la base de donnees "{{name}}" ? Cette action est irreversible.',
        gdprSelectiveSuccess: 'Base de donnees "{{name}}" supprimee avec succes.',
        gdprSelectiveError: 'Echec de la suppression de la base de donnees "{{name}}".',
    },
    privacy: {
        title: 'Confidentialite & Securite',
        localOnlyMode: 'Mode local uniquement',
        localOnlyModeDesc:
            "Garde vos donn\u00E9es sur cet appareil et sur votre r\u00E9seau local. Tant qu'il est actif, CannaGuide n'envoie ni rapports d'erreurs ni requ\u00EAtes \u00E0 l'IA cloud ou \u00E0 la synth\u00E8se vocale cloud, ignore les recherches de vari\u00E9t\u00E9s en ligne et le partage communautaire, ne connecte les capteurs MQTT qu'\u00E0 des brokers de votre r\u00E9seau local, d\u00E9sactive les commandes vocales et la dict\u00E9e, car la reconnaissance vocale du navigateur peut traiter l'audio en ligne, et ne t\u00E9l\u00E9charge aucun mod\u00E8le d'IA locale : ceux d\u00E9j\u00E0 pr\u00E9sents sur cet appareil continuent de fonctionner. Cela vaut aussi pour le mod\u00E8le de chat (WebLLM). Le g\u00E9n\u00E9rateur d'images ne d\u00E9marre pas dans ce mode. Un t\u00E9l\u00E9chargement en cours au moment de l'activation est arr\u00EAt\u00E9, mais un fichier d\u00E9j\u00E0 commenc\u00E9 peut encore arriver.",
        localOnlyModeActive:
            "Le mode local uniquement est actif. Les rapports d'erreurs, l'IA cloud, la synth\u00E8se vocale cloud, les recherches de vari\u00E9t\u00E9s en ligne, le partage communautaire, les commandes vocales, la dict\u00E9e et les nouveaux t\u00E9l\u00E9chargements de mod\u00E8les d'IA locale sont d\u00E9sactiv\u00E9s, et MQTT est limit\u00E9 \u00E0 votre r\u00E9seau local. Le g\u00E9n\u00E9rateur d'images ne d\u00E9marre pas dans ce mode. D\u00E9sactivez-le pour retrouver les fonctions cloud.",
        requirePin: 'Exiger un PIN au demarrage',
        requirePinDesc: 'Protegez votre application avec un PIN a 4 chiffres.',
        setPin: 'Definir/Modifier le PIN',
        setPinDesc:
            'Enregistrer un PIN de deverrouillage local a 4 chiffres pour la protection au demarrage.',
        pinPlaceholder: 'Entrez 4 chiffres',
        savePin: 'Enregistrer le PIN',
        clearPin: 'Supprimer le PIN',
        clearAiHistory: "Effacer l'historique IA a la fermeture",
        clearAiHistoryDesc:
            "Supprime les réponses enregistrées du Mentor IA, du Conseiller et de l'IA locale au prochain démarrage de l'application.",
        unlockTitle: 'Deverrouiller CannaGuide',
        unlockDesc: 'Entrez votre PIN a 4 chiffres pour continuer.',
        unlockFailed: 'PIN incorrect. Reessayez.',
        unlockButton: 'Deverrouiller',
    },
    about: {
        title: "\u00C0 propos de l'application",
        projectInfo: 'Infos du projet & README',
        version: 'Version',
        update: {
            title: "Mises \u00E0 jour de l'application",
            check: 'Rechercher des mises \u00E0 jour',
            checking: 'Recherche de mises \u00E0 jour...',
            upToDate: 'Vous utilisez la derni\u00E8re version.',
            available: 'La version {{version}} est disponible.',
            notes: 'Notes de version',
            download: 'T\u00E9l\u00E9charger la mise \u00E0 jour',
            downloading: 'T\u00E9l\u00E9chargement et v\u00E9rification... {{percent}} %',
            downloadingUnknown: 'T\u00E9l\u00E9chargement et v\u00E9rification...',
            ready: "La version {{version}} est t\u00E9l\u00E9charg\u00E9e et sa signature v\u00E9rifi\u00E9e. L'installation enregistre vos derni\u00E8res modifications, remplace l'application et la red\u00E9marre.",
            install: 'Installer et red\u00E9marrer',
            cancel: 'Annuler le t\u00E9l\u00E9chargement',
            cancelled: 'La requ\u00EAte de mise \u00E0 jour a \u00E9t\u00E9 arr\u00EAt\u00E9e.',
            offline:
                'Vous \u00EAtes hors ligne. Connectez-vous \u00E0 Internet pour rechercher des mises \u00E0 jour.',
            installing: 'Enregistrement de vos donn\u00E9es et installation...',
            error: 'La mise \u00E0 jour a \u00E9chou\u00E9 : {{message}}',
            notSaved:
                "Vos derni\u00E8res modifications n'ont pas pu \u00EAtre enregistr\u00E9es, la mise \u00E0 jour n'a donc pas \u00E9t\u00E9 install\u00E9e. R\u00E9essayez.",
            localOnly:
                "Le mode local uniquement est actif : l'application ne contacte donc pas le serveur de mises \u00E0 jour.",
            notification:
                "CannaGuide {{version}} est disponible. Installez-la depuis Param\u00E8tres > \u00C0 propos de l'application.",
        },
        whatsNew: {
            title: 'Nouveautés de la v1.12',
            items: {
                ai: "Clés Gemini: Les nouvelles clés commençant par « AQ. » sont acceptées. Les clés enregistrées ne sont plus supprimées après 90 jours, et une nouvelle clé Gemini ne remplace l'ancienne qu'après un test réussi.",
                watering:
                    "Arrosage: « Arroser Toutes les Plantes » demande confirmation avant d'écrire, depuis la palette de commandes, à la voix et sur le tableau de bord.",
                localAi:
                    "IA locale: Si un modèle sur l'appareil ne peut pas fonctionner, vous obtenez une réponse signalée comme basée sur des règles au lieu d'une erreur.",
                privacy:
                    "Confidentialité: Le diagnostic photo et les images de variétés demandent votre accord avant tout envoi à Google, et le micro n'est plus ouvert pendant que l'application parle.",
                data: "Vos données: La banque de graines affiche la date choisie, les exports PDF avec tableaux fonctionnent de nouveau et l'application de bureau propose une récupération au lieu de démarrer vide quand elle ne peut pas ouvrir vos données.",
            },
        },
        techStack: {
            title: 'Pile technologique',
            geminiLabel: 'IA :',
            gemini: "Fournisseurs cloud facultatifs avec votre propre clé (Google Gemini, OpenAI, xAI, Anthropic) ; parmi eux, seul Gemini assure le diagnostic photo et les images de variétés. Les modèles sur l'appareil et les règles intégrées fonctionnent sans clé.",
            react: 'React 19 + TypeScript (strict), Redux Toolkit, Zustand, RTK Query, 9 themes cannabis.',
            indexedDb: 'Double persistance IndexedDB pour un usage offline-first.',
            webWorkersLabel: 'Web Workers:',
            webWorkers:
                "Les calculs lourds, comme la simulation des plantes, la généalogie, l'inférence d'IA et l'analyse d'images, s'exécutent dans des Web Workers derrière un bus de messages typé.",
        },
        credits: {
            title: 'Remerciements & Liens',
            phosphorLabel: 'Phosphor Icons:',
            phosphor: 'Icones fournies par Phosphor Icons.',
            dataProvidersLabel: 'Fournisseurs de Donnees:',
            strainProviders:
                "Le catalogue inclus est local. L'enrichissement en ligne est desactive dans cette version. Kushy reste un jeu de donnees statique hors ligne.", // machine-translated, review needed
            webLlmOnnxLabel: 'WebLLM / ONNX:',
            corsProxiesLabel: 'Proxies CORS:',
            corsProxies:
                'Cette version ne relaie pas les recherches de varietes via des proxys CORS tiers.',
            transformersJs:
                'NLP et embeddings sur appareil via Transformers.js (Xenova/Hugging Face).',
            webLlm: 'Inference LLM locale via WebLLM (MLC AI).',
            onnx: 'Runtime ML par ONNX Runtime Web.',
            radixUi: 'Primitives UI accessibles par Radix UI.',
            recharts: 'Visualisations de graphiques par Recharts et D3.js.',
            tailwind: 'Style utilitaire par Tailwind CSS.',
            vite: 'Outils de build par Vite et TurboRepo.',
        },
        githubLinkText: 'Voir le projet sur GitHub',
        devJourney: {
            title: 'Parcours de developpement',
            content:
                "CannaGuide grandit pas à pas grâce à un développement assisté par l'IA. Le premier prototype a été créé dans Google AI Studio puis exporté vers GitHub. Le développement s'y poursuit depuis, avec des assistants IA pour le code et le conseil. L'application web est publiée sur GitHub Pages, Vercel et Cloudflare Pages ; les versions de bureau se trouvent dans GitHub Releases.",
        },
        disclaimer: {
            title: 'Avertissement',
            content:
                'Toutes les informations de cette application sont fournies a des fins educatives et de divertissement uniquement. La culture du cannabis est soumise a des reglementations legales strictes. Veuillez vous informer sur les lois de votre region et agissez toujours de maniere responsable et conforme a la loi.',
        },
        readmeContent: {
            header: `
          <h1>CannaGuide 2025 (Francais)</h1>
          <p><strong>Le compagnon de culture de cannabis ultime propulse par l'IA</strong></p>
          <p>CannaGuide 2025 est votre copilote numerique ultime propulse par l'IA pour l'ensemble du cycle de vie de la culture du cannabis. Concu pour les enthousiastes debutants comme pour les cultivateurs experts, cette <strong>Progressive Web App (PWA)</strong> de pointe vous guide de la selection des graines a une recolte parfaitement sechee.</p>
        `,
            philosophyTitle: 'Philosophie du projet',
            philosophyContent: `
            <blockquote><strong>Offline First</strong> : Votre jardin ne s'arrête pas quand internet s'arrête. L'application est <strong>offline-first</strong> : seuls l'IA dans le cloud, la reconnaissance vocale de certains navigateurs et le premier téléchargement des modèles demandent une connexion.</blockquote>
            <blockquote><strong>La performance compte</strong> : L'interface reste fluide. Les calculs lourds, comme la simulation de plusieurs plantes, passent par des <strong>Web Workers</strong>.</blockquote>
            <blockquote><strong>Souveraineté des données</strong> : Vos données sont stockées sur votre appareil ; il n'existe pas de serveur CannaGuide. Vous pouvez <strong>exporter une sauvegarde</strong> et la restaurer.</blockquote>
            <blockquote><strong>L'IA comme copilote</strong> : L'IA est facultative. Utilisez votre propre clé Gemini, OpenAI, xAI ou Anthropic, ou restez avec les modèles sur l'appareil et les règles intégrées.</blockquote>
        `,
            featuresTitle: 'Fonctionnalites principales',
            featuresContent: `
            <h4>1. La salle de culture (<code>Plantes</code>)</h4>
            <ul>
                <li><strong>Simulation</strong>: Croissance simulée autour du <strong>VPD (déficit de pression de vapeur)</strong>.</li>
                <li><strong>Diagnostic photo</strong>: Envoyez une photo pour un diagnostic par IA. Il utilise Google Gemini, ou une analyse plus simple sur l'appareil.</li>
                <li><strong>Journal</strong>: Chaque action dans un journal filtrable par plante.</li>
            </ul>
            <h4>2. L'encyclopédie des variétés (<code>Variétés</code>)</h4>
            <ul>
                <li><strong>Bibliothèque</strong>: Des informations sur <strong>776 variétés de cannabis</strong>.</li>
                <li><strong>Arbre généalogique</strong>: Consultez la lignée d'une variété.</li>
                <li><strong>Laboratoire de croisement</strong>: Croisez les graines récoltées pour créer de nouveaux hybrides.</li>
                <li><strong>Conseils de culture par IA</strong>: Des recommandations pour une variété.</li>
            </ul>
            <h4>3. L'atelier (<code>Équipement</code>)</h4>
            <ul>
                <li><strong>Configurateur</strong>: Une liste de matériel par IA, ou par les règles intégrées hors ligne.</li>
                <li><strong>Calculateurs</strong>: Des outils pour la lumière, la ventilation, les nutriments et plus.</li>
            </ul>
            <h4>4. La bibliothèque (<code>Savoir</code>)</h4>
            <ul>
                <li><strong>Mentor IA</strong>: Posez vos questions de culture ; la réponse peut utiliser les données de votre plante active.</li>
                <li><strong>Bac à sable</strong>: Des scénarios hypothétiques sans risque pour vos plantes.</li>
            </ul>
            <h4>5. L'aide (<code>Aide</code>)</h4>
            <ul>
                <li><strong>Aide</strong>: Manuel, FAQ avec recherche, lexique et guides visuels.</li>
            </ul>
            <h4>6. Le centre de commande (<code>Paramètres</code>)</h4>
            <ul>
                <li><strong>Paramètres</strong>: Thèmes, tailles de police, accessibilité, IA, confidentialité et sauvegardes.</li>
            </ul>
        `,
            techTitle: 'Approfondissement technique',
            techContent: `
            <h4>Technologies principales</h4>
            <ul>
                <li><strong>Frontend</strong>: React 19 avec TypeScript, Tailwind CSS, Vite</li>
                <li><strong>État</strong>: Redux Toolkit avec RTK Query, Zustand</li>
                <li><strong>IA</strong>: Gemini, OpenAI, xAI et Anthropic avec votre propre clé ; WebLLM, Transformers.js et ONNX Runtime Web sur l'appareil ; les règles intégrées en dernier recours</li>
                <li><strong>Concurrence</strong>: Web Workers</li>
                <li><strong>Stockage</strong>: IndexedDB</li>
                <li><strong>Hors ligne et bureau</strong>: Service Worker (PWA), Tauri 2</li>
            </ul>
            <h4>Comment une requête d'IA est acheminée</h4>
            <p>Un service (<code>aiService.ts</code>) choisit la destination : un fournisseur cloud auquel vous avez consenti, un modèle sur l'appareil ou les règles intégrées. En mode local uniquement et dans les modes d'IA locale, aucune requête n'est envoyée à un fournisseur d'IA dans le cloud.</p>
        `,
            devTitle: 'Developpement local (Guide du developpeur)',
            devContent: `
            <h4>Prérequis</h4>
            <ul>
                <li>Node.js 24.15 ou une version 24.x ultérieure</li>
                <li>pnpm dans la version fixée dans <code>package.json</code> (via Corepack)</li>
                <li>Une clé de fournisseur d'IA est facultative</li>
            </ul>
            <h4>Installation et démarrage</h4>
            <ol>
                <li>Clonez le dépôt: <code>git clone https://github.com/qnbs/CannaGuide-2025.git</code></li>
                <li>Installez les dépendances: <code>corepack pnpm install --frozen-lockfile</code></li>
                <li>Lancez le serveur de développement: <code>corepack pnpm --filter @cannaguide/web dev</code></li>
                <li>Pour l'IA dans le cloud, ouvrez Parametres → Configuration IA → Securite IA (Multi-Model BYOK) et enregistrez votre clé.</li>
            </ol>
        `,
            troubleshootingTitle: 'Depannage',
            troubleshootingContent: `
            <ul>
                <li><strong>L'IA ne fonctionne pas</strong> : Ouvrez Parametres → Configuration IA → Securite IA (Multi-Model BYOK), validez votre clé et vérifiez qu'elle est enregistrée sur cet appareil. Le mode local uniquement et les modes d'IA locale désactivent l'IA dans le cloud.</li>
                <li><strong>L'application ne se met pas à jour</strong> : Rechargez et acceptez la proposition de mise à jour. Si l'ancienne version reste, désinscrivez le Service Worker dans les outils de développement. N'effacez <strong>pas</strong> les données du site : cela supprime vos cultures. Exportez d'abord une sauvegarde.</li>
            </ul>
        `,
            aiStudioTitle: 'Parcours de developpement & Open Source',
            aiStudioContent: `
            <p>CannaGuide 2025 a été construit avec l'aide de l'IA ; la page « À propos » le décrit sous « Parcours de developpement ».</p>
            <p>Le projet est open source. Lisez le code, forkez-le ou contribuez sur GitHub.</p>
            <ul>
                <li><a href="https://github.com/qnbs/CannaGuide-2025" target="_blank" rel="noopener noreferrer">Voir le code source sur GitHub</a></li>
                <li><a href="https://deepwiki.com/qnbs/CannaGuide-2025/" target="_blank" rel="noopener noreferrer">Voir la documentation sur DeepWiki</a></li>
            </ul>
        `,
            contributingTitle: 'Contribuer',
            contributingContent: `
            <p>Nous accueillons les contributions de la communaute ! Que vous souhaitiez corriger un bug, ajouter une nouvelle fonctionnalite ou ameliorer les traductions, votre aide est appreciee.</p>
            <ol>
                <li><strong>Signaler des problemes</strong> : Si vous trouvez un bug ou avez une idee, veuillez d'abord ouvrir une issue sur GitHub pour en discuter.</li>
                <li><strong>Apporter des modifications</strong> : Forkez le depot, creez une nouvelle branche, committez vos modifications et creez une nouvelle Pull Request.</li>
            </ol>
        `,
            disclaimerTitle: 'Avertissement',
            disclaimerContent:
                '<p>Toutes les informations de cette application sont fournies a des fins educatives et de divertissement uniquement. La culture du cannabis est soumise a des reglementations legales strictes. Veuillez vous informer sur les lois de votre region et agissez toujours de maniere responsable et conforme a la loi.</p>',
        },
    },
    communityShare: {
        title: 'Partages communautaires de varietes',
        description: 'Partage anonyme via GitHub Gist (alternative legere a IPFS).',
        unavailableDescription: 'Le partage anonyme par Gist est indisponible dans cette version.',
        temporarilyUnavailable:
            "L'export et l'import sont desactives, car ils ne peuvent pas atteindre GitHub depuis cette application. Aucune donnee de variete n'est envoyee.",
        exportButton: 'Exporter les varietes utilisateur vers un Gist anonyme',
        gistPlaceholder: "Collez l'URL ou l'ID du Gist",
        importButton: 'Importer des varietes depuis un Gist',
        exportSuccess: 'Gist anonyme cree.',
        exportError: "L'exportation Gist a echoue.",
        importSuccess_one: '1 variete importee.',
        importSuccess_other: '{{count}} varietes importees.',
        importError: "L'importation Gist a echoue.",
    },
    plugins: {
        title: 'Plugins',
        description:
            'Etendez CannaGuide avec des calendriers nutritifs, des integrations materielles et des profils de culture.',
        installed: 'Plugins installes',
        noPlugins: 'Aucun plugin installe.',
        install: 'Installer un plugin',
        uninstall: 'Desinstaller',
        enable: 'Activer',
        disable: 'Desactiver',
        importJson: 'Importer depuis JSON',
        exportJson: 'Exporter en JSON',
        invalidManifest: 'Manifeste de plugin invalide.',
        installSuccess: 'Plugin "{{name}}" installe avec succes.',
        uninstallSuccess: 'Plugin "{{name}}" desinstalle.',
        maxPluginsReached: 'Nombre maximum de plugins atteint.',
        categories: {
            'nutrient-schedule': 'Calendrier nutritif',
            hardware: 'Integration materielle',
            'grow-profile': 'Profil de culture',
        },
    },
    timeSeries: {
        title: 'Stockage des donnees de capteurs',
        description:
            'Les lectures de capteurs sont automatiquement compactees : les donnees brutes sont conservees pendant 24 heures, les moyennes horaires pendant 7 jours et les moyennes quotidiennes indefiniment.',
        entryCount: '{{count}} entrees de series temporelles stockees',
        compactionRun:
            'Compactage termine : {{hourly}} agregations horaires, {{daily}} quotidiennes.',
        clearDevice: "Effacer les donnees de l'appareil",
        clearConfirm:
            'Cela supprimera definitivement toutes les donnees de capteurs pour cet appareil.',
    },
    predictiveAnalytics: {
        title: 'Analyses predictives',
        description:
            "Predictions propulsees par l'IA basees sur les donnees historiques des capteurs.",
        botrytisRisk: 'Risque de Botrytis',
        environmentAlerts: 'Alertes environnementales',
        yieldImpact: 'Impact sur le rendement',
        noData: "Aucune donnee de capteur disponible pour l'analyse.",
        riskLevels: {
            low: 'Faible',
            moderate: 'Modere',
            high: 'Eleve',
            critical: 'Critique',
        },
    },
    pwa: {
        installBannerTitle: 'Installer CannaGuide',
        installBannerDesc:
            "Ajoutez CannaGuide a votre ecran d'accueil pour un acces hors ligne et une experience native.",
        installNow: 'Installer maintenant',
        later: 'Plus tard',
        dontShowAgain: 'Ne plus afficher',
        offlineNotice: 'Vous etes hors ligne -- certaines fonctionnalites peuvent etre limitees.',
        updateAvailable: 'Une nouvelle version est disponible!',
        updateNow: 'Mettre a jour',
        installed: 'App installee',
        notAvailable: 'Installation non disponible dans ce navigateur',
    },
    grows: {
        title: 'Gestion des cultures',
        subtitle: '{{count}} sur {{max}} cultures',
        createGrow: 'Nouvelle culture',
        editGrow: 'Modifier la culture',
        name: 'Nom',
        namePlaceholder: 'Ex. Interieur Hiver 2025',
        description: 'Description',
        descriptionPlaceholder: 'Notes optionnelles sur cette culture',
        color: 'Couleur',
        activate: 'Activer',
        active: 'Actif',
        archive: 'Archiver',
        delete: 'Supprimer',
        confirmDelete: 'Confirmer la suppression',
        archiveConfirmTitle: 'Archiver la culture',
        archiveConfirmDesc:
            'Voulez-vous vraiment archiver cette culture? Vous pourrez la restaurer plus tard.',
        archived: 'Cultures archivees',
        limitReached: 'Maximum de {{max}} cultures atteint (limite CanG allemande).',
        activeGrow: 'Culture active: {{name}}',
        plantCount_one: '{{count}} plante',
        plantCount_other: '{{count}} plantes',
        statsPlants_one: '{{count}} plante',
        statsPlants_other: '{{count}} plantes',
        statsJournal_one: '{{count}} entree',
        statsJournal_other: '{{count}} entrees',
        statsHealth: 'Sante: {{value}}%',
        statsAge: 'Plus ancienne: {{days}}j',
    },
    zipBackup: {
        title: 'Sauvegarde ZIP',
        description: 'Exportez et restaurez vos donnees de culture completes, photos incluses.',
        exportZip: 'Exporter sauvegarde ZIP',
        exportZipDesc: 'Exporter toutes les donnees y compris les photos en archive ZIP.',
        importZip: 'Importer sauvegarde ZIP',
        importZipDesc: 'Restaurer les donnees depuis une archive ZIP precedemment exportee.',
        exporting: "Creation de l'archive ZIP...",
        importing: 'Restauration depuis ZIP...',
        exportSuccess: 'Sauvegarde ZIP exportee avec succes.',
        importSuccess: "Sauvegarde ZIP importee avec succes. L'app va se recharger.",
        importPartialSuccess_one:
            "Sauvegarde restauree ; {{count}} image n'a pas pu etre restauree. L'application va se recharger.",
        importPartialSuccess_other:
            "Sauvegarde restauree ; {{count}} images n'ont pas pu etre restaurees. L'application va se recharger.",
        importError: "Impossible d'importer la sauvegarde ZIP. Le fichier est peut-etre corrompu.",
        importTooLarge:
            "Cette sauvegarde est plus volumineuse que ce que CannaGuide peut restaurer en toute securite, rien n'a donc ete importe ; vos donnees sont inchangees. Utilisez une sauvegarde exportee par CannaGuide.",
        exportError: 'Impossible de creer la sauvegarde ZIP.',
        exportImagesError:
            "Vos photos n'ont pas pu etre lues, aucune sauvegarde ZIP n'a donc ete creee ; vos donnees sont inchangees. Fermez les autres onglets CannaGuide ou redemarrez l'application, puis reessayez.",
        exportArchivedJournalError:
            "Vos entrees de journal archivees n'ont pas pu etre lues, aucune sauvegarde ZIP n'a donc ete creee ; vos donnees sont inchangees. Fermez les autres onglets CannaGuide ou redemarrez l'application, puis reessayez.",
        includePhotos: 'Inclure les photos',
        photoCount_one: '{{count}} photo',
        photoCount_other: '{{count}} photos',
    },
    csvExport: {
        title: 'Export CSV',
        description:
            'Exportez les donnees de plantes et taches en fichiers CSV pour analyse tableur.',
        exportPlants: 'Exporter Plantes (CSV)',
        exportTasks: 'Exporter Taches (CSV)',
        exportCsv: 'Exporter CSV',
        exportMetrics: 'Exporter les metriques des plantes (CSV)',
        exportJournal: 'Exporter les entrees du journal (CSV)',
        exportNutrients: 'Exporter les lectures nutritives (CSV)',
        exportSuccess: 'CSV exporte avec succes.',
        exportError: "Echec de l'export CSV.",
        noData: "Aucune donnee disponible pour l'export.",
    },
    iot: {
        title: 'Materiel & Capteurs IoT',
        description:
            'Connectez des capteurs ESP32 ou autres compatibles MQTT via WebSocket pour enregistrer automatiquement les donnees environnementales.',
        enableLabel: 'Activer les capteurs IoT',
        enableDesc:
            "Lorsqu'active, l'app s'abonne aux topics MQTT pour les donnees de capteurs en direct.",
        statusLabel: 'Etat de Connexion',
        statusDisconnected: 'Deconnecte',
        statusConnecting: 'Connexion en cours...',
        statusConnected: 'Connecte',
        statusError: 'Erreur',
        brokerUrl: 'URL du Broker MQTT',
        brokerUrlHint: 'URL WebSocket (ws:// ou wss://) de votre broker MQTT',
        username: "Nom d'utilisateur (optionnel)",
        password: 'Mot de passe (optionnel)',
        topicPrefix: 'Prefixe de Topic',
        topicPrefixHint: "L'app s'abonne a {prefix}/+/temperature, {prefix}/+/humidity, etc.",
        testing: 'Test en cours...',
        testConnection: 'Tester la Connexion',
        testOk: 'Le broker répond et accepte le sujet des capteurs.',
        testFailed: 'Le test a échoué : {{reason}}',
        testNoAnswer: 'Le broker n’a pas répondu en 10 secondes.',
        testLoginRefused: 'Le broker a refusé le nom d’utilisateur ou le mot de passe.',
        testRefused: 'Le broker a refusé la connexion (code {{code}}).',
        testTopicRefused: 'Le broker a accepté la connexion, mais a refusé le sujet des capteurs.',
        telemetryTitle: 'Telemetrie MQTT',
        messages: 'Messages',
        validRate: 'Taux Valide',
        latencyMs: 'Latence (ms)',
        errors: 'Erreurs',
    },
    workerTelemetry: {
        title: 'Telemetrie des Workers',
        sabActive: 'Mode SAB : Actif',
        sabFallback: 'Fallback : Transferable',
        poolStatus: 'Etat du Pool',
        noPool: 'Pool de workers non initialise',
        active: 'Actifs',
        idle: 'Inactifs',
        spawned: 'Crees',
        terminated: 'Termines',
        maxPool: 'Taille max. du pool',
        perWorker: 'Metriques par Worker',
        noWorkers: 'Aucun worker actif',
        workerName: 'Worker',
        dispatches: 'Envois',
        errors: 'Erreurs',
        avgLatency: 'Latence moyenne',
        preemptions: 'Preemptions',
        concurrency: 'Concurrence',
        lastUpdated: 'Derniere mise a jour',
        sabLiveData: 'Donnees SAB en direct',
        sabVpdStatus: 'Statut VPD',
        sabVpdValue: 'Valeur VPD',
        sabNoData: "Aucune donnee SAB disponible (necessite l'isolation cross-origin)",
        sabBufferUtil: 'Utilisation du tampon',
    },
}
