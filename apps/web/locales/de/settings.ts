export const settingsView = {
    title: 'Einstellungen',
    searchPlaceholder: 'Einstellungen durchsuchen...',
    saveSuccess: 'Einstellungen gespeichert!',
    categories: {
        general: 'Allgemein & UI',
        strains: 'Sorten-Ansicht',
        plants: 'Pflanzen & Simulation',
        notifications: 'Benachrichtigungen',
        defaults: 'Standardwerte',
        data: 'Datenverwaltung',
        about: 'Über die App',
        tts: 'Sprache & Stimme',
        privacy: 'Privatsphäre & Sicherheit',
        accessibility: 'Barrierefreiheit',
        lookAndFeel: 'Erscheinungsbild',
        interactivity: 'Interaktivität',
        ai: 'KI-Konfiguration',
        iot: 'Hardware & IoT',
        grows: 'Grow-Verwaltung',
        workerTelemetry: 'Worker-Telemetrie',
    },
    security: {
        title: 'KI-Sicherheit (Multi-Model BYOK)',
        warning:
            'Dein API-Key wird nur auf diesem Gerät in IndexedDB gespeichert. Teile den Key niemals und entferne ihn auf gemeinsam genutzten Geräten.',
        geminiFreeNote:
            'Tipp: Der Gemini API-Key von Google AI Studio ist kostenlos mit einem Google-Konto erh\u00e4ltlich unter aistudio.google.com.',
        provider: 'KI-Anbieter',
        providerDesc: 'Wähle den KI-Modellanbieter. Jeder Anbieter benötigt einen eigenen API-Key.',
        apiKey: 'API-Key',
        apiKeyDesc: 'Für alle KI-Funktionen in dieser statisch gehosteten App erforderlich.',
        save: 'Key speichern',
        test: 'Key prüfen',
        clear: 'Key entfernen',
        openAiStudio: 'API-Key holen',
        stored: 'Ein API-Key ist aktuell auf diesem Gerät gespeichert.',
        notStored: 'Noch kein API-Key gespeichert.',
        maskedPrefix: 'Gespeicherter Key:',
        invalid: 'Bitte gib einen gültigen API-Key ein.',
        wrongProviderKey:
            'Dieser Schlüssel gehört zu {{provider}}. Wähle oben {{provider}} aus und füge ihn dort ein.',
        openRouterNote:
            'OpenRouter ist freiwillig: Kostenlose Modelle sind verfügbar, Anfragen verweigern standardmäßig die Datensammlung, und der Nur-Lokal-Modus sperrt jeden Netzwerkzugriff.',
        openRouterKeySummaryFree: 'OpenRouter-Konto: kostenloser Tarif.',
        openRouterKeySummaryPaid: 'OpenRouter-Konto: Bezahl-Tarif.',
        openRouterKeyFreeRequests: 'Kostenlose Anfragen heute: {{remaining}} von {{limit}} übrig.',
        openRouterKeyCreditLimit: 'Verbleibendes Schlüssel-Limit: ${{remaining}} von ${{limit}}.',
        saved: 'API-Key erfolgreich gespeichert.',
        testSuccessStored:
            'Gespeicherter API-Key ist gültig und für alle KI-Funktionen einsatzbereit.',
        testSuccessUnsaved:
            'Eingegebener API-Key ist gültig. Speichere ihn, um alle KI-Funktionen zu nutzen.',
        cleared: 'API-Key entfernt.',
        loadError: 'API-Key-Status konnte nicht geladen werden.',
        saveError: 'API-Key konnte nicht gespeichert werden.',
        testError:
            'API-Key-Prüfung fehlgeschlagen. Bitte prüfe Gültigkeit und Berechtigungen des Keys.',
        testBlockedLocalOnly:
            'Der Nur-Lokal-Modus ist aktiv, deshalb wird der Schlüsseltest nicht gesendet. Deaktiviere den Nur-Lokal-Modus, um den Schlüssel zu testen.',
        clearError: 'API-Key konnte nicht entfernt werden.',
        usageToday:
            'Heute: {{requests}} Anfragen, ~{{tokens}} Token geschätzt, {{remaining}} Anfragen verbleibend (pro Minute).',
        rotationLabel: 'Key-Rotation',
        rotationToday: 'heute aktualisiert',
        rotationAge: 'vor {{days}} Tagen aktualisiert',
        rotationUnknown: 'Rotationsdatum unbekannt',
        rotationAdvice:
            'Wechsle gespeicherte Keys regelmäßig und entferne sie auf gemeinsam genutzten Geräten sofort nach Gebrauch.',
        rotationDue:
            'Dieser Schlüssel ist älter als 90 Tage. Er funktioniert weiter; speichere bei Gelegenheit einen neuen.',
        rotationBadge: 'Bald ersetzen',
        oldKeyKept: 'Dein gespeicherter Schlüssel wurde nicht geändert.',
        auditLog: 'Lokales KI-Auditprotokoll',
        auditLogEmpty: 'Bisher wurden keine KI-Anfragen protokolliert.',
        clearAuditLog: 'Auditprotokoll löschen',
        panicButton: 'Notfall-Key-Löschung',
        panicButtonDesc:
            'Sofortiges Löschen ALLER gespeicherten API-Keys und des Verschlüsselungs-Keys von diesem Gerät. Dies kann nicht rückgängig gemacht werden.',
        panicButtonConfirm: 'Alle Keys löschen',
        panicButtonSuccess: 'Alle API-Keys und der Verschlüsselungs-Key wurden gelöscht.',
        encryptionNotice: 'Verschlüsselungs-Transparenz',
        encryptionNoticeDesc:
            'API-Keys werden mit AES-256-GCM unter Verwendung eines nicht-exportierbaren Schlüssels in IndexedDB verschlüsselt. Dies schützt vor Gelegenheits-Browsing und einfachen XSS-Angriffen, kann aber nicht vor einem entschlossenen Angreifer mit vollem Browser-Zugriff schützen. Entferne Keys nach jeder Sitzung auf geteilten Geräten.',
        providerConsent: 'Datenübermittlungs-Einwilligung',
        providerConsentPrompt:
            'Du bist dabei, Pflanzendaten (einschließlich Fotos) an {{provider}} zu senden. Stimmst du zu?',
        providerConsentDeny: 'Stattdessen lokale KI verwenden',
        providerDpaLink: 'Auftragsverarbeitungsvertrag anzeigen',
    },
    openRouter: {
        catalogTitle: 'OpenRouter-Modelle',
        refreshCatalog: 'Modelle aktualisieren',
        loadingCatalog: 'Modelle werden geladen...',
        catalogError: 'Die OpenRouter-Modellliste konnte nicht geladen werden.',
        saveSelectionError:
            'Deine Modellauswahl konnte nicht gespeichert werden. Prüfe die Browser-Speichereinstellungen.',
        catalogBlockedLocalOnly:
            'Der Nur-Lokal-Modus ist aktiv: Die OpenRouter-Modellliste wird vor jedem Netzwerkzugriff gesperrt.',
        activeModelLabel: 'Aktives Modell:',
        activeModelMeta: 'Preis: {{price}} | Bild-Fähigkeit: {{vision}}',
        autoFreeNotice:
            'Du hast openrouter/free (automatischer kostenloser Router von OpenRouter) gewählt. Das konkrete Modell kann pro Anfrage wechseln.',
        jsonUnsupportedNotice:
            '{{model}} meldet keinen JSON-Modus. Strukturierte Aufgaben (Mentor, Sorten-Tipps, Equipment, Deep Dive) können fehlschlagen, wenn du kein JSON-fähiges Modell wählst.',
        searchLabel: 'OpenRouter-Modelle durchsuchen',
        searchPlaceholder: 'Nach Modellname oder ID suchen...',
        minContextLabel: 'Minimale Kontextgröße',
        contextAny: 'Beliebiger Kontext',
        context32k: 'Ab 32k Token',
        context128k: 'Ab 128k Token',
        context256k: 'Ab 256k Token',
        filterFree: 'Kostenlos',
        filterVision: 'Fotos / Bild-Fähigkeit',
        filterJson: 'JSON',
        filterFavorites: 'Favoriten',
        priceFree: 'Kostenlos',
        priceUnknown: 'Preis unbekannt',
        pricePerMillion: '{{input}} Ein / {{output}} Aus pro 1M',
        pricePerRequest: '{{fee}} pro Anfrage',
        pricePerImage: '{{fee}} pro Bild',
        badgeVision: 'Bildfähig',
        badgeTextOnly: 'Nur Text',
        badgeJson: 'JSON',
        badgeNoJson: 'Kein JSON',
        badgeJsonUnknown: 'JSON unbekannt',
        contextBadge: 'Kontext: {{context}}',
        unknown: 'Unbekannt',
        select: 'Wählen',
        selected: 'Aktiv',
        toggleFavoriteAria: 'Favorit umschalten für {{model}}',
        matchCount: '{{shown}} von {{total}} Modellen angezeigt',
        emptyCatalog: 'Kein Modell passt zu deinem aktuellen Filter.',
        showMore: 'Mehr anzeigen (noch {{remaining}})',
        perTaskTitle: 'Eigenes Modell pro KI-Aufgabe (optional)',
        perTaskDesc:
            'Standardmäßig nutzen alle Text-Aufgaben dein aktives OpenRouter-Modell. Hier kannst du einzelne Text- und JSON-Aufgaben anpassen.',
        useDefaultModel: 'Standard verwenden ({{model}})',
        tasks: {
            mentor: 'KI-Mentor',
            advice: 'Pflanzenrat & Garten-Überblick',
            strainTips: 'Sorten-Tipps',
            equipment: 'Equipment-Planer',
            nutrients: 'Nährstoff-Planer',
            journal: 'Grow-Tagebuch-Fragen',
            deepDive: 'Deep-Dive-Guides',
        },
    },
    costTracking: {
        title: 'KI-Kostentracking',
        disclaimer:
            'Kostenschätzungen basieren auf veröffentlichten API-Preisen und sind ungefähr. Tatsächliche Kosten können abweichen.',
        tokensToday: 'Tokens heute',
        costToday: 'Gesch. Kosten heute',
        last7Days: 'Letzte 7 Tage',
        monthlyBudget: 'Monatsbudget',
        unlimited: 'Unbegrenzt',
        budgetPlaceholder: 'Token-Limit (0 = aus)',
        setBudget: 'Setzen',
        resetHistory: 'Kostenhistorie zurücksetzen',
        budgetWarning: 'Du hast dein monatliches Token-Budget erreicht.',
    },
    aiMode: {
        title: 'KI-Ausführungsmodus',
        description:
            'Wähle, wie die App KI-Anfragen verarbeitet. Cloud-Modus nutzt deinen API-Key für beste Qualität, Lokal-Modus führt alles auf deinem Gerät aus für maximalen Datenschutz, und Hybrid-Modus wählt automatisch die beste Option.',
        label: 'KI-Modus',
        cloud: 'Cloud',
        cloudDesc:
            'Alle KI-Anfragen werden an den Cloud-Anbieter gesendet (Gemini, OpenAI usw.). Beste Qualität, erfordert einen API-Key und Internetverbindung.',
        local: 'Lokal',
        localDesc:
            'Alle KI-Berechnungen laufen auf deinem Gerät mit lokalen Modellen. Keine Daten verlassen das Gerät. Funktioniert komplett offline, sobald Modelle vorgeladen sind.',
        hybrid: 'Hybrid (Smart)',
        hybridDesc:
            'Nutzt automatisch lokale Modelle, wenn sie vorgeladen sind, ansonsten wird die Cloud verwendet. Das Beste aus beiden Welten.',
        eco: 'Eco',
        ecoDesc:
            'Batterieschonender Modus für schwache oder mobile Geräte. Nutzt nur das kleine 0,5B-Textmodell und regelbasierte Heuristiken. Kein Cloud, keine schweren Modelle.',
        ecoAutoDetected:
            'Eco-Modus wurde automatisch aktiviert, weil dein Gerät wenig Speicher oder Akku hat.',
        activeIndicator: 'Aktiver Modus: {{mode}}',
        localNotReady:
            'Lokale KI-Modelle sind noch nicht vorgeladen. Lade sie unten vor für das beste lokale Erlebnis.',
        localReady: 'Lokale KI-Modelle sind geladen und bereit für Inferenz.',
        switchingToLocal: 'Wechsel zum Lokal-Modus — Modelle werden automatisch vorgeladen.',
        imageGenCloudOnly:
            'Hinweis: Bildgenerierung ist nur im Cloud- oder Hybrid-Modus verfügbar.',
    },
    offlineAi: {
        title: 'Lokaler KI-Offline-Cache',
        description:
            'Lade die lokalen Text- und Bildmodelle vor, solange du online bist, damit Diagnosen auch ohne Netzwerk funktionieren.',
        preload: 'Offline-Modelle vorladen',
        preloading: 'Wird vorgeladen...',
        ready: 'Die Offline-Modelle sind bereit.',
        partial:
            'Einige Modellbestandteile sind bereit, der Cache-Warm-up ist aber noch nicht komplett.',
        error: 'Das Vorladen der Modelle ist fehlgeschlagen. Bitte erneut mit stabiler Verbindung versuchen.',
        idle: 'Es wurde noch kein Offline-Preload ausgeführt.',
        cacheState: 'Cache-Details: {{value}}',
        persistentStorage: 'Persistenter Speicher: {{value}}',
        webGpuSupported: 'WebGPU ist auf diesem Gerät verfügbar.',
        webGpuUnavailable:
            'WebGPU ist nicht verfügbar, daher wird der Transformer.js-Fallback verwendet.',
        onnxBackend: 'ONNX-Backend: {{value}}',
        webLlmReady: 'WebLLM ist als performante lokale Laufzeit bereit.',
        webLlmFallback: 'WebLLM ist nicht aktiv; lokale KI fällt auf Transformer.js zurück.',
        readyAt: 'Letzter erfolgreicher Preload: {{value}}',
        yes: 'erteilt',
        no: 'nicht erteilt',
        unknown: 'unbekannt',
        offlineHint: 'Bringe die App online, damit der Modell-Cache vorab gefüllt werden kann.',
        forceWasm: 'WASM-Backend erzwingen',
        autoPreload: 'Modelle beim Start herunterladen',
        preloadBlockedLocalOnly:
            'Der Local-Only-Modus ist aktiv, deshalb sind Modell-Downloads blockiert. Zum Herunterladen in den Datenschutz-Einstellungen deaktivieren.',
        preloadFailed:
            'Der Modell-Download wurde nicht abgeschlossen. Prüfe die Verbindung und versuche es erneut.',
        autoPreloadHint:
            'Lädt die Offline-KI-Modelle im Hintergrund beim App-Start. Standardmäßig aus -- es sind mehrere hundert Megabyte vom HuggingFace-CDN. Wird bei getakteten oder langsamen Verbindungen automatisch übersprungen, sofern der Browser Verbindungsinformationen bereitstellt.',
        forceWasmHint:
            'WebGPU-Erkennung übersteuern und immer das WASM-Backend verwenden. Nützlich zur Fehlersuche.',
        enableWebGpu: 'WebGPU-Beschleunigung aktivieren',
        enableWebGpuHint:
            'GPU für lokale KI-Inferenz nutzen, wenn verfügbar. Liefert 3-8x schnellere Inferenz auf unterstützten Geräten. Deaktivieren für reinen CPU-Modus.',
        webGpuTier: 'GPU-Stufe: {{value}}',
        webGpuVram: 'GPU-VRAM: {{value}} MB',
        webGpuVendor: 'GPU: {{value}}',
        webGpuBatteryGated:
            'WebGPU pausiert -- Akku unter 15%. Ladegerät anschließen, um GPU-Beschleunigung zu reaktivieren.',
        webGpuFeatureF16: 'shader-f16: {{value}}',
        webGpuDeviceCleanup:
            'GPU-Speicher wird automatisch freigegeben, wenn der Tab 30 Sekunden verborgen ist.',
        preferredModel: 'Bevorzugtes Textmodell',
        modelAuto: 'Automatisch (Qwen2.5-1.5B)',
        modelQwen25: 'Qwen2.5-1.5B (Ausgewogen)',
        modelQwen3: 'Qwen2.5-0.5B (Leichtgewicht)',
        benchPreloadTime: 'Letzter Preload: {{value}} s',
        benchInferenceSpeed: 'Inferenzgeschwindigkeit: {{value}} tok/s',
        benchNotAvailable: 'Starte einen Preload, um Leistungsdaten zu sehen.',
        // LLM-Modellauswahl
        modelSelector: {
            title: 'LLM-Modellauswahl',
            subtitle: 'Wähle welches lokale KI-Modell für Textgenerierung verwendet wird.',
            autoLabel: 'Auto (Empfohlen)',
            autoDesc: 'Wählt automatisch das beste Modell für dein Gerät.',
            currentAuto: 'Dein Gerät: {{model}}',
            recommended: 'Empfohlen',
            downloadSize: '{{size}} MB Download',
            largeDownload: 'Grosser Download',
            loading: 'Modell wird geladen...',
            model_05B_desc:
                'Ultraleichtes Modell für jedes Gerät. Schnell, aber begrenzte Qualität.',
            model_15B_desc:
                'Ausgewogenes Modell für mittlere GPUs. Gute mehrsprachige Unterstützung.',
            model_3B_desc: 'Hohe Qualität beim Reasoning. Beste Wahl für leistungsfähige GPUs.',
            model_4B_desc: 'Starkes Reasoning und Instruktionsbefolgung. Größte Option.',
            webGpu: 'WebGPU',
        },
        // Embedding & Semantic RAG
        embeddingModelReady: 'Embedding-Modell (MiniLM) ist bereit für semantische Suche.',
        embeddingModelMissing:
            'Embedding-Modell nicht geladen. Semantisches RAG nutzt Keyword-Fallback.',
        enableSemanticRag: 'Semantische RAG-Suche',
        enableSemanticRagHint:
            'Verwende Vektor-Embeddings für genauere Grow-Log-Kontextabfrage statt Schlüsselwortsuche.',
        // NLP Models
        sentimentModelReady: 'Stimmungsanalyse-Modell ist bereit.',
        sentimentModelMissing: 'Stimmungsanalyse-Modell nicht geladen.',
        summarizationModelReady: 'Zusammenfassungs-Modell ist bereit.',
        summarizationModelMissing: 'Zusammenfassungs-Modell nicht geladen.',
        zeroShotTextModelReady: 'Frageklassifikations-Modell ist bereit.',
        zeroShotTextModelMissing: 'Frageklassifikations-Modell nicht geladen.',
        enableSentiment: 'Journal-Stimmungsanalyse',
        enableSentimentHint:
            'Analysiere den emotionalen Ton der Tagebucheinträge, um Stimmung und Muster zu erkennen.',
        enableSummarization: 'Text-Zusammenfassung',
        enableSummarizationHint:
            'Lange Grow-Logs und Mentor-Chatverläufe in prägnante Zusammenfassungen verdichten.',
        enableQueryClassification: 'Intelligentes Frage-Routing',
        enableQueryClassificationHint:
            'Fragen automatisch kategorisieren, um die KI-Antwortrelevanz zu verbessern.',
        // Eco Mode
        ecoMode: 'Eco-Modus',
        ecoModeHint:
            'WASM-Backend und kleinste Modelle erzwingen, um CPU-/GPU-Auslastung um bis zu 70% zu reduzieren. Ideal für schwache Geräte oder Akkusparen.',
        ecoModeForced: 'Eco-Modus erzwingen',
        ecoModeForcedHint:
            'Immer im Eco-Modus laufen, unabhängig von Akku- oder Speicherzustand. Überschreibt automatische Erkennung.',
        batteryGatingToast:
            'Akku bei {{level}}% -- lokale KI pausiert, Weiterleitung an Cloud/Heuristiken.',
        ecoAutoActivatedToast: 'Eco-Modus automatisch aktiviert wegen niedrigem Akku (<25%).',
        ecoAutoDeactivatedToast: 'Akku erholt -- Eco-Modus deaktiviert, zurück zu Hybrid-Modus.',
        oomPressureToast:
            'Speicherdruck ({{percent}}% Heap) -- {{level}}: Worker beendet um Absturz zu verhindern.',
        batteryStatusLabel: 'Akku',
        gpuStatusAvailable: 'GPU: Verfügbar',
        gpuStatusGated: 'GPU: Pausiert (Akku)',
        ecoStatusActive: 'Eco: Aktiv',
        ecoStatusInactive: 'Eco: Inaktiv',
        // OPFS Model Cache
        opfsCacheTitle: 'ML-Modell-Cache (OPFS)',
        opfsAvailable: 'OPFS verfügbar',
        opfsUnavailable: 'OPFS nicht verfügbar -- Modelle werden bei Kaltstart neu geladen',
        opfsCachedModels: 'Zwischengespeicherte Modelle: {{count}}',
        opfsCacheSize: 'Cache-Größe: {{size}}',
        opfsClearCache: 'Modell-Cache leeren',
        opfsClearCacheConfirm: 'Modelle werden bei nächster Verwendung neu heruntergeladen.',
        persistentStorageGranted: 'Persistenter Speicher: Gewährt',
        persistentStorageDenied: 'Persistenter Speicher: Nicht gewährt (Browser kann Daten räumen)',
        // Persistent Cache
        enablePersistentCache: 'Persistenter Inferenz-Cache',
        enablePersistentCacheHint:
            'KI-Antworten in IndexedDB speichern, damit wiederholte Abfragen sofort beantwortet werden – auch nach Neuladen der App.',
        persistentCacheSize: 'Gespeicherte Antworten: {{value}}',
        clearPersistentCache: 'Inferenz-Cache leeren',
        // Telemetry
        enableTelemetry: 'Lokale KI-Telemetrie',
        enableTelemetryHint:
            'Inferenzgeschwindigkeit, Token-Durchsatz und Modellnutzung lokal verfolgen. Keine Daten verlassen das Gerät.',
        telemetryInferences: 'Gesamte Inferenzen: {{value}}',
        telemetryAvgLatency: 'Durchschn. Latenz: {{value}} ms',
        telemetryAvgSpeed: 'Durchschn. Geschwindigkeit: {{value}} tok/s',
        telemetryCacheHitRate: 'Cache-Trefferquote: {{value}}%',
        telemetrySuccessRate: 'Erfolgsrate: {{value}}%',
        telemetryPeakSpeed: 'Spitzengeschwindigkeit: {{value}} tok/s',
        // Advanced
        inferenceTimeout: 'Inferenz-Timeout',
        inferenceTimeoutHint: 'Maximale Wartezeit in Sekunden für eine einzelne lokale KI-Antwort.',
        maxCacheSize: 'Max. Cache-Einträge',
        maxCacheSizeHint: 'Maximale Anzahl gespeicherter Inferenzergebnisse in IndexedDB.',
        // Progressive Quantisierung
        quantizationLevel: 'Modell-Quantisierung',
        quantizationLevelHint:
            'Steuert Modellpräzision und -größe. Auto wählt die beste Option anhand von GPU und Arbeitsspeicher. q4f16 nutzt 4-Bit Float16 für High-End-GPUs, q4 nutzt das leichte 0,5B-Modell für breite Kompatibilität.',
        quantAuto: 'Automatisch (VRAM-basiert)',
        quantQ4f16: 'q4f16 (Premium, 1.5B)',
        quantQ4: 'q4 (Standard, 0.5B)',
        quantNone: 'Keine (Volle Präzision)',
        quantActiveProfile:
            'Aktives Profil: {{sizeTier}} {{quantLevel}} — ~{{savings}}% Einsparung',
        // Model Status Section
        modelStatusTitle: 'Modellstatus-Übersicht',
        modelsLoaded: '{{loaded}} von {{total}} Modellen bereit',
        // Health & Device
        healthStatus: 'KI-Gesundheit: {{value}}',
        deviceClass: 'Geräteklasse: {{value}}',
        // Language Detection
        langDetectionReady: 'Spracherkennungs-Modell ist bereit.',
        langDetectionMissing: 'Spracherkennungs-Modell nicht geladen.',
        // Image Similarity
        imgSimilarityReady: 'Bildähnlichkeit (CLIP-Features) ist bereit.',
        imgSimilarityMissing: 'Bildähnlichkeits-Modell nicht geladen.',
        // Performance Alerts
        perfDegradedWarning:
            'Lokale KI läuft langsam ({{tokPerSec}} tok/s). Schließe andere Tabs oder wechsle zu einem leichteren Modell.',
        perfDegradedDowngrade:
            'Die Inferenzgeschwindigkeit ist gesunken. Ein Wechsel zu einem leichteren Modell wird empfohlen.',
        perfDegradedCloseTabs:
            'Die Inferenzgeschwindigkeit ist gesunken. Das Schließen ungenutzter Tabs kann GPU-Speicher freigeben.',
        // Error Messages (detailed, stage-specific)
        errorModelDownload:
            'Modell-Download fehlgeschlagen. Verbindung und freien Speicher prüfen.',
        errorQuotaExceeded:
            'Nicht genügend Speicherplatz ({{available}} MB frei, ca. {{required}} MB benötigt). Speicher freigeben und erneut versuchen.',
        errorDeviceLost: 'GPU-Verbindung verloren. Das Modell wird automatisch neu geladen.',
        errorInferenceTimeout: 'KI-Inferenz abgelaufen. Wechsel zur Schnellanalyse.',
        errorNetworkRequired: 'Erstmaliger Modell-Download benötigt eine Internetverbindung.',
        errorMemoryPressure:
            'Gerätespeicher ist knapp. Leichtgewichtiger Analysemodus wird verwendet.',
        errorBatteryLow: 'Akku unter 15%. GPU-Beschleunigung pausiert um Strom zu sparen.',
        errorModelCorrupted: 'Gecachte Modelldaten scheinen beschädigt. Erneuter Download...',
        // Warnings & Info
        warningFallbackActive: 'Schnellanalyse aktiv (Offline-Modus)',
        warningMobileData: 'Dies wird ca. {{size}} MB herunterladen. Auf mobilen Daten fortfahren?',
        warningMobileDataTitle: 'Großer Download',
        warningMobileDataConfirm: 'Herunterladen',
        warningMobileDataCancel: 'Abbrechen',
        infoUsingLocal: 'Wird lokal auf deinem Gerät ausgeführt',
        infoUsingCloud: 'Cloud-KI wird verwendet',
        infoUsingHeuristic: 'Schnellanalyse wird verwendet',
        // Download Progress Stages
        downloadStageDownloading: 'Modell wird heruntergeladen...',
        downloadStageInitializing: 'Modell wird initialisiert...',
        downloadStageReady: 'Modell bereit',
        downloadStageFailed: 'Download fehlgeschlagen',
        downloadCancelButton: 'Download abbrechen',
        downloadRetryButton: 'Erneut versuchen',
        // Storage Info
        storageAvailable: 'Verfügbarer Speicher: {{value}} MB',
        storageInsufficient: 'Nicht genügend Speicher für Modell-Download',
    },
    localAiDiag: {
        reasons: {
            active: 'WebLLM ist aktiv und läuft auf der GPU.',
            'insecure-context': 'WebGPU benötigt einen sicheren Kontext (HTTPS oder localhost).',
            'no-webgpu-api': 'Dieser Browser unterstützt kein WebGPU.',
            'no-gpu-adapter': 'Kein kompatibler GPU-Adapter gefunden.',
            'vram-insufficient': 'Nicht genügend GPU-Speicher (VRAM) für das gewählte Modell.',
            'no-model-profile': 'Kein Modellprofil passt zu den aktuellen Geräteeigenschaften.',
            'force-wasm-override':
                'WebGPU deaktiviert — WASM-Erzwingung ist in den Einstellungen aktiviert.',
            'browser-unsupported':
                'Dein Browser unterstützt die erforderlichen WebGPU-Funktionen nicht.',
            'adapter-request-timeout': 'GPU-Adapter-Anfrage nach 5 Sekunden abgelaufen.',
            'unknown-error':
                'Ein unerwarteter Fehler bei der WebGPU-Initialisierung ist aufgetreten.',
        },
    },
    general: {
        title: 'Allgemeine Einstellungen',
        language: 'Sprache',
        theme: 'Thema',
        themes: {
            midnight: 'Mitternacht',
            forest: 'Wald',
            purpleHaze: 'Purpurnebel',
            desertSky: 'Wüstenhimmel',
            roseQuartz: 'Rosenquarz',
            rainbowKush: 'Regenbogen Kush',
            ogKushGreen: 'OG Kush Grün',
            runtzRainbow: 'Runtz Regenbogen',
            lemonSkunk: 'Lemon Skunk',
        },
        fontSize: 'Schriftgröße',
        fontSizes: {
            sm: 'Klein',
            base: 'Standard',
            lg: 'Groß',
        },
        defaultView: 'Standard-Startansicht',
        installApp: 'App installieren',
        installAppDesc:
            'Installiere den CannaGuide 2025 auf deinem Gerät für ein natives App-Erlebnis, inklusive Offline-Zugriff.',
        uiDensity: 'UI-Dichte',
        uiDensities: {
            comfortable: 'Komfortabel',
            compact: 'Kompakt',
        },
        dyslexiaFont: 'Legastheniker-freundliche Schrift',
        dyslexiaFontDesc:
            'Verwendet die Schriftart Atkinson Hyperlegible für verbesserte Lesbarkeit.',
        reducedMotion: 'Bewegung reduzieren',
        reducedMotionDesc: 'Deaktiviert oder reduziert Animationen und bewegungsbasierte Effekte.',
        highContrastMode: 'Hoher Kontrast',
        highContrastModeDesc:
            'Erhöht Kontrast und Kantenschärfe für besonders wichtige Oberflächenelemente.',
        colorblindMode: 'Farbfehlsichtigkeits-Modus',
        colorblindModeDesc: 'Passt die App-Farben für verschiedene Arten von Farbsehschwächen an.',
        colorblindModes: {
            none: 'Kein',
            protanopia: 'Protanopie (Rotblindheit)',
            deuteranopia: 'Deuteranopie (Grünblindheit)',
            tritanopia: 'Tritanopie (Blaulinlindheit)',
        },
    },
    languages: {
        en: 'Englisch',
        de: 'Deutsch',
        es: 'Spanisch',
        fr: 'Französisch',
        nl: 'Niederländisch',
    },
    tts: {
        title: 'Sprache & Stimme',
        ttsOutput: 'Sprachausgabe (Text-zu-Sprache)',
        voiceControlInput: 'Spracheingabe (Sprachsteuerung)',
        ttsEnabled: 'Sprachausgabe aktivieren',
        ttsEnabledDesc: 'Fügt Schaltflächen hinzu, um sich App-Inhalte vorlesen zu lassen.',
        voice: 'Stimme',
        noVoices: 'Keine Stimmen für die aktuelle Sprache verfügbar.',
        rate: 'Sprechgeschwindigkeit',
        pitch: 'Tonhöhe',
        volume: 'Lautstärke',
        highlightSpeakingText: 'Gesprochenen Text hervorheben',
        highlightSpeakingTextDesc: 'Hebt den Textblock visuell hervor, der gerade vorgelesen wird.',
        testVoice: 'Stimme testen',
        testVoiceSentence: 'Dies ist ein Test der ausgewählten Stimme.',
        voiceControl: {
            browserSpeechConsent: 'Sprachverarbeitung im Browser',
            browserSpeechConsentDesc:
                'Erlaube dem Sprachdienst des Browsers, Mikrofon-Audio zu verarbeiten. Du kannst diese Zustimmung jederzeit widerrufen; der Nur-lokal-Modus blockiert Browser-Spracherkennung weiterhin.',
            allowBrowserSpeechConsent: 'Prüfen und erlauben',
            revokeBrowserSpeechConsent: 'Zustimmung widerrufen',
            enabled: 'Sprachsteuerung aktivieren',
            enabledDesc:
                'Steuere die App mit einfachen Sprachbefehlen. Die Befehle nutzen die Spracherkennung deines Browsers, die manche Browser online verarbeiten; im Nur-Lokal-Modus sind sie aus.',
            hotwordEnabled: 'Permanentes Hotword',
            hotwordEnabledDesc:
                'Hält das Mikrofon für freihändige Aktivierungswörter bereit, sofern der Browser dies unterstützt.',
            continuousListening: 'Dauerhaftes Zuhören',
            continuousListeningDesc:
                'Hört nach jedem Befehl weiter zu, sodass mehrere Sprachbefehle ohne erneute Aktivierung verkettet werden können.',
            confirmationSound: 'Bestätigungstöne',
            confirmationSoundDesc:
                'Spielt einen kurzen Ton ab, wenn ein Sprachbefehl erfolgreich erkannt wurde.',
            offlineStt: 'Offline-Spracherkennung',
            offlineSttDesc:
                'Nutzt Whisper-Tiny (75 MB) für gerätelokale Spracherkennung im Offline-Modus. Erstmalige Nutzung erfordert einen einmaligen Modell-Download.',
            offlineSttStatus: 'Modell-Status',
            offlineSttReady: 'Bereit',
            offlineSttLoading: 'Wird geladen...',
            offlineSttNotLoaded: 'Nicht geladen',
            offlineSttUnavailable: 'In diesem Browser nicht unterstützt',
        },
        commands: {
            title: 'Befehlsreferenz',
            description:
                'Hier ist eine Liste von Befehlen, die du verwenden kannst. Beginne einfach mit "Gehe zu..." oder "Suche nach...".',
            searchPlaceholder: 'Befehle durchsuchen...',
            groups: {
                navigation: 'Navigation',
                strains: 'Sorten',
                plants: 'Pflanzen',
            },
            goTo: 'Gehe zu {{view}}',
            searchFor: 'Suche nach [Sortenname]',
            resetFilters: 'Filter zurücksetzen',
            showFavorites: 'Favoriten anzeigen',
            waterAll: 'Alle Pflanzen gießen',
        },
        readThis: 'Diesen Abschnitt vorlesen',
        play: 'Abspielen',
        pause: 'Pause',
        next: 'Nächster',
        stop: 'Stopp',
    },
    voice: {
        wakeWord: {
            title: 'Wake-Word-Engine',
            engine: 'Wake-Word-Engine',
            engineDesc: 'Wähle die Engine, die auf das Aktivierungswort hört.',
            regex: 'Regex (integriert)',
            porcupine: 'Porcupine (WASM)',
            accessKey: 'Porcupine Access Key',
            accessKeyDesc: 'Dein Picovoice-Access-Key. Wird lokal verschlüsselt gespeichert.',
            accessKeyPlaceholder: 'Porcupine Access Key eingeben...',
            keyword: 'Aktivierungswort',
        },
        cloudTts: {
            title: 'Cloud-TTS (optional)',
            enabled: 'Cloud-TTS aktivieren',
            enabledDesc: 'Verwende einen Cloud-Sprachanbieter für höhere Sprachqualität.',
            provider: 'Anbieter',
            apiKey: 'API-Schlüssel',
            apiKeyDesc:
                'Dein Provider-API-Schlüssel. Lokal verschlüsselt, wird nie an unsere Server gesendet.',
            apiKeyPlaceholder: 'API-Schlüssel eingeben...',
            privacyNote:
                'Dein API-Schlüssel wird lokal verschlüsselt. Keine Daten werden an unsere Server gesendet.',
        },
        advanced: {
            title: 'Erweiterte Sprachoptionen',
            workerEnabled: 'Voice Worker (Hintergrund)',
            workerEnabledDesc:
                'Verarbeite Sprachbefehle in einem Hintergrund-Worker. Aktiviert dynamische Wellenform und flüssigere UI.',
            analyticsEnabled: 'Sprachanalyse (Opt-in)',
            analyticsEnabledDesc:
                'Sammle anonyme Nutzungsstatistiken. Keine Transkripte oder persönlichen Daten werden gespeichert.',
            refreshStats: 'Aktualisieren',
            export: 'Exportieren',
            clear: 'Löschen',
            totalCommands: 'Befehle gesamt',
            successRate: 'Erfolgsrate',
            avgLatency: 'Durchschn. Latenz',
            hotwordCount: 'Hotword-Erkennungen',
        },
    },
    strains: {
        title: 'Sorten-Ansicht',
        defaultSort: 'Standard-Sortierung',
        defaultViewMode: 'Standard-Ansichtsmodus',
        strainsPerPage: 'Einträge pro Seite',
        viewModes: {
            list: 'Liste',
            grid: 'Raster',
        },
        visibleColumns: 'Sichtbare Spalten (Listenansicht)',
        visibleColumnsDesc: 'Wähle aus, welche Daten in der Listenansicht angezeigt werden sollen.',
        columns: {
            type: 'Typ',
            thc: 'THC',
            cbd: 'CBD',
            floweringTime: 'Blütezeit',
        },
        sortKeys: {
            name: 'Name',
            thc: 'THC',
            cbd: 'CBD',
            floweringTime: 'Blütezeit',
            difficulty: 'Schwierigkeit',
            type: 'Typ',
            yield: 'Ertrag',
            height: 'Höhe',
        },
        sortDirections: {
            asc: 'Aufsteigend',
            desc: 'Absteigend',
        },
        defaults: {
            title: 'Standards & Verhalten',
            prioritizeTitle: 'Meine Sorten & Favoriten priorisieren',
            prioritizeDesc: 'Zeigt eigene und favorisierte Sorten immer am Anfang der Liste an.',
            sortDirection: 'Sortierrichtung',
        },
        listView: {
            title: 'Listenansicht-Anpassung',
            description: 'Passe die Spalten an, die in der Listenansicht angezeigt werden.',
        },
        advanced: {
            title: 'Erweiterte Funktionen',
            genealogyLayout: 'Standard-Stammbaum-Layout',
            genealogyDepth: 'Standard-Stammbaum-Tiefe',
            aiTipsExperience: 'Standard-Erfahrung für KI-Tipps',
            aiTipsFocus: 'Standard-Fokus für KI-Tipps',
        },
    },
    plants: {
        title: 'Pflanzen & Simulation',
        realtimeEngine: 'Echtzeit-Engine',
        behavior: 'Simulationsverhalten',
        calibration: 'Umgebungs-Kalibrierung',
        physics: 'Fortgeschrittene Simulationsphysik (Experte)',
        showArchived: 'Abgeschlossene Grows anzeigen',
        showArchivedDesc: 'Zeigt fertige/geerntete Pflanzen im Dashboard an.',
        archivedHiddenTitle: 'Archivierter Grow ausgeblendet',
        archivedHiddenDesc:
            'Dieser Slot enthält einen abgeschlossenen Grow, der für ein saubereres Live-Dashboard aktuell verborgen ist.',
        inspectArchived: 'Archivierten Grow ansehen',
        autoGenerateTasks: 'Aufgaben automatisch erstellen',
        autoGenerateTasksDesc: 'Erstellt automatisch Aufgaben für Aktionen wie Gießen.',
        realtimeSimulation: 'Echtzeit-Simulation',
        realtimeSimulationDesc: 'Die Pflanzensimulation läuft im Hintergrund weiter.',
        autoJournaling: 'Automatisches Journaling',
        logStageChanges: 'Phasenwechsel protokollieren',
        logProblems: 'Probleme protokollieren',
        logTasks: 'Aufgaben protokollieren',
        simulationProfile: 'Simulationsprofil',
        simulationProfileDesc:
            'Aktiviert ein dokumentiertes Kurvenset für Umweltstress, Nährstoffvolatilität, Schädlingsdruck und Nachernte-Präzision bei strikt echtem Zeitverlauf.',
        simulationProfiles: {
            beginner: 'Anfänger',
            intermediate: 'Fortgeschritten',
            expert: 'Experte',
        },
        pestPressure: 'Schädlingsdruck',
        pestPressureDesc:
            'Speist eine nichtlineare Schädlingsdruckkurve. Niedrige Werte bleiben nachsichtig, hohe Werte steigern Ausbrüche deutlich schneller.',
        nutrientSensitivity: 'Nährstoffempfindlichkeit',
        nutrientSensitivityDesc: 'Wie stark die Pflanze auf Nährstoffungleichgewichte reagiert.',
        environmentalStability: 'Umweltstabilität',
        environmentalStabilityDesc:
            'Steuert eine deterministische Instabilitätskurve für tägliche Temperatur- und Feuchtedrift. Niedrige Werte verstärken Schwankungen stark statt linear.',
        leafTemperatureOffset: 'Blatt-Temperatur-Offset (°C)',
        leafTemperatureOffsetDesc:
            'Simuliert, wie viel kühler (negativ) oder wärmer (positiv) die Blätter im Vergleich zur Umgebungsluft sind. Beeinflusst direkt die VPD-Berechnung.',
        lightExtinctionCoefficient: 'Lichtdurchdringung (k-Wert)',
        lightExtinctionCoefficientDesc:
            'Steuert, wie gut Licht durch das Blätterdach dringt. Ein niedrigerer Wert bedeutet eine bessere Durchdringung. Beeinflusst die Photosynthese der unteren Blätter.',
        nutrientConversionEfficiency: 'Nährstoff-Umwandlungseffizienz',
        nutrientConversionEfficiencyDesc:
            'Wie effizient die Pflanze aufgenommene Nährstoffe in Biomasse umwandelt. Ein höherer Wert bedeutet mehr Wachstum bei gleicher Nährstoffmenge.',
        stomataSensitivity: 'Stomata-Empfindlichkeit',
        stomataSensitivityDesc:
            'Steuert, wie schnell die Pflanze ihre Spaltöffnungen (Stomata) bei hohem VPD schließt, um Wasser zu sparen. Ein höherer Wert bedeutet eine höhere Trockenheitstoleranz.',
        altitudeM: 'Grow-Höhe',
        altitudeMDesc:
            'Wendet die barometrische VPD-Korrektur anhand der Höhe deines Grow-Raums über dem Meeresspiegel an.',
        growTech2026: '2026 Grow-Technologien',
        dynamicLighting: 'Dynamische Beleuchtung',
        dynamicLightingDesc:
            'Aktiviert spektrumadaptive Beleuchtung, die die LED-Ausgabe automatisch an die aktuelle Wachstumsphase und VPD anpasst (blau für Wuchs, rot für Blüte).',
        enableAeroponics: 'Aeroponik-Modus',
        enableAeroponicsDesc:
            'Aktiviert aeroponik-spezifische Simulationsparameter: schnellere Nährstoffaufnahme, reduziertes Wasserverbrauchsmodell und Nebel-Zyklus-Timing.',
        co2Enrichment: 'CO2-Anreicherungs-Simulation',
        co2EnrichmentDesc:
            'Aktiviert CO2-Anreicherungseffekte in der Simulations-Engine. Lege den Ziel-ppm-Wert für Ertragsberechnungen fest.',
        co2TargetPpm: 'CO2-Ziel (ppm)',
        smartFertigationAlerts: 'Smart-Fertigation-Alarme',
        smartFertigationAlertsDesc:
            'Erhalte automatisierte Warnungen, wenn pH oder EC basierend auf Echtzeit-Sensordaten den optimalen Bereich verlassen.',
    },
    notifications: {
        title: 'Benachrichtigungen',
        enableAll: 'Alle Benachrichtigungen aktivieren',
        enableAllDesc:
            'Globaler Schalter für Browser- und Service-Worker-Warnungen rund um den Grow.',
        browserBlocked:
            'Browser-Benachrichtigungen sind blockiert. Bitte erlaube Benachrichtigungen in deinen Browser-Einstellungen, um Grow-Warnungen zu erhalten.',
        browserUnsupported: 'Dieser Browser unterstützt keine Push-Benachrichtigungen.',
        permissionNotGranted:
            'Die Berechtigung für Benachrichtigungen wurde nicht erteilt. Benachrichtigungen bleiben ausgeschaltet.',
        permissionRequestFailed:
            'Die Berechtigung für Benachrichtigungen konnte nicht angefragt werden. Benachrichtigungen bleiben ausgeschaltet. Du kannst es erneut versuchen.',
        stageChange: 'Phasenwechsel',
        problemDetected: 'Problem erkannt',
        harvestReady: 'Ernte bereit',
        newTask: 'Neue Aufgabe',
        lowWaterWarning: 'Warnung bei niedrigem Wasserstand',
        phDriftWarning: 'pH-Drift-Warnung',
        quietHours: 'Ruhezeiten',
        enableQuietHours: 'Ruhezeiten aktivieren',
        quietHoursDesc: 'Benachrichtigungen werden während dieser Zeit stummgeschaltet.',
        quietHoursStart: 'Beginn der Ruhezeit',
        quietHoursEnd: 'Ende der Ruhezeit',
    },
    defaults: {
        title: 'Standardwerte',
        growSetup: 'Standard-Grow-Setup',
        export: 'Standard-Exportformat',
        journalNotesTitle: 'Standard-Journalnotizen',
        wateringNoteLabel: 'Notiz für Gießen',
        feedingNoteLabel: 'Notiz für Düngen',
    },
    data: {
        title: 'Datenverwaltung',
        storageInsights: 'Speicher-Einblicke',
        dbStore: {
            title: 'IndexedDB-Speicherdetails',
            loading: 'Daten werden geladen...',
            empty: 'Speicherinformationen nicht verfügbar.',
        },
        offlineQueue: {
            title: 'Offline-Aktionswarteschlange',
            description:
                'Offline gespeicherte Aktionen werden bei erneuter Verbindung lokal abgespielt. Getrennt von der Cloud-Gist-Synchronisation.',
            loading: 'Warteschlange wird geladen...',
            count: '{{count}} Aktion(en) gespeichert',
            refresh: 'Aktualisieren',
            retrySync: 'Sync erneut anfordern',
            syncing: 'Sync wird angefordert...',
            syncRequested:
                'Hintergrund-Sync angefordert. Ausstehende Aktionen werden in Kürze abgespielt.',
            syncUnavailable:
                'Hintergrund-Sync ist in diesem Browser nicht verfügbar. Aktionen werden abgespielt, sobald die App online wieder aktiv ist.',
            clear: 'Warteschlange leeren',
            clearConfirmTitle: 'Offline-Warteschlange leeren?',
            clearConfirmText:
                'Alle ausstehenden Offline-Aktionen entfernen? Nicht synchronisierte Änderungen aus der Warteschlange werden ggf. nicht abgespielt.',
            clearConfirmButton: 'Warteschlange leeren',
            clearSuccess: 'Offline-Warteschlange geleert.',
            clearError: 'Offline-Warteschlange konnte nicht geleert werden.',
            actionJournal: 'Journal-Eintrag',
            blocked: 'Nicht abspielbar – zur Prüfung gespeichert',
        },
        crdtDocSize: 'CRDT-Dokument',
        crdtFallback: 'CRDT-Sync im Fallback-Modus (LWW). Offline-Zusammenführung deaktiviert.',
        crdtSizeWarning: 'CRDT-Dokument überschreitet 1 MB. Speicherbereinigung empfohlen.',
        backupAndRestore: 'Sicherung & Wiederherstellung',
        dangerZone: 'Gefahrenzone',
        importData: 'Daten importieren',
        importDataDesc:
            'Stelle eine App-Sicherung aus einer JSON-Datei wieder her. Dies überschreibt alle aktuellen Daten.',
        importConfirmTitle: 'Import bestätigen',
        importConfirmText:
            'Bist du sicher? Alle deine aktuellen Daten werden durch den Inhalt der ausgewählten Datei ersetzt. Diese Aktion kann nicht rückgängig gemacht werden.',
        importConfirmButton: 'Importieren & Überschreiben',
        importSuccess: 'Daten erfolgreich importiert. Die App wird neu geladen.',
        importError:
            'Import fehlgeschlagen. Bitte stelle sicher, dass es sich um eine gültige Backup-Datei handelt.',
        importNewerVersion:
            'Dieses Backup wurde mit einer neueren CannaGuide-Version erstellt. Lade die App neu, um die neuere Version zu bekommen, und importiere das Backup dann erneut. Es wurde nichts ver\u00E4ndert.',
        setAside: {
            title: 'Zur\u00FCckgelegte Daten',
            description:
                'CannaGuide konnte diese gespeicherten Daten nicht laden und hat deshalb eine Kopie aufbewahrt, statt sie zu l\u00F6schen. Lade die Kopie herunter, um sie zu sichern; der Download enth\u00E4lt weder die App-PIN noch den Sync-Schl\u00FCssel, bewahre den Sync-Schl\u00FCssel also zus\u00E4tzlich woanders auf. Wiederherstellen ersetzt deine aktuellen Daten durch sie und funktioniert nur, wenn diese Version sie lesen kann.',
            download: 'Kopie herunterladen',
            restore: 'Wiederherstellen',
        },
        restoreBlocked:
            'Die Datenwiederherstellung ist vorübergehend durch eine sichere Wiederherstellung blockiert.',
        resetError:
            'Das Zurücksetzen konnte nicht abgeschlossen werden. Deine gespeicherten Daten wurden nicht geändert.',
        sliceResetError:
            'Dieser Datenbereich konnte nicht zurückgesetzt werden. Deine gespeicherten Daten wurden nicht geändert.',
        growExportTitle: 'Grow-Backup',
        growExportDesc: '"{{name}}" mit {{count}} Pflanzen als portable JSON-Datei exportieren.',
        exportGrow: 'Diesen Grow exportieren',
        importGrow: 'Grow importieren',
        growImportDesc: 'Eine zuvor exportierte Grow-Datei importieren (v2.0-Format).',
        growImportSuccess: 'Grow "{{name}}" erfolgreich importiert.',
        growImportError:
            'Import fehlgeschlagen. Bitte stelle sicher, dass es sich um eine gültige Grow-Exportdatei (v2.0) handelt.',
        growImportLimit:
            'Import abgelehnt: Du hast bereits die Höchstzahl von {{max}} Grows. Entferne zuerst einen Grow.',
        growImportAlreadyPresent:
            'Import abgelehnt: Die Pflanzen aus dieser Datei sind bereits in der App.',
        growImportPlantLimit:
            'Import abgelehnt: Für die Pflanzen in dieser Datei sind nicht genug Pflanzenplätze frei. Es dürfen höchstens drei Pflanzen gleichzeitig angebaut werden.',
        totalUsage: 'Gesamtnutzung',
        lastBackup: 'Letztes Backup',
        noBackup: 'Noch kein Backup erstellt',
        autoBackup: 'Automatische Sicherung',
        persistenceTitle: 'Persistenz & Snapshots',
        persistenceInterval: 'Speicherintervall',
        backupOptions: {
            off: 'Aus',
            daily: 'Täglich',
            weekly: 'Wöchentlich',
        },
        persistenceOptions: {
            fast: 'Schnell (0,5s)',
            balanced: 'Ausgewogen (1,5s)',
            batterySaver: 'Akkuschonend (5s)',
        },
        localOnlyBadge: 'Nur lokal',
        localOnlyDesc: 'Alle deine Daten bleiben auf diesem Gerät. Kein Konto nötig — niemals.',
        sync: {
            title: 'Ein-Tipp Cloud-Sync',
            description:
                'Sichere & stelle deinen gesamten App-Zustand über anonyme GitHub Gists wieder her. Kein Konto oder Anmeldung erforderlich.',
            unavailableDescription: 'Cloud-Sync ist vorübergehend nicht verfügbar.',
            pushButton: 'In die Cloud sichern',
            pullButton: 'Aus der Cloud wiederherstellen',
            pushSuccess: 'Alle Daten erfolgreich zum Gist synchronisiert.',
            pullSuccess: 'Daten aus Gist wiederhergestellt. Die App wird neu geladen.',
            pushFailed: 'Sync-Push fehlgeschlagen (HTTP {{status}}).',
            pullFailed: 'Sync-Pull fehlgeschlagen (HTTP {{status}}).',
            noSyncFile: 'Keine CannaGuide-Sync-Daten in diesem Gist gefunden.',
            invalidPayload: 'Die Gist-Daten sind beschädigt oder kein gültiges CannaGuide-Backup.',
            invalidGistUrl: 'Ungültige Gist-URL oder -ID.',
            lastSynced: 'Zuletzt synchronisiert',
            never: 'Nie',
            gistIdLabel: 'Gist-ID',
            gistIdPlaceholder: 'Gist-URL oder -ID einfügen zum Wiederherstellen',
            enableSync: 'Cloud-Sync aktivieren',
            disableSync: 'Cloud-Sync deaktivieren',
            enabled: 'Aktiviert',
            disabled: 'Deaktiviert',
            confirmPull: 'Dies überschreibt ALLE aktuellen Daten mit dem Gist-Backup. Fortfahren?',
            confirmPullTitle: 'Aus der Cloud wiederherstellen?',
            syncing: 'Synchronisiere...',
            connected: 'Mit Gist verbunden',
            blockedByLocalOnly:
                'Cloud-Sync ist deaktiviert, solange der Nur-Lokal-Modus aktiv ist. Deaktiviere den Nur-Lokal-Modus unter Privatsphäre & Sicherheit, um Cloud-Sync zu nutzen.',
            temporarilyUnavailable:
                'Wir haben einen Fehler gefunden, durch den jede Synchronisierung sofort fehlschlagen würde. Deshalb ist diese Funktion abgeschaltet, bis er behoben ist. In der Zwischenzeit werden keine Sync-Daten an GitHub gesendet.',
            gistSecurityWarning:
                'Deine Daten werden in einem nicht gelisteten GitHub Gist gespeichert. Auch wenn verschlüsselt, ist die Gist-URL öffentlich zugänglich, wenn sie bekannt ist. Aktiviere E2EE unten für Schutz.',
            encryptionKeyRequired:
                'Dieses Backup ist verschlüsselt. Bitte gib den Verschlüsselungsschlüssel an, um es wiederherzustellen.',
            e2ee: {
                title: 'Ende-zu-Ende-Verschlüsselung',
                description:
                    'Verschlüssele dein Backup vor dem Hochladen. Ohne den Schlüssel sind deine Gist-Daten unlesbar — selbst für GitHub.',
                active: 'E2EE aktiv — Backups sind verschlüsselt',
                generateKey: 'Verschlüsselungsschlüssel generieren',
                keyGenerated:
                    'Verschlüsselungsschlüssel generiert. Bewahre ihn sicher auf — du brauchst ihn, um Backups auf anderen Geräten wiederherzustellen.',
                showKey: 'Schlüssel anzeigen',
                hideKey: 'Schlüssel verbergen',
                copyKey: 'Schlüssel kopieren',
                keyCopied: 'Verschlüsselungsschlüssel in die Zwischenablage kopiert.',
            },
            conflictTitle: 'Sync-Konflikt erkannt',
            conflictDescription:
                'Deine lokalen Daten und die Cloud-Version haben abweichende Änderungen. Wähle eine Lösung:',
            localChanges: 'Nur lokal',
            remoteChanges: 'Nur remote',
            conflictingItems: 'Konflikte',
            merge: 'Smart Merge',
            keepLocal: 'Lokal behalten',
            useCloud: 'Cloud verwenden',
            viewDetails: 'Details anzeigen',
            pendingSync: 'Sync ausstehend -- wird bei Verbindung erneut versucht...',
            synced: 'Synchronisiert um {{time}}',
            syncError: 'Sync fehlgeschlagen',
            statusIdle: 'Nicht synchronisiert',
            keepLocalConfirm:
                'Alle Remote-Änderungen werden verworfen und dein lokaler Stand in die Cloud übertragen. Dies kann nicht rückgängig gemacht werden.',
            useCloudConfirm:
                'Alle lokalen Änderungen werden verworfen und durch die Cloud-Version ersetzt. Dies kann nicht rückgängig gemacht werden.',
            migrating: 'Altes Sync-Format wird migriert -- App wird neu geladen...',
        },
        replayOnboarding: 'Einführung erneut anzeigen',
        replayOnboardingConfirm:
            'Dadurch wird die Willkommens-Einführung beim nächsten App-Start angezeigt. Fortfahren?',
        replayOnboardingSuccess: 'Die Einführung wird beim nächsten Start angezeigt.',
        resetPlants: 'Pflanzen zurücksetzen',
        resetPlantsConfirm:
            'Möchtest du wirklich alle deine aktuellen Pflanzen löschen? Diese Aktion kann nicht rückgängig gemacht werden.',
        resetPlantsSuccess: 'Alle Pflanzen wurden zurückgesetzt.',
        resetAll: 'Alle App-Daten zurücksetzen',
        resetAllConfirm:
            'WARNUNG: Dadurch werden alle deine Pflanzen, Einstellungen, Favoriten und eigenen Sorten endgültig gelöscht. Bist du absolut sicher?',
        resetAllConfirmInput: "Um zu bestätigen, gib bitte '{{phrase}}' ein.",
        resetAllConfirmPhrase: 'alle daten löschen',
        resetAllSuccess: 'Alle App-Daten wurden zurückgesetzt. Die App wird neu geladen.',
        exportAll: 'Alle Daten exportieren',
        exportAsJson: 'Als JSON exportieren',
        exportAsXml: 'Als XML exportieren',
        exportConfirm: 'Möchtest du wirklich alle deine App-Daten als Backup exportieren?',
        exportSuccess: 'Alle Daten erfolgreich exportiert!',
        exportError: 'Export fehlgeschlagen.',
        clearArchives: 'KI-Archive leeren',
        clearArchivesDesc: 'Löscht alle gespeicherten Antworten vom KI-Mentor und -Berater.',
        clearArchivesConfirm: 'Möchtest du wirklich alle deine gespeicherten KI-Antworten löschen?',
        clearArchivesSuccess: 'Alle KI-Archive wurden geleert.',
        clearArchivesError:
            'Eine ältere Kopie deiner Daten enthält die KI-Antworten noch. Bitte leere die Archive erneut.',
        runCleanup: 'Speicherbereinigung jetzt starten',
        runCleanupDesc:
            'Archiviert automatisch alte Grow-Logs und entfernt ältere Fotos, die kein Journaleintrag mehr verwendet, um Speicherplatz freizugeben. Fotos in deinem Journal bleiben erhalten.',
        cleanupRunning: 'Speicher wird bereinigt...',
        cleanupSuccess:
            'Speicherbereinigung abgeschlossen. {{count}} nicht verwendete Fotos entfernt und ältere Logs archiviert.',
        cleanupError: 'Speicherbereinigung fehlgeschlagen. Bitte erneut versuchen.',
        storageWarningTitle: 'Speicher wird knapp.',
        storageWarningBody: 'Starte bald eine Bereinigung, um Speicherfehler zu vermeiden.',
        storageCriticalTitle: 'Speicher kritisch voll.',
        storageCriticalBody:
            'Bereinigung jetzt starten, um das Risiko von IndexedDB-Quota-Fehlern zu reduzieren.',
        storageCalculating: 'Speicher wird berechnet...',
        storageUnavailable: 'Speicherinformationen nicht verfügbar.',
        storageUsage: 'Speichernutzung',
        storageBreakdown: {
            plants: 'Pflanzendaten & Journale',
            images: 'Gespeicherte Fotos',
            archives: 'KI-Archive',
            customStrains: 'Eigene Sorten',
            savedItems: 'Gespeicherte Items',
        },
        sliceReset: {
            title: 'Einzelne Bereiche zurücksetzen',
            desc: 'Setze einen einzelnen Datenbereich auf Werkseinstellungen zurück, ohne andere Daten zu beeinflussen.',
            confirmTitle: '"{{slice}}" zurücksetzen?',
            confirmText:
                'Dies löscht alle Daten im Bereich "{{slice}}" unwiderruflich und lädt die App neu.',
            confirmButton: 'Zurücksetzen & Neuladen',
            slices: {
                simulation: 'Pflanzen & Simulation',
                genealogy: 'Genealogie-Cache',
                sandbox: 'Sandbox-Experimente',
                favorites: 'Favoriten',
                notes: 'Sorten-Notizen',
                archives: 'KI-Archive',
                savedItems: 'Gespeicherte Elemente',
                knowledge: 'Wissensfortschritt',
                breeding: 'Zuchtdaten',
                userStrains: 'Eigene Sorten',
            },
        },
        gdprTitle: 'Datenschutz (DSGVO)',
        gdprExport: 'Alle personenbezogenen Daten exportieren',
        gdprExportDesc: 'Eine vollständige Kopie aller Daten herunterladen (Art. 20 DSGVO).',
        gdprExportError:
            'Nicht alle gespeicherten Daten konnten gelesen werden, daher wurde kein Export erstellt – deine Daten sind unverändert. Schließe andere CannaGuide-Tabs oder starte die App neu und versuche es erneut.',
        gdprErase: 'Alle Daten löschen',
        gdprEraseDesc:
            'Alle Daten auf diesem Gerät unwiderruflich löschen (Art. 17 DSGVO). Dies kann nicht rückgängig gemacht werden.',
        gdprSelectiveTitle: 'Selektive Datenbank-Löschung',
        gdprSelectiveDesc:
            'Einzelne Datenbanken löschen statt alle Daten auf einmal (Art. 17 DSGVO Teillöschung).',
        gdprSelectiveDelete: 'Löschen',
        gdprSelectiveConfirm:
            'Bist du sicher, dass du die Datenbank "{{name}}" löschen möchtest? Dies kann nicht rückgängig gemacht werden.',
        gdprSelectiveSuccess: 'Datenbank "{{name}}" erfolgreich gelöscht.',
        gdprSelectiveError: 'Löschen der Datenbank "{{name}}" fehlgeschlagen.',
        gdprEraseWarning:
            'Dies löscht unwiderruflich ALLE Datenbanken, lokalen Speicher, Caches und Service Worker. Tippe DELETE ALL zur Bestätigung.',
        gdprEraseConfirmPlaceholder: 'DELETE ALL',
        gdprSelectiveDeleteDesc:
            'Einzelne Datenbanken statt aller Daten auf einmal löschen (Art. 17 DSGVO, teilweise Löschung).',
        singleDbDeleteFail: '{{db}} konnte nicht gelöscht werden.',
        singleDbDeleteSuccess: '{{db}} gelöscht. Wird neu geladen...',
    },
    privacy: {
        title: 'Privatsphäre & Sicherheit',
        localOnlyMode: 'Nur-Lokal-Modus',
        localOnlyModeDesc:
            'H\u00E4lt deine Daten auf diesem Ger\u00E4t und in deinem lokalen Netzwerk. Solange der Modus aktiv ist, sendet CannaGuide keine Fehlerberichte und keine Anfragen an Cloud-KI oder Cloud-Sprachausgabe, \u00FCberspringt Online-Sortenabfragen und das Teilen mit der Community, verbindet MQTT-Sensoren nur mit Brokern in deinem lokalen Netzwerk, schaltet Sprachbefehle und Diktat aus, weil die Spracherkennung des Browsers Audio online verarbeiten kann, und l\u00E4dt keine lokalen KI-Modelle herunter: Die schon auf diesem Ger\u00E4t vorhandenen funktionieren weiter. Das gilt auch f\u00FCr das Chat-Modell (WebLLM). Der Bildgenerator startet in diesem Modus nicht. L\u00E4uft beim Einschalten ein Download, wird er abgebrochen; eine bereits begonnene Datei kann noch ankommen.',
        localOnlyModeActive:
            'Der Nur-Lokal-Modus ist aktiv. Fehlerberichte, Cloud-KI, Cloud-Sprachausgabe, Online-Sortenabfragen, das Teilen mit der Community, Sprachbefehle, Diktat und neue Downloads lokaler KI-Modelle sind aus, und MQTT ist auf dein lokales Netzwerk beschr\u00E4nkt. Der Bildgenerator startet in diesem Modus nicht. Deaktiviere diesen Schalter, um Cloud-Funktionen wiederherzustellen.',
        requirePin: 'PIN beim Start anfordern',
        requirePinDesc: 'Schütze deine App mit einer 4-stelligen PIN.',
        setPin: 'PIN festlegen/ändern',
        setPinDesc: 'Speichert eine lokale 4-stellige Entsperr-PIN für den App-Start.',
        pinPlaceholder: '4 Ziffern eingeben',
        savePin: 'PIN speichern',
        clearPin: 'PIN entfernen',
        clearAiHistory: 'KI-Verlauf beim Beenden löschen',
        clearAiHistoryDesc:
            'Löscht die gespeicherten Antworten von KI-Mentor, Berater und lokaler KI beim nächsten Start der App.',
        unlockTitle: 'CannaGuide entsperren',
        unlockDesc: 'Gib deine 4-stellige PIN ein, um fortzufahren.',
        unlockFailed: 'PIN falsch. Bitte erneut versuchen.',
        unlockButton: 'Entsperren',
    },
    about: {
        title: 'Über die App',
        projectInfo: 'Projekt-Infos & README',
        version: 'Version',
        update: {
            title: 'App-Updates',
            check: 'Nach Updates suchen',
            checking: 'Suche nach Updates ...',
            upToDate: 'Du hast die neueste Version.',
            available: 'Version {{version}} ist verfügbar.',
            notes: 'Versionshinweise',
            download: 'Update herunterladen',
            downloading: 'Wird heruntergeladen und geprüft ... {{percent}} %',
            downloadingUnknown: 'Wird heruntergeladen und geprüft ...',
            ready: 'Version {{version}} ist heruntergeladen und ihre Signatur geprüft. Beim Installieren werden deine letzten Änderungen gespeichert, die App ersetzt und neu gestartet.',
            install: 'Installieren und neu starten',
            cancel: 'Download abbrechen',
            cancelled: 'Die Update-Anfrage wurde gestoppt.',
            offline: 'Du bist offline. Verbinde dich mit dem Internet, um nach Updates zu suchen.',
            installing: 'Deine Daten werden gespeichert und das Update installiert ...',
            error: 'Das Update ist fehlgeschlagen: {{message}}',
            notSaved:
                'Deine letzten Änderungen konnten nicht gespeichert werden, deshalb wurde das Update nicht installiert. Versuche es erneut.',
            localOnly:
                'Der Nur-Lokal-Modus ist aktiv, deshalb kontaktiert die App den Update-Server nicht.',
            notification:
                'CannaGuide {{version}} ist verfügbar. Installiere es unter Einstellungen > Über die App.',
        },
        whatsNew: {
            title: 'Neu in v1.12',
            items: {
                ai: 'Gemini-Schlüssel: Die neuen Schlüssel mit „AQ.“ am Anfang werden angenommen. Gespeicherte Schlüssel werden nach 90 Tagen nicht mehr gelöscht, und ein neuer Gemini-Schlüssel ersetzt den alten erst nach bestandenem Test.',
                watering:
                    'Gießen: „Alle Pflanzen gießen“ fragt vor dem Schreiben nach, in der Befehlspalette, per Sprache und auf dem Dashboard.',
                localAi:
                    'Lokale KI: Kann ein Modell auf dem Gerät nicht laufen, kommt statt eines Fehlers eine als regelbasiert markierte Antwort.',
                privacy:
                    'Datenschutz: Foto-Diagnose und Sortenbilder fragen nach deiner Einwilligung, bevor Daten an Google gehen, und das Mikrofon wird nicht mehr geöffnet, während die App spricht.',
                data: 'Deine Daten: Der Samen-Tresor zeigt das gewählte Datum, PDF-Exporte mit Tabellen funktionieren wieder, und die Desktop-App zeigt eine Wiederherstellung statt leer zu starten, wenn sie deine Daten nicht öffnen kann.',
            },
        },
        techStack: {
            title: 'Technologie-Stack',
            geminiLabel: 'KI:',
            gemini: 'Optionale Cloud-Anbieter mit eigenem Schlüssel (Google Gemini, OpenAI, xAI, Anthropic); davon übernimmt nur Gemini die Foto-Diagnose und die Sortenbilder. Modelle auf dem Gerät und eingebaute Regeln funktionieren ohne Schlüssel.',
            react: 'React 19 + TypeScript (strikt), Redux Toolkit, Zustand, RTK Query, 9 Cannabis-Themes.',
            indexedDb: 'Doppelte IndexedDB-Persistenz für Offline-first-Nutzung.',
            webWorkersLabel: 'Web Workers:',
            webWorkers:
                'Rechenintensives wie Pflanzensimulation, Genealogie, KI-Inferenz und Bildanalyse läuft in Web Workern hinter einem typisierten Nachrichtenbus.',
        },
        credits: {
            title: 'Danksagungen & Links',
            phosphorLabel: 'Phosphor Icons:',
            phosphor: 'Icons bereitgestellt von Phosphor Icons.',
            dataProvidersLabel: 'Datenanbieter:',
            strainProviders:
                'Der mitgelieferte Sortenkatalog ist lokal. Online-Anreicherung ist in diesem Build ausgeschaltet. Kushy bleibt ein statischer Offline-Datensatz.',
            webLlmOnnxLabel: 'WebLLM / ONNX:',
            corsProxiesLabel: 'CORS-Proxies:',
            corsProxies:
                'Dieser Build leitet Sortensuchen nicht über CORS-Proxys von Dritten weiter.',
            transformersJs:
                'On-Device NLP und Embeddings via Transformers.js (Xenova/Hugging Face).',
            webLlm: 'Lokale LLM-Inferenz via WebLLM (MLC AI).',
            onnx: 'ML-Runtime durch ONNX Runtime Web.',
            radixUi: 'Barrierefreie UI-Primitiven von Radix UI.',
            recharts: 'Diagramm-Visualisierungen durch Recharts und D3.js.',
            tailwind: 'Utility-First-Styling durch Tailwind CSS.',
            vite: 'Build-Tooling durch Vite und TurboRepo.',
        },
        githubLinkText: 'Projekt auf GitHub ansehen',
        devJourney: {
            title: 'Entwicklungsweg',
            content:
                'CannaGuide entsteht schrittweise mit KI-gestützter Entwicklung. Der erste Prototyp wurde in Google AI Studio gebaut und nach GitHub exportiert. Seither wird die App dort weiterentwickelt, mit KI-Assistenten für Code und Beratung. Die Web-App läuft auf GitHub Pages, Vercel und Cloudflare Pages; die Desktop-Versionen gibt es unter GitHub Releases.',
        },
        disclaimer: {
            title: 'Haftungsausschluss',
            content:
                'Alle Informationen in dieser App dienen ausschließlich zu Bildungs- und Unterhaltungszwecken. Der Anbau von Cannabis unterliegt strengen gesetzlichen Bestimmungen. Bitte informiere dich über die Gesetze in deiner Region und handle stets verantwortungsbewusst und im Einklang mit dem Gesetz.',
        },
        readmeContent: {
            header: `
          <h1>🌿 CannaGuide 2025 (Deutsch)</h1>
          <p><strong>Der definitive KI-gestützte Cannabis-Anbau-Begleiter</strong></p>
          <p>CannaGuide 2025 ist dein digitaler Co-Pilot für den gesamten Lebenszyklus des Cannabisanbaus. Entwickelt für sowohl neugierige Einsteiger als auch für erfahrene Meisterzüchter, führt dich diese hochmoderne <strong>Progressive Web App (PWA)</strong> von der Samenauswahl bis zur perfekt ausgehärteten Ernte.</p>
        `,
            philosophyTitle: 'Projektphilosophie',
            philosophyContent: `
            <blockquote><strong>Offline First</strong>: Dein Garten macht keine Pause, wenn das Internet ausfällt. Die App ist <strong>offline-first</strong>: Nur Cloud-KI, die Spracherkennung mancher Browser und der erste Modell-Download brauchen eine Verbindung.</blockquote>
            <blockquote><strong>Leistung zählt</strong>: Die Oberfläche bleibt flüssig. Rechenintensives wie die Simulation mehrerer Pflanzen läuft in <strong>Web Workern</strong>.</blockquote>
            <blockquote><strong>Datenhoheit</strong>: Deine Daten liegen auf deinem Gerät; es gibt keinen CannaGuide-Server. Du kannst ein <strong>Backup exportieren</strong> und wiederherstellen.</blockquote>
            <blockquote><strong>KI als Co-Pilot</strong>: KI ist optional. Nutze einen eigenen Schlüssel für Gemini, OpenAI, xAI oder Anthropic, oder bleib bei den Modellen auf dem Gerät und den eingebauten Regeln.</blockquote>
        `,
            featuresTitle: 'Hauptfunktionen',
            featuresContent: `
            <h4>1. Der Anbauraum (<code>Pflanzen</code>)</h4>
            <ul>
                <li><strong>Simulation</strong>: Pflanzenwachstum, simuliert rund um das <strong>VPD (Dampfdruckdefizit)</strong>.</li>
                <li><strong>Foto-Diagnose</strong>: Lade ein Foto für eine KI-Diagnose hoch. Sie nutzt Google Gemini oder eine einfachere Analyse auf dem Gerät.</li>
                <li><strong>Journal</strong>: Jede Aktion in einem filterbaren Journal je Pflanze.</li>
            </ul>
            <h4>2. Die Sorten-Enzyklopädie (<code>Sorten</code>)</h4>
            <ul>
                <li><strong>Bibliothek</strong>: Details zu <strong>776 Cannabissorten</strong>.</li>
                <li><strong>Stammbaum</strong>: Die Abstammung einer Sorte ansehen.</li>
                <li><strong>Zuchtlabor</strong>: Gesammelte Samen zu neuen Hybridsorten kreuzen.</li>
                <li><strong>KI-Anbautipps</strong>: Hinweise zum Anbau einer Sorte.</li>
            </ul>
            <h4>3. Die Werkstatt (<code>Ausrüstung</code>)</h4>
            <ul>
                <li><strong>Setup-Konfigurator</strong>: Eine Ausrüstungsliste per KI, offline nach eingebauten Regeln.</li>
                <li><strong>Rechner</strong>: Werkzeuge für Licht, Lüftung, Dünger und mehr.</li>
            </ul>
            <h4>4. Die Bibliothek (<code>Wissen</code>)</h4>
            <ul>
                <li><strong>KI-Mentor</strong>: Fragen zum Anbau stellen; die Antwort kann die Daten deiner aktiven Pflanze nutzen.</li>
                <li><strong>Sandbox</strong>: Was-wäre-wenn-Szenarien, ohne echte Pflanzen zu riskieren.</li>
            </ul>
            <h4>5. Die Hilfe (<code>Hilfe</code>)</h4>
            <ul>
                <li><strong>Hilfe</strong>: Handbuch, durchsuchbare FAQ, Lexikon und Bildanleitungen.</li>
            </ul>
            <h4>6. Die Zentrale (<code>Einstellungen</code>)</h4>
            <ul>
                <li><strong>Einstellungen</strong>: Themes, Schriftgrößen, Barrierefreiheit, KI, Datenschutz und Backups.</li>
            </ul>
        `,
            techTitle: 'Technischer Deep Dive',
            techContent: `
            <h4>Wichtige Technologien</h4>
            <ul>
                <li><strong>Frontend</strong>: React 19 mit TypeScript, Tailwind CSS, Vite</li>
                <li><strong>Zustand</strong>: Redux Toolkit mit RTK Query, Zustand</li>
                <li><strong>KI</strong>: Gemini, OpenAI, xAI und Anthropic mit eigenem Schlüssel; WebLLM, Transformers.js und ONNX Runtime Web auf dem Gerät; eingebaute Regeln als letzte Stufe</li>
                <li><strong>Nebenläufigkeit</strong>: Web Workers</li>
                <li><strong>Speicher</strong>: IndexedDB</li>
                <li><strong>Offline und Desktop</strong>: Service Worker (PWA), Tauri 2</li>
            </ul>
            <h4>Wohin eine KI-Anfrage geht</h4>
            <p>Ein Dienst (<code>aiService.ts</code>) entscheidet über das Ziel: ein Cloud-Anbieter, dem du zugestimmt hast, ein Modell auf dem Gerät oder die eingebauten Regeln. Im Local-Only-Modus und in den lokalen KI-Modi geht keine Anfrage an einen Cloud-KI-Anbieter.</p>
        `,
            devTitle: 'Lokale Entwicklung (Entwicklerhandbuch)',
            devContent: `
            <h4>Voraussetzungen</h4>
            <ul>
                <li>Node.js 24.15 oder ein späteres 24.x</li>
                <li>pnpm in der in <code>package.json</code> festgelegten Version (über Corepack)</li>
                <li>Ein KI-Schlüssel ist optional</li>
            </ul>
            <h4>Installation und Start</h4>
            <ol>
                <li>Repository klonen: <code>git clone https://github.com/qnbs/CannaGuide-2025.git</code></li>
                <li>Abhängigkeiten installieren: <code>corepack pnpm install --frozen-lockfile</code></li>
                <li>Entwicklungsserver starten: <code>corepack pnpm --filter @cannaguide/web dev</code></li>
                <li>Für Cloud-KI Einstellungen → KI-Konfiguration → KI-Sicherheit (Multi-Model BYOK) öffnen und den Schlüssel speichern.</li>
            </ol>
        `,
            troubleshootingTitle: 'Fehlerbehebung',
            troubleshootingContent: `
            <ul>
                <li><strong>KI-Funktionen gehen nicht</strong>: Öffne Einstellungen → KI-Konfiguration → KI-Sicherheit (Multi-Model BYOK), prüfe den Schlüssel und stelle sicher, dass er auf diesem Gerät gespeichert ist. Local-Only-Modus und lokale KI-Modi schalten Cloud-KI ab.</li>
                <li><strong>App aktualisiert sich nicht</strong>: Neu laden und den Update-Hinweis bestätigen. Bleibt die alte Version, melde den Service Worker in den Entwicklertools ab. Lösche <strong>nicht</strong> die Websitedaten: Damit sind deine Grows weg. Exportiere vorher ein Backup.</li>
            </ul>
        `,
            aiStudioTitle: 'Entwicklungsweg & Open Source',
            aiStudioContent: `
            <p>CannaGuide 2025 entstand mit KI-Unterstützung; mehr dazu steht auf der Info-Seite unter „Entwicklungsweg“.</p>
            <p>Das Projekt ist Open Source. Lies den Code, forke ihn oder wirke auf GitHub mit.</p>
            <ul>
                <li><a href="https://github.com/qnbs/CannaGuide-2025" target="_blank" rel="noopener noreferrer">Quellcode auf GitHub ansehen</a></li>
                <li><a href="https://deepwiki.com/qnbs/CannaGuide-2025/" target="_blank" rel="noopener noreferrer">Projektdokumentation auf DeepWiki ansehen</a></li>
            </ul>
        `,
            contributingTitle: 'Mitwirken',
            contributingContent: `
            <p>Wir freuen uns über Beiträge aus der Community! Ob du einen Fehler beheben, eine neue Funktion hinzufügen oder Übersetzungen verbessern möchtest, deine Hilfe ist willkommen.</p>
            <ol>
                <li><strong>Probleme melden</strong>: Wenn du einen Fehler findest oder eine Idee hast, eröffne bitte zuerst ein Issue auf GitHub, um es zu besprechen.</li>
                <li><strong>Änderungen vornehmen</strong>: Forke das Repository, erstelle einen neuen Branch, committe deine Änderungen und erstelle einen neuen Pull Request.</li>
            </ol>
        `,
            disclaimerTitle: 'Haftungsausschluss',
            disclaimerContent:
                '<p>Alle Informationen in dieser App dienen ausschließlich zu Bildungs- und Unterhaltungszwecken. Der Anbau von Cannabis unterliegt strengen gesetzlichen Bestimmungen. Bitte informiere dich über die Gesetze in deiner Region und handle stets verantwortungsbewusst und im Einklang mit dem Gesetz.</p>',
        },
    },
    communityShare: {
        title: 'Community Sorten-Teilen',
        description: 'Anonymes Teilen über GitHub Gist (leichtgewichtige Alternative zu IPFS).',
        unavailableDescription: 'Anonymes Gist-Teilen ist in diesem Build nicht verfügbar.',
        temporarilyUnavailable:
            'Export und Import sind ausgeschaltet, weil sie GitHub aus dieser App nicht erreichen. Es werden keine Sortendaten gesendet.',
        exportButton: 'Eigene Sorten als anonymes Gist exportieren',
        gistPlaceholder: 'Gist-URL oder ID einfügen',
        importButton: 'Sorten aus Gist importieren',
        exportSuccess: 'Anonymes Gist erstellt.',
        exportError: 'Gist-Export fehlgeschlagen.',
        importSuccess_one: '1 Sorte importiert.',
        importSuccess_other: '{{count}} Sorten importiert.',
        importError: 'Gist-Import fehlgeschlagen.',
    },
    plugins: {
        title: 'Plugins',
        description:
            'Erweitere CannaGuide mit Düngeplänen, Hardware-Integrationen und Grow-Profilen.',
        installed: 'Installierte Plugins',
        noPlugins: 'Noch keine Plugins installiert.',
        install: 'Plugin installieren',
        uninstall: 'Deinstallieren',
        enable: 'Aktivieren',
        disable: 'Deaktivieren',
        importJson: 'Aus JSON importieren',
        exportJson: 'Als JSON exportieren',
        invalidManifest: 'Ungültiges Plugin-Manifest.',
        installSuccess: 'Plugin "{{name}}" erfolgreich installiert.',
        uninstallSuccess: 'Plugin "{{name}}" deinstalliert.',
        maxPluginsReached: 'Maximale Anzahl an Plugins erreicht.',
        categories: {
            'nutrient-schedule': 'Düngeplan',
            hardware: 'Hardware-Integration',
            'grow-profile': 'Grow-Profil',
        },
    },
    timeSeries: {
        title: 'Sensordaten-Speicher',
        description:
            'Sensormesswerte werden automatisch komprimiert: Rohdaten für 24 Stunden, Stundenmittel für 7 Tage und Tagesmittel unbegrenzt.',
        entryCount: '{{count}} Zeitreihen-Einträge gespeichert',
        compactionRun:
            'Komprimierung abgeschlossen: {{hourly}} stündliche, {{daily}} tägliche Aggregationen.',
        clearDevice: 'Daten für Gerät löschen',
        clearConfirm: 'Alle Sensordaten für dieses Gerät werden unwiderruflich gelöscht.',
    },
    predictiveAnalytics: {
        title: 'Prädiktive Analytik',
        description: 'KI-gestützte Vorhersagen basierend auf historischen Sensordaten.',
        botrytisRisk: 'Botrytis-Risiko',
        environmentAlerts: 'Umgebungs-Warnungen',
        yieldImpact: 'Ertragsauswirkung',
        noData: 'Keine Sensordaten für die Analyse verfügbar.',
        riskLevels: {
            low: 'Niedrig',
            moderate: 'Mittel',
            high: 'Hoch',
            critical: 'Kritisch',
        },
    },
    pwa: {
        installBannerTitle: 'CannaGuide installieren',
        installBannerDesc:
            'Füge CannaGuide zu deinem Startbildschirm hinzu für Offline-Zugriff und ein natives App-Erlebnis.',
        installNow: 'Jetzt installieren',
        later: 'Später',
        dontShowAgain: 'Nicht mehr anzeigen',
        offlineNotice: 'Du bist offline -- einige Funktionen sind möglicherweise eingeschränkt.',
        updateAvailable: 'Eine neue Version ist verfügbar!',
        updateNow: 'Jetzt aktualisieren',
        installed: 'App installiert',
        notAvailable: 'Installation in diesem Browser nicht verfügbar',
    },
    grows: {
        title: 'Grow-Verwaltung',
        subtitle: '{{count}} von {{max}} Grows',
        createGrow: 'Neuer Grow',
        editGrow: 'Grow bearbeiten',
        name: 'Name',
        namePlaceholder: 'z.B. Indoor Winter 2025',
        description: 'Beschreibung',
        descriptionPlaceholder: 'Optionale Notizen zu diesem Grow',
        color: 'Farbe',
        activate: 'Aktivieren',
        active: 'Aktiv',
        archive: 'Archivieren',
        delete: 'Löschen',
        confirmDelete: 'Löschen bestätigen',
        archiveConfirmTitle: 'Grow archivieren',
        archiveConfirmDesc:
            'Möchtest du diesen Grow wirklich archivieren? Du kannst ihn später wiederherstellen.',
        archived: 'Archivierte Grows',
        limitReached: 'Maximum von {{max}} Grows erreicht (deutsches CanG-Limit).',
        activeGrow: 'Aktiver Grow: {{name}}',
        plantCount_one: '{{count}} Pflanze',
        plantCount_other: '{{count}} Pflanzen',
        statsPlants_one: '{{count}} Pflanze',
        statsPlants_other: '{{count}} Pflanzen',
        statsJournal_one: '{{count}} Eintrag',
        statsJournal_other: '{{count}} Einträge',
        statsHealth: 'Gesundheit: {{value}}%',
        statsAge: 'Älteste: {{days}}T',
    },
    zipBackup: {
        title: 'ZIP-Sicherung',
        description:
            'Exportiere und stelle deine kompletten Anbaudaten inklusive Fotos wieder her.',
        exportZip: 'ZIP-Backup exportieren',
        exportZipDesc: 'Alle Daten inklusive Fotos als ZIP-Archiv exportieren.',
        importZip: 'ZIP-Backup importieren',
        importZipDesc: 'Daten aus einem zuvor exportierten ZIP-Archiv wiederherstellen.',
        exporting: 'ZIP-Archiv wird erstellt...',
        importing: 'Wiederherstellung aus ZIP...',
        exportSuccess: 'ZIP-Backup erfolgreich exportiert.',
        importSuccess: 'ZIP-Backup erfolgreich importiert. App wird neu geladen.',
        importPartialSuccess_one:
            'Backup wiederhergestellt; {{count}} Bild konnte nicht wiederhergestellt werden. Die App wird neu geladen.',
        importPartialSuccess_other:
            'Backup wiederhergestellt; {{count}} Bilder konnten nicht wiederhergestellt werden. Die App wird neu geladen.',
        importError:
            'ZIP-Backup konnte nicht importiert werden. Die Datei ist möglicherweise beschädigt.',
        importTooLarge:
            'Dieses Backup ist größer, als CannaGuide sicher wiederherstellen kann, daher wurde nichts importiert -- deine Daten sind unverändert. Verwende ein von CannaGuide exportiertes Backup.',
        exportError: 'ZIP-Backup konnte nicht erstellt werden.',
        exportImagesError:
            'Deine Fotos konnten nicht gelesen werden, daher wurde kein ZIP-Backup erstellt -- deine Daten sind unverändert. Schliesse andere CannaGuide-Tabs oder starte die App neu und versuche es erneut.',
        exportArchivedJournalError:
            'Deine archivierten Tagebucheinträge konnten nicht gelesen werden, daher wurde kein ZIP-Backup erstellt -- deine Daten sind unverändert. Schliesse andere CannaGuide-Tabs oder starte die App neu und versuche es erneut.',
        includePhotos: 'Fotos einschliessen',
        photoCount_one: '{{count}} Foto',
        photoCount_other: '{{count}} Fotos',
    },
    csvExport: {
        title: 'CSV-Export',
        description:
            'Exportiere Pflanzen- und Aufgabendaten als CSV-Dateien f\u00fcr Tabellenkalkulationen.',
        exportPlants: 'Pflanzen exportieren (CSV)',
        exportTasks: 'Aufgaben exportieren (CSV)',
        exportCsv: 'CSV exportieren',
        exportMetrics: 'Pflanzen-Messwerte exportieren (CSV)',
        exportJournal: 'Journal-Einträge exportieren (CSV)',
        exportNutrients: 'Nährstoff-Messwerte exportieren (CSV)',
        exportSuccess: 'CSV erfolgreich exportiert.',
        exportError: 'CSV-Export fehlgeschlagen.',
        noData: 'Keine Daten zum Exportieren vorhanden.',
    },
    iot: {
        title: 'Hardware & IoT-Sensoren',
        description:
            'Verbinde ESP32 oder andere MQTT-kompatible Sensoren per WebSocket, um Umgebungsdaten automatisch zu erfassen.',
        enableLabel: 'IoT-Sensoren aktivieren',
        enableDesc: 'Wenn aktiviert, abonniert die App MQTT-Topics f\u00fcr Live-Sensordaten.',
        statusLabel: 'Verbindungsstatus',
        statusDisconnected: 'Getrennt',
        statusConnecting: 'Verbinde...',
        statusConnected: 'Verbunden',
        statusError: 'Fehler',
        brokerUrl: 'MQTT-Broker-URL',
        brokerUrlHint: 'WebSocket-URL (ws:// oder wss://) deines MQTT-Brokers',
        username: 'Benutzername (optional)',
        password: 'Passwort (optional)',
        topicPrefix: 'Topic-Pr\u00e4fix',
        topicPrefixHint: 'Die App abonniert {prefix}/+/temperature, {prefix}/+/humidity usw.',
        testing: 'Teste...',
        testConnection: 'Verbindung testen',
        testOk: 'Der Broker antwortet und nimmt das Thema der Sensoren an.',
        testFailed: 'Der Test ist fehlgeschlagen: {{reason}}',
        testNoAnswer: 'Der Broker hat innerhalb von 10 Sekunden nicht geantwortet.',
        testLoginRefused: 'Der Broker hat Benutzername oder Passwort abgelehnt.',
        testRefused: 'Der Broker hat die Verbindung abgelehnt (Code {{code}}).',
        testTopicRefused:
            'Der Broker hat die Verbindung angenommen, aber das Thema der Sensoren abgelehnt.',
        telemetryTitle: 'MQTT-Telemetrie',
        messages: 'Nachrichten',
        validRate: 'G\u00fcltigkeitsrate',
        latencyMs: 'Latenz (ms)',
        errors: 'Fehler',
        dashboardDisabled: 'IoT-Sensoren deaktiviert',
        dashboardEnableHint:
            'Aktiviere IoT-Sensoren in den Einstellungen, um Live-Daten deiner ESP32-Geräte zu sehen.',
    },
    workerTelemetry: {
        title: 'Worker-Telemetrie',
        sabActive: 'SAB-Modus: Aktiv',
        sabFallback: 'Fallback: Transferable',
        poolStatus: 'Pool-Status',
        noPool: 'Worker-Pool nicht initialisiert',
        active: 'Aktiv',
        idle: 'Leerlauf',
        spawned: 'Gestartet',
        terminated: 'Beendet',
        maxPool: 'Max. Pool-Größe',
        perWorker: 'Worker-Metriken',
        noWorkers: 'Keine aktiven Worker',
        workerName: 'Worker',
        dispatches: 'Aufrufe',
        errors: 'Fehler',
        avgLatency: 'Mittl. Latenz',
        preemptions: 'Verdrängungen',
        concurrency: 'Parallelität',
        lastUpdated: 'Zuletzt aktualisiert',
        sabLiveData: 'Live-SAB-Daten',
        sabVpdStatus: 'VPD-Status',
        sabVpdValue: 'VPD-Wert',
        sabNoData: 'Keine SAB-Daten verfügbar (erfordert Cross-Origin-Isolation)',
        sabBufferUtil: 'Puffer-Auslastung',
    },
}
