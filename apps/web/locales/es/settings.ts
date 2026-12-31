export const settingsView = {
    title: 'Configuracion',
    searchPlaceholder: 'Buscar configuracion...',
    saveSuccess: 'Configuracion guardada!',
    categories: {
        general: 'General e Interfaz',
        strains: 'Vista de Variedades',
        plants: 'Plantas y Simulacion',
        notifications: 'Notificaciones',
        defaults: 'Valores Predeterminados',
        data: 'Gestion de Datos',
        about: 'Acerca de',
        tts: 'Voz y Habla',
        privacy: 'Privacidad y Seguridad',
        accessibility: 'Accesibilidad',
        lookAndFeel: 'Apariencia',
        interactivity: 'Interactividad',
        ai: 'Configuracion de AI',
        iot: 'Hardware y IoT', // machine-translated, review needed
        grows: 'Gestion de cultivos',
        workerTelemetry: 'Telemetria de Workers',
    },
    security: {
        title: 'Seguridad AI (Multi-Modelo BYOK)',
        warning:
            'Tu clave API se almacena solo en este dispositivo en IndexedDB. Nunca compartas tu clave y eliminala en dispositivos compartidos.',
        geminiFreeNote:
            'Consejo: La clave API de Gemini de Google AI Studio es gratuita con una cuenta de Google en aistudio.google.com.', // machine-translated, review needed
        provider: 'Proveedor AI',
        providerDesc:
            'Selecciona el proveedor del modelo AI. Cada proveedor requiere su propia clave API.',
        apiKey: 'Clave API',
        apiKeyDesc: 'Requerida para todas las funciones AI en esta aplicacion estatica.',
        save: 'Guardar Clave',
        test: 'Validar Clave',
        clear: 'Eliminar Clave',
        openAiStudio: 'Obtener Clave API',
        stored: 'Una clave API esta guardada actualmente en este dispositivo.',
        notStored: 'Aun no se ha guardado ninguna clave API.',
        maskedPrefix: 'Clave guardada:',
        invalid: 'Por favor, introduce una clave API valida.',
        wrongProviderKey:
            'Esta clave pertenece a {{provider}}. Selecciona {{provider}} arriba y pegala alli.',
        openRouterNote:
            'OpenRouter es opcional: hay modelos gratuitos disponibles, las solicitudes rechazan la recopilacion de datos por defecto y el Modo Solo Local bloquea cualquier acceso a la red.',
        openRouterKeySummaryFree: 'Cuenta de OpenRouter: plan gratuito.',
        openRouterKeySummaryPaid: 'Cuenta de OpenRouter: plan de pago.',
        openRouterKeyFreeRequests: 'Solicitudes gratuitas hoy: quedan {{remaining}} de {{limit}}.',
        openRouterKeyCreditLimit: 'Limite restante de la clave: ${{remaining}} de ${{limit}}.',
        saved: 'Clave API guardada exitosamente.',
        testSuccessStored:
            'La clave API almacenada es valida y esta lista para todas las funciones AI.',
        testSuccessUnsaved:
            'La clave API ingresada es valida. Guardala para habilitar todas las funciones AI.',
        cleared: 'Clave API eliminada.',
        loadError: 'No se pudo cargar el estado de la clave API.',
        saveError: 'No se pudo guardar la clave API.',
        testError:
            'La validacion de la clave API fallo. Por favor verifica la validez y los permisos de la clave.',
        testBlockedLocalOnly:
            'El Modo Solo Local est\u00E1 activo, as\u00ED que la prueba de la clave no se env\u00EDa. Desactiva el Modo Solo Local para probar la clave.',
        clearError: 'No se pudo eliminar la clave API.',
        usageToday:
            'Hoy: {{requests}} solicitudes, ~{{tokens}} tokens estimados, {{remaining}} solicitudes restantes (por minuto).',
        rotationLabel: 'Rotacion de clave',
        rotationToday: 'actualizada hoy',
        rotationAge: 'actualizada hace {{days}} dias',
        rotationUnknown: 'fecha de rotacion desconocida',
        rotationAdvice:
            'Rota las claves almacenadas regularmente y eliminalas inmediatamente despues de usarlas en dispositivos compartidos.',
        rotationDue:
            'Esta clave tiene más de 90 días. Sigue funcionando; guarda una nueva cuando te venga bien.',
        rotationBadge: 'Sustituir pronto',
        oldKeyKept: 'Tu clave guardada no ha cambiado.',
        auditLog: 'Registro de auditoria AI local',
        auditLogEmpty: 'Aun no se han registrado solicitudes AI.',
        clearAuditLog: 'Borrar registro de auditoria',
        panicButton: 'Borrado de emergencia de claves', // machine-translated, review needed
        panicButtonDesc:
            'Elimina inmediatamente TODAS las claves API almacenadas y la clave de cifrado de este dispositivo. Esto no se puede deshacer.',
        panicButtonConfirm: 'Borrar todas las claves',
        panicButtonSuccess: 'Todas las claves API y la clave de cifrado han sido eliminadas.',
        encryptionNotice: 'Transparencia del Cifrado',
        encryptionNoticeDesc:
            'Las claves API se cifran con AES-256-GCM usando una clave no exportable en IndexedDB. Protege contra la navegacion casual y ataques XSS basicos.',
        providerConsent: 'Consentimiento de Transmision de Datos',
        providerConsentPrompt:
            'Estas a punto de enviar datos de plantas (incluyendo fotos) a {{provider}}. Das tu consentimiento?',
        providerConsentDeny: 'Usar IA local en su lugar',
        providerDpaLink: 'Ver el Acuerdo de Procesamiento de Datos',
    },
    openRouter: {
        catalogTitle: 'Modelos de OpenRouter',
        refreshCatalog: 'Actualizar modelos',
        loadingCatalog: 'Cargando modelos...',
        catalogError: 'No se pudo cargar la lista de modelos de OpenRouter.',
        saveSelectionError:
            'No se pudo guardar la selecci\u00f3n del modelo. Revisa los ajustes de almacenamiento del navegador.',
        catalogBlockedLocalOnly:
            'El Modo Solo Local est\u00e1 activo: el cat\u00e1logo de OpenRouter est\u00e1 bloqueado antes de cualquier solicitud de red.',
        activeModelLabel: 'Modelo activo:',
        activeModelMeta: 'Precio: {{price}} | Visi\u00f3n: {{vision}}',
        autoFreeNotice:
            'Elegiste openrouter/free (enrutador gratuito autom\u00e1tico de OpenRouter). El modelo concreto puede variar entre solicitudes.',
        jsonUnsupportedNotice:
            '{{model}} no anuncia modo JSON. Las tareas estructuradas (Mentor, Consejos de variedad, Equipo, Gu\u00edas) pueden fallar si no eliges un modelo compatible con JSON.',
        searchLabel: 'Buscar modelos de OpenRouter',
        searchPlaceholder: 'Buscar por nombre o ID de modelo...',
        minContextLabel: 'Tama\u00f1o m\u00ednimo de contexto',
        contextAny: 'Cualquier contexto',
        context32k: '32k+ tokens',
        context128k: '128k+ tokens',
        context256k: '256k+ tokens',
        filterFree: 'Gratis',
        filterVision: 'Fotos / Visi\u00f3n',
        filterJson: 'JSON',
        filterFavorites: 'Favoritos',
        priceFree: 'Gratis',
        priceUnknown: 'Precio desconocido',
        pricePerMillion: '{{input}} entrada / {{output}} salida por 1M',
        pricePerRequest: '{{fee}} por solicitud',
        pricePerImage: '{{fee}} por imagen',
        badgeVision: 'Admite fotos',
        badgeTextOnly: 'Solo texto',
        badgeJson: 'JSON',
        badgeNoJson: 'Sin JSON',
        badgeJsonUnknown: 'JSON desconocido',
        contextBadge: 'Contexto: {{context}}',
        unknown: 'Desconocido',
        select: 'Elegir',
        selected: 'Activo',
        toggleFavoriteAria: 'Alternar favorito para {{model}}',
        matchCount: 'Mostrando {{shown}} de {{total}} modelos',
        emptyCatalog: 'Ning\u00fan modelo coincide con tu filtro actual.',
        showMore: 'Mostrar m\u00e1s ({{remaining}} restantes)',
        perTaskTitle: 'Modelo por tarea de IA (opcional)',
        perTaskDesc:
            'Por defecto todas las tareas de texto usan tu modelo activo de OpenRouter. Aqu\u00ed puedes elegir uno distinto por tarea de texto o JSON.',
        useDefaultModel: 'Usar predeterminado ({{model}})',
        tasks: {
            mentor: 'Mentor IA',
            advice: 'Consejos y resumen del jard\u00edn',
            strainTips: 'Consejos de variedad',
            equipment: 'Planificador de equipo',
            nutrients: 'Planificador de nutrientes',
            journal: 'Preguntas del diario',
            deepDive: 'Gu\u00edas en profundidad',
        },
    },
    costTracking: {
        title: 'Seguimiento de Costos AI',
        disclaimer:
            'Las estimaciones de costos son aproximadas y se basan en los precios publicados de las API. Los cargos reales pueden variar.',
        tokensToday: 'Tokens hoy',
        costToday: 'Costo est. hoy',
        last7Days: 'Ultimos 7 dias',
        monthlyBudget: 'Presupuesto mensual',
        unlimited: 'Ilimitado',
        budgetPlaceholder: 'Limite de tokens (0 = desactivado)',
        setBudget: 'Establecer',
        resetHistory: 'Restablecer historial de costos',
        budgetWarning: 'Has alcanzado tu presupuesto mensual de tokens.',
    },
    aiMode: {
        title: 'Modo de Ejecucion AI',
        description:
            'Elige como la aplicacion procesa las solicitudes AI. El modo Nube usa tu clave API para la mejor calidad, el modo Local ejecuta todo en tu dispositivo para maxima privacidad, y el modo Hibrido elige automaticamente la mejor opcion.',
        label: 'Modo AI',
        cloud: 'Nube',
        cloudDesc:
            'Todas las solicitudes AI se envian al proveedor en la nube (Gemini, OpenAI, etc.). Mejor calidad, requiere clave API y conexion a internet.',
        local: 'Local',
        localDesc:
            'Todo el AI se ejecuta en tu dispositivo usando modelos locales. Ningun dato sale del dispositivo. Funciona completamente sin conexion una vez que los modelos estan precargados.',
        hybrid: 'Hibrido (Inteligente)',
        hybridDesc:
            'Usa automaticamente modelos locales cuando estan precargados, de lo contrario recurre a la nube. Lo mejor de ambos mundos.',
        eco: 'Eco',
        ecoDesc:
            'Modo de ahorro de bateria para dispositivos de gama baja o moviles. Usa solo el modelo de texto pequeno de 0.5B y heuristicas basadas en reglas. Sin nube, sin modelos pesados.',
        ecoAutoDetected:
            'El modo Eco se activo automaticamente porque tu dispositivo tiene poca memoria o bateria.',
        activeIndicator: 'Modo activo: {{mode}}',
        localNotReady:
            'Los modelos AI locales aun no estan precargados. Precargalos a continuacion para la mejor experiencia local.',
        localReady: 'Los modelos AI locales estan cargados y listos para la inferencia.',
        switchingToLocal: 'Cambiando al modo local -- los modelos se precargaran automaticamente.',
        imageGenCloudOnly:
            'Nota: La generacion de imagenes solo esta disponible en modo Nube o Hibrido.',
    },
    offlineAi: {
        title: 'Cache AI Local Sin Conexion',
        description:
            'Precarga los modelos locales de texto y vision mientras estes en linea para que los diagnosticos sigan funcionando cuando la red no este disponible.',
        preload: 'Precargar Modelos Sin Conexion',
        preloading: 'Precargando...',
        ready: 'Los modelos sin conexion estan listos.',
        partial:
            'Algunos recursos del modelo estan listos, pero el calentamiento de la cache esta incompleto.',
        error: 'La precarga del modelo fallo. Intentalo de nuevo con una conexion estable.',
        idle: 'Aun no se ha ejecutado ninguna precarga de modelos sin conexion.',
        cacheState: 'Detalles de la cache: {{value}}',
        persistentStorage: 'Almacenamiento persistente: {{value}}',
        webGpuSupported: 'WebGPU esta disponible en este dispositivo.',
        webGpuUnavailable:
            'WebGPU no esta disponible, por lo que la aplicacion usara el respaldo de Transformer.js.',
        onnxBackend: 'Backend ONNX: {{value}}',
        webLlmReady: 'WebLLM esta listo como un entorno de ejecucion local de alto rendimiento.',
        webLlmFallback: 'WebLLM no esta activo; el AI local recurrira a Transformer.js.',
        readyAt: 'Ultima precarga exitosa: {{value}}',
        yes: 'concedido',
        no: 'no concedido',
        unknown: 'desconocido',
        offlineHint:
            'Conecta la aplicacion a internet para calentar la cache del modelo antes de depender del AI sin conexion.',
        forceWasm: 'Forzar Backend WASM',
        autoPreload: 'Descargar modelos al iniciar',
        preloadBlockedLocalOnly:
            'El modo solo local esta activo, por lo que las descargas de modelos estan bloqueadas. Desactivalo en Privacidad para descargar.',
        preloadFailed:
            'La descarga del modelo no se completo. Comprueba la conexion e intentalo de nuevo.',
        autoPreloadHint:
            'Descarga los modelos de IA sin conexion en segundo plano al iniciar la aplicacion. Desactivado por defecto: son varios cientos de megabytes desde el CDN de HuggingFace. Se omite automaticamente en conexiones limitadas o lentas, en navegadores que informan de la conexion.',
        forceWasmHint:
            'Anula la deteccion automatica de WebGPU y siempre usa el backend WASM. Util para depuracion.',
        enableWebGpu: 'Habilitar Aceleracion WebGPU', // machine-translated, review needed
        enableWebGpuHint:
            'Usa el GPU para la inferencia AI local cuando este disponible. Ofrece inferencia 3-8x mas rapida en dispositivos compatibles. Deshabilita para forzar el modo solo CPU.',
        webGpuTier: 'Nivel GPU: {{value}}',
        webGpuVram: 'VRAM GPU: {{value}} MB',
        webGpuVendor: 'GPU: {{value}}',
        webGpuBatteryGated:
            'WebGPU en pausa -- bateria por debajo del 15%. Conecta para rehabilitar la aceleracion GPU.',
        webGpuFeatureF16: 'shader-f16: {{value}}',
        webGpuDeviceCleanup:
            'La memoria GPU se libera automaticamente cuando la pestana esta oculta durante 30 segundos.',
        preferredModel: 'Modelo de Texto Preferido',
        modelAuto: 'Auto (Qwen2.5-1.5B)',
        modelQwen25: 'Qwen2.5-1.5B (Equilibrado)',
        modelQwen3: 'Qwen2.5-0.5B (Ligero)',
        benchPreloadTime: 'Ultima precarga: {{value}} s',
        benchInferenceSpeed: 'Velocidad de inferencia: {{value}} tok/s',
        benchNotAvailable: 'Ejecuta una precarga para ver datos de rendimiento.',
        // Selector de modelo LLM
        modelSelector: {
            title: 'Seleccion de modelo LLM',
            subtitle: 'Elige que modelo de IA local usar para la generacion de texto.',
            autoLabel: 'Auto (Recomendado)',
            autoDesc: 'Selecciona automaticamente el mejor modelo para tu dispositivo.',
            currentAuto: 'Tu dispositivo: {{model}}',
            recommended: 'Recomendado',
            downloadSize: '{{size}} MB descarga',
            largeDownload: 'Descarga grande',
            loading: 'Cargando modelo...',
            model_05B_desc:
                'Modelo ultraligero para cualquier dispositivo. Rapido pero calidad limitada.',
            model_15B_desc: 'Modelo equilibrado para GPUs de gama media. Buen soporte multilingue.',
            model_3B_desc: 'Razonamiento de alta calidad. Mejor opcion para GPUs potentes.',
            model_4B_desc: 'Fuerte razonamiento y seguimiento de instrucciones. Opcion mas grande.',
            webGpu: 'WebGPU',
        },
        // Embedding & Semantic RAG
        embeddingModelReady: 'El modelo de embedding (MiniLM) esta listo para busqueda semantica.',
        embeddingModelMissing:
            'Modelo de embedding no cargado. El RAG semantico usara busqueda por palabras clave.',
        enableSemanticRag: 'Busqueda RAG Semantica',
        enableSemanticRagHint:
            'Usa embeddings vectoriales para una recuperacion de contexto de registro de cultivo mas precisa en lugar de busqueda por palabras clave.',
        // NLP Models
        sentimentModelReady: 'El modelo de analisis de sentimiento esta listo.',
        sentimentModelMissing: 'Modelo de sentimiento no cargado.',
        summarizationModelReady: 'El modelo de resumen esta listo.',
        summarizationModelMissing: 'Modelo de resumen no cargado.',
        zeroShotTextModelReady: 'El modelo de clasificacion de consultas esta listo.',
        zeroShotTextModelMissing: 'Modelo de clasificacion de consultas no cargado.',
        enableSentiment: 'Analisis de Sentimiento del Diario',
        enableSentimentHint:
            'Analiza el tono emocional de las entradas del diario para rastrear el animo del cultivador y detectar patrones.',
        enableSummarization: 'Resumen de Texto',
        enableSummarizationHint:
            'Condensa registros de cultivo largos e historiales de chat del mentor en resumenes concisos.',
        enableQueryClassification: 'Enrutamiento Inteligente de Consultas',
        enableQueryClassificationHint:
            'Categoriza automaticamente las preguntas para mejorar la relevancia de las respuestas AI.',
        // Eco Mode
        ecoMode: 'Modo Eco',
        ecoModeHint:
            'Fuerza el backend WASM y los modelos mas pequenos para reducir el uso de CPU/GPU hasta un 70%. Ideal para dispositivos de gama baja o ahorro de bateria.',
        ecoModeForced: 'Forzar Modo Eco',
        ecoModeForcedHint:
            'Ejecutar siempre en modo eco, independientemente del estado de bateria o memoria. Anula la deteccion automatica.',
        batteryGatingToast:
            'Bateria al {{level}}% -- IA local pausada, redirigiendo a nube/heuristicas.',
        ecoAutoActivatedToast: 'Modo eco activado automaticamente por bateria baja (<25%).',
        ecoAutoDeactivatedToast:
            'Bateria recuperada -- modo eco desactivado, volviendo a modo hibrido.',
        oomPressureToast:
            'Presion de memoria ({{percent}}% heap) -- {{level}}: workers terminados para evitar fallo.',
        batteryStatusLabel: 'Bateria',
        gpuStatusAvailable: 'GPU: Disponible',
        gpuStatusGated: 'GPU: Pausada (bateria)',
        ecoStatusActive: 'Eco: Activo',
        ecoStatusInactive: 'Eco: Inactivo',
        // OPFS Model Cache
        opfsCacheTitle: 'Cache de Modelos ML (OPFS)',
        opfsAvailable: 'OPFS disponible',
        opfsUnavailable: 'OPFS no disponible -- los modelos se descargaran de nuevo en inicio frio',
        opfsCachedModels: 'Modelos en cache: {{count}}',
        opfsCacheSize: 'Tamano de cache: {{size}}',
        opfsClearCache: 'Limpiar cache de modelos',
        opfsClearCacheConfirm: 'Los modelos se descargaran de nuevo en el proximo uso.',
        persistentStorageGranted: 'Almacenamiento persistente: Concedido',
        persistentStorageDenied:
            'Almacenamiento persistente: No concedido (el navegador puede eliminar datos)',
        // Persistent Cache
        enablePersistentCache: 'Cache de Inferencia Persistente',
        enablePersistentCacheHint:
            'Almacena respuestas AI en IndexedDB para que las consultas repetidas se devuelvan al instante, incluso despues de recargar la aplicacion.',
        persistentCacheSize: 'Respuestas en cache: {{value}}',
        clearPersistentCache: 'Borrar Cache de Inferencia',
        // Telemetry
        enableTelemetry: 'Telemetria AI Local',
        enableTelemetryHint:
            'Rastrea la velocidad de inferencia, el rendimiento de tokens y el uso de modelos localmente. Ningun dato sale del dispositivo.',
        telemetryInferences: 'Total de inferencias: {{value}}',
        telemetryAvgLatency: 'Latencia promedio: {{value}} ms',
        telemetryAvgSpeed: 'Velocidad promedio: {{value}} tok/s',
        telemetryCacheHitRate: 'Tasa de aciertos de cache: {{value}}%',
        telemetrySuccessRate: 'Tasa de exito: {{value}}%',
        telemetryPeakSpeed: 'Velocidad maxima: {{value}} tok/s',
        // Advanced
        inferenceTimeout: 'Tiempo Limite de Inferencia',
        inferenceTimeoutHint:
            'Tiempo maximo en segundos para esperar una respuesta AI local individual.',
        maxCacheSize: 'Maximo de Entradas en Cache',
        maxCacheSizeHint:
            'Numero maximo de resultados de inferencia almacenados en cache en IndexedDB.',
        // Progressive Quantization
        quantizationLevel: 'Cuantizacion del Modelo',
        quantizationLevelHint:
            'Controla la precision y el tamano del modelo. Auto selecciona la mejor opcion basada en tu GPU y memoria. q4f16 usa 4-bit float16 para GPUs de gama alta, q4 usa el modelo ligero de 0.5B para amplia compatibilidad.',
        quantAuto: 'Auto (basado en VRAM)',
        quantQ4f16: 'q4f16 (Premium, 1.5B)',
        quantQ4: 'q4 (Estandar, 0.5B)',
        quantNone: 'Ninguno (Precision completa)',
        quantActiveProfile: 'Perfil activo: {{sizeTier}} {{quantLevel}} -- ~{{savings}}% de ahorro',
        // Model Status Section
        modelStatusTitle: 'Resumen del Estado de Modelos',
        modelsLoaded: '{{loaded}} de {{total}} modelos listos',
        // Health & Device
        healthStatus: 'Salud AI: {{value}}',
        deviceClass: 'Clase de dispositivo: {{value}}',
        // Language Detection
        langDetectionReady: 'El modelo de deteccion de idioma esta listo.',
        langDetectionMissing: 'Modelo de deteccion de idioma no cargado.',
        // Image Similarity
        imgSimilarityReady: 'La similitud de imagenes (caracteristicas CLIP) esta lista.',
        imgSimilarityMissing: 'Modelo de similitud de imagenes no cargado.',
        // Performance Alerts
        perfDegradedWarning:
            'El AI local se esta ejecutando lentamente ({{tokPerSec}} tok/s). Considera cerrar otras pestanas o cambiar a un modelo mas ligero.',
        perfDegradedDowngrade:
            'La velocidad de inferencia ha disminuido. Se recomienda cambiar a un modelo mas ligero.',
        perfDegradedCloseTabs:
            'La velocidad de inferencia ha disminuido. Cerrar pestanas no utilizadas puede liberar memoria GPU.',
        // Error Messages (detailed, stage-specific)
        errorModelDownload: 'Descarga del modelo fallida. Verifica tu conexion y el espacio libre.',
        errorQuotaExceeded:
            'Espacio de almacenamiento insuficiente ({{available}} MB libres, se necesitan ~{{required}} MB). Libera espacio e intentalo de nuevo.',
        errorDeviceLost: 'Conexion GPU perdida. El modelo se recargara automaticamente.',
        errorInferenceTimeout: 'La inferencia de IA ha expirado. Cambiando a analisis rapido.',
        errorNetworkRequired: 'La descarga inicial del modelo requiere una conexion a internet.',
        errorMemoryPressure: 'Memoria del dispositivo baja. Usando modo de analisis ligero.',
        errorBatteryLow:
            'Bateria por debajo del 15%. Aceleracion GPU pausada para ahorrar energia.',
        errorModelCorrupted:
            'Los datos del modelo en cache parecen danados. Descargando de nuevo...',
        // Warnings & Info
        warningFallbackActive: 'Usando analisis rapido (modo sin conexion)',
        warningMobileData:
            'Se descargaran aproximadamente {{size}} MB. Continuar con datos moviles?',
        warningMobileDataTitle: 'Descarga grande',
        warningMobileDataConfirm: 'Descargar',
        warningMobileDataCancel: 'Cancelar',
        infoUsingLocal: 'Ejecutandose localmente en tu dispositivo',
        infoUsingCloud: 'Usando IA en la nube',
        infoUsingHeuristic: 'Usando analisis rapido',
        // Download Progress Stages
        downloadStageDownloading: 'Descargando modelo...',
        downloadStageInitializing: 'Inicializando modelo...',
        downloadStageReady: 'Modelo listo',
        downloadStageFailed: 'Descarga fallida',
        downloadCancelButton: 'Cancelar descarga',
        downloadRetryButton: 'Reintentar descarga',
        // Storage Info
        storageAvailable: 'Almacenamiento disponible: {{value}} MB',
        storageInsufficient: 'Almacenamiento insuficiente para la descarga del modelo',
    },
    localAiDiag: {
        reasons: {
            active: 'WebLLM esta activo y ejecutandose en GPU.',
            'insecure-context': 'WebGPU requiere un contexto seguro (HTTPS o localhost).',
            'no-webgpu-api': 'Este navegador no soporta WebGPU.',
            'no-gpu-adapter': 'No se encontro un adaptador GPU compatible.',
            'vram-insufficient':
                'No hay suficiente memoria GPU (VRAM) para el modelo seleccionado.',
            'no-model-profile':
                'Ningun perfil de modelo coincide con las capacidades actuales del dispositivo.',
            'force-wasm-override':
                'WebGPU deshabilitado -- Forzar WASM esta habilitado en la configuracion.',
            'browser-unsupported':
                'Tu navegador no soporta las caracteristicas requeridas de WebGPU.',
            'adapter-request-timeout':
                'La solicitud del adaptador GPU expiro despues de 5 segundos.',
            'unknown-error': 'Ocurrio un error inesperado durante la inicializacion de WebGPU.',
        },
    },
    general: {
        title: 'Configuracion General',
        language: 'Idioma',
        theme: 'Tema',
        themes: {
            midnight: 'Medianoche',
            forest: 'Bosque',
            purpleHaze: 'Neblina Purpura',
            desertSky: 'Cielo del Desierto',
            roseQuartz: 'Cuarzo Rosa',
            rainbowKush: 'Rainbow Kush',
            ogKushGreen: 'OG Kush Green',
            runtzRainbow: 'Runtz Rainbow',
            lemonSkunk: 'Lemon Skunk',
        },
        fontSize: 'Tamano de Fuente',
        fontSizes: {
            sm: 'Pequeno',
            base: 'Normal',
            lg: 'Grande',
        },
        defaultView: 'Vista Predeterminada al Iniciar',
        installApp: 'Instalar Aplicacion',
        installAppDesc:
            'Instala CannaGuide 2025 en tu dispositivo para una experiencia de aplicacion nativa, incluyendo acceso sin conexion.',
        uiDensity: 'Densidad de la Interfaz',
        uiDensities: {
            comfortable: 'Comoda',
            compact: 'Compacta',
        },
        dyslexiaFont: 'Fuente para Dislexia',
        dyslexiaFontDesc: 'Usa la fuente Atkinson Hyperlegible para mejorar la legibilidad.',
        reducedMotion: 'Movimiento Reducido',
        reducedMotionDesc: 'Deshabilita o reduce animaciones y efectos basados en movimiento.',
        highContrastMode: 'Modo de Alto Contraste',
        highContrastModeDesc:
            'Aumenta el contraste y la definicion de bordes para superficies criticas de la interfaz.',
        colorblindMode: 'Modo para Daltonismo',
        colorblindModeDesc:
            'Ajusta los colores de la aplicacion para diferentes tipos de deficiencia en la vision del color.',
        colorblindModes: {
            none: 'Ninguno',
            protanopia: 'Protanopia (Ceguera al Rojo)',
            deuteranopia: 'Deuteranopia (Ceguera al Verde)',
            tritanopia: 'Tritanopia (Ceguera al Azul)',
        },
    },
    languages: {
        en: 'Ingles',
        de: 'Aleman',
        es: 'Espanol',
        fr: 'Frances',
        nl: 'Holandes',
    },
    tts: {
        title: 'Voz y Habla',
        ttsOutput: 'Salida de Voz (Texto a Voz)',
        voiceControlInput: 'Control por Voz (Entrada)',
        ttsEnabled: 'Habilitar Texto a Voz',
        ttsEnabledDesc: 'Agrega botones para leer en voz alta el contenido de la aplicacion.',
        voice: 'Voz',
        noVoices: 'No hay voces disponibles para el idioma actual.',
        rate: 'Velocidad de Habla',
        pitch: 'Tono',
        volume: 'Volumen',
        highlightSpeakingText: 'Resaltar Texto Hablado',
        highlightSpeakingTextDesc:
            'Resalta visualmente el bloque de texto que se esta leyendo actualmente.',
        testVoice: 'Probar Voz',
        testVoiceSentence: 'Esta es una prueba de la voz seleccionada.',
        voiceControl: {
            browserSpeechConsent: 'Procesamiento de voz del navegador',
            browserSpeechConsentDesc:
                'Permite que el servicio de voz del navegador procese el audio del microfono. Puedes revocar este permiso cuando quieras; el modo Solo local sigue bloqueando la voz del navegador.',
            allowBrowserSpeechConsent: 'Revisar y permitir',
            revokeBrowserSpeechConsent: 'Revocar permiso',
            enabled: 'Habilitar Control por Voz',
            enabledDesc:
                'Controla la aplicaci\u00F3n usando comandos de voz simples. Usan el reconocimiento de voz de tu navegador, que algunos navegadores procesan en l\u00EDnea; el Modo Solo Local los desactiva.',
            hotwordEnabled: 'Palabra Clave Siempre Activa',
            hotwordEnabledDesc:
                'Mantiene el microfono listo para palabras de activacion manos libres cuando el navegador lo soporta.',
            continuousListening: 'Escucha Continua',
            continuousListeningDesc:
                'Sigue escuchando despues de cada comando para encadenar multiples comandos de voz sin reactivar.',
            confirmationSound: 'Sonidos de Confirmacion',
            confirmationSoundDesc:
                'Reproduce un sonido corto cuando un comando de voz se reconoce exitosamente.',
            offlineStt: 'Reconocimiento de Voz Offline',
            offlineSttDesc:
                'Usa Whisper-Tiny (75 MB) para reconocimiento de voz en el dispositivo cuando no hay conexion. El primer uso requiere una descarga unica del modelo.',
            offlineSttStatus: 'Estado del Modelo',
            offlineSttReady: 'Listo',
            offlineSttLoading: 'Cargando...',
            offlineSttNotLoaded: 'No cargado',
            offlineSttUnavailable: 'No compatible con este navegador',
        },
        commands: {
            title: 'Referencia de Comandos',
            description:
                'Aqui hay una lista de comandos que puedes usar cuando el control por voz esta activo. Simplemente comienza con "Ir a..." o "Buscar...".',
            searchPlaceholder: 'Buscar comandos...',
            groups: {
                navigation: 'Navegacion',
                strains: 'Variedades',
                plants: 'Plantas',
            },
            goTo: 'Ir a {{view}}',
            searchFor: 'Buscar [nombre de variedad]',
            resetFilters: 'Restablecer filtros',
            showFavorites: 'Mostrar favoritos',
            waterAll: 'Regar todas las plantas',
        },
        readThis: 'Leer esta seccion en voz alta',
        play: 'Reproducir',
        pause: 'Pausar',
        next: 'Siguiente',
        stop: 'Detener',
    },
    voice: {
        wakeWord: {
            title: 'Motor de Palabra Clave',
            engine: 'Motor de Palabra Clave',
            engineDesc: 'Elige el motor que escucha la palabra de activacion.',
            regex: 'Regex (integrado)',
            porcupine: 'Porcupine (WASM)',
            accessKey: 'Clave de Acceso Porcupine',
            accessKeyDesc: 'Tu clave de acceso Picovoice. Se almacena cifrada localmente.',
            accessKeyPlaceholder: 'Introduce la clave de acceso...',
            keyword: 'Palabra de Activacion',
        },
        cloudTts: {
            title: 'TTS en la Nube (opcional)',
            enabled: 'Activar TTS en la Nube',
            enabledDesc: 'Usa un proveedor de voz en la nube para mayor calidad de voz.',
            provider: 'Proveedor',
            apiKey: 'Clave API',
            apiKeyDesc:
                'Tu clave API del proveedor. Cifrada localmente, nunca se envia a nuestros servidores.',
            apiKeyPlaceholder: 'Introduce la clave API...',
            privacyNote:
                'Tu clave API se cifra localmente. No se envian datos a nuestros servidores.',
        },
        advanced: {
            title: 'Opciones de Voz Avanzadas',
            workerEnabled: 'Worker de Voz (segundo plano)',
            workerEnabledDesc:
                'Procesa comandos de voz en un worker en segundo plano. Activa forma de onda dinamica y UI mas fluida.',
            analyticsEnabled: 'Analiticas de Voz (opt-in)',
            analyticsEnabledDesc:
                'Recopila estadisticas de uso anonimas. No se almacenan transcripciones ni datos personales.',
            refreshStats: 'Actualizar',
            export: 'Exportar',
            clear: 'Borrar',
            totalCommands: 'Comandos Totales',
            successRate: 'Tasa de Exito',
            avgLatency: 'Latencia Prom.',
            hotwordCount: 'Detecciones de Hotword',
        },
    },
    strains: {
        title: 'Configuracion de Vista de Variedades',
        defaultSort: 'Orden Predeterminado',
        defaultViewMode: 'Modo de Vista Predeterminado',
        strainsPerPage: 'Elementos por Pagina',
        viewModes: {
            list: 'Lista',
            grid: 'Cuadricula',
        },
        visibleColumns: 'Columnas Visibles (Vista de Lista)',
        visibleColumnsDesc: 'Elige que columnas de datos mostrar en la vista de lista.',
        columns: {
            type: 'Tipo',
            thc: 'THC',
            cbd: 'CBD',
            floweringTime: 'Tiempo de Floracion',
        },
        sortKeys: {
            name: 'Nombre',
            thc: 'THC',
            cbd: 'CBD',
            floweringTime: 'Tiempo de Floracion',
            difficulty: 'Dificultad',
            type: 'Tipo',
            yield: 'Rendimiento',
            height: 'Altura',
        },
        sortDirections: {
            asc: 'Ascendente',
            desc: 'Descendente',
        },
        defaults: {
            title: 'Valores Predeterminados y Comportamiento',
            prioritizeTitle: 'Priorizar Mis Variedades y Favoritos',
            prioritizeDesc:
                'Siempre muestra tus variedades personalizadas y favoritas en la parte superior de la lista.',
            sortDirection: 'Direccion de Ordenamiento',
        },
        listView: {
            title: 'Personalizacion de Vista de Lista',
            description: 'Personaliza las columnas mostradas en la vista de lista.',
        },
        advanced: {
            title: 'Funciones Avanzadas',
            genealogyLayout: 'Diseno de Genealogia Predeterminado',
            genealogyDepth: 'Profundidad Inicial de Genealogia Predeterminada',
            aiTipsExperience: 'Nivel de Experiencia Predeterminado para Consejos AI',
            aiTipsFocus: 'Enfoque Predeterminado para Consejos AI',
        },
    },
    plants: {
        title: 'Plantas y Simulacion',
        realtimeEngine: 'Motor en Tiempo Real',
        behavior: 'Comportamiento de Simulacion',
        calibration: 'Calibracion Ambiental',
        physics: 'Fisica Avanzada de Simulacion (Experto)',
        showArchived: 'Mostrar Cultivos Completados',
        showArchivedDesc: 'Muestra plantas terminadas/cosechadas en el panel de control.',
        archivedHiddenTitle: 'Cultivo archivado oculto',
        archivedHiddenDesc:
            'Esta ranura contiene un cultivo terminado que actualmente esta oculto para un panel de control en vivo mas limpio.',
        inspectArchived: 'Inspeccionar cultivo archivado',
        autoGenerateTasks: 'Auto-Generar Tareas',
        autoGenerateTasksDesc: 'Crea automaticamente tareas para acciones como el riego.',
        realtimeSimulation: 'Simulacion en Tiempo Real',
        realtimeSimulationDesc:
            'La simulacion de la planta continua ejecutandose en segundo plano.',
        autoJournaling: 'Registro Automatico en Diario',
        logStageChanges: 'Registrar cambios de etapa',
        logProblems: 'Registrar problemas',
        logTasks: 'Registrar tareas',
        simulationProfile: 'Perfil de Simulacion',
        simulationProfileDesc:
            'Aplica un conjunto documentado de curvas de respuesta para estres ambiental, volatilidad de nutrientes, presion de plagas y precision post-cosecha manteniendo la linea temporal estrictamente en tiempo real.',
        simulationProfiles: {
            beginner: 'Principiante',
            intermediate: 'Intermedio',
            expert: 'Experto',
        },
        pestPressure: 'Presion de Plagas',
        pestPressureDesc:
            'Alimenta una curva de presion de plagas no lineal. Los valores bajos son indulgentes; los valores altos escalan la probabilidad de brote mucho mas rapido.',
        nutrientSensitivity: 'Sensibilidad a Nutrientes',
        nutrientSensitivityDesc:
            'Que tan fuertemente reacciona la planta a desequilibrios de nutrientes.',
        environmentalStability: 'Estabilidad Ambiental',
        environmentalStabilityDesc:
            'Impulsa una curva de inestabilidad deterministica para la variacion diaria de temperatura y humedad. Los valores mas bajos amplifican las oscilaciones bruscamente en lugar de linealmente.',
        leafTemperatureOffset: 'Compensacion de Temperatura de la Hoja (C)',
        leafTemperatureOffsetDesc:
            'Simula cuanto mas fria (negativo) o caliente (positivo) estan las hojas que el aire ambiente. Impacta directamente el calculo de VPD.',
        lightExtinctionCoefficient: 'Penetracion de Luz (valor-k)',
        lightExtinctionCoefficientDesc:
            'Controla que tan bien penetra la luz en el dosel. Un valor mas bajo significa mejor penetracion. Afecta la fotosintesis de las hojas inferiores.',
        nutrientConversionEfficiency: 'Eficiencia de Conversion de Nutrientes',
        nutrientConversionEfficiencyDesc:
            'Que tan eficientemente la planta convierte los nutrientes absorbidos en biomasa. Un valor mas alto significa mas crecimiento con la misma cantidad de nutrientes.',
        stomataSensitivity: 'Sensibilidad Estomatica',
        stomataSensitivityDesc:
            'Controla que tan rapido la planta cierra sus estomas en condiciones de VPD alto para conservar agua. Un valor mas alto significa mayor tolerancia a la sequia.',
        altitudeM: 'Altitud del Cultivo',
        altitudeMDesc:
            'Aplica correccion barometrica de VPD basada en la elevacion de tu sala de cultivo sobre el nivel del mar.',
        growTech2026: 'Tecnologias de Cultivo 2026', // machine-translated, review needed
        dynamicLighting: 'Iluminacion Dinamica',
        dynamicLightingDesc:
            'Habilita la iluminacion adaptativa al espectro que ajusta automaticamente la salida LED (azul para veg, rojo para floracion) segun la fase de crecimiento y el VPD.',
        enableAeroponics: 'Modo Aeroponia',
        enableAeroponicsDesc:
            'Activa los parametros de simulacion especificos de aeroponia: absorcion rapida de nutrientes, modelo de uso de agua reducido y temporizado de ciclo de niebla.',
        co2Enrichment: 'Simulacion de Enriquecimiento de CO2',
        co2EnrichmentDesc:
            'Habilita los efectos de enriquecimiento de CO2 en el motor de simulacion. Establece ppm objetivo para calculos de rendimiento.',
        co2TargetPpm: 'Objetivo CO2 (ppm)',
        smartFertigationAlerts: 'Alertas de Fertirriego Inteligente',
        smartFertigationAlertsDesc:
            'Recibe alertas automatizadas cuando el pH o CE se desvia fuera de los rangos optimos basados en datos de sensores en tiempo real.',
    },
    notifications: {
        title: 'Notificaciones',
        enableAll: 'Habilitar Todas las Notificaciones',
        enableAllDesc:
            'Interruptor principal para alertas de cultivo del navegador y service worker.',
        browserBlocked:
            'Las notificaciones del navegador est\u00e1n bloqueadas. Permite las notificaciones en la configuraci\u00f3n de tu navegador para recibir alertas de cultivo.',
        browserUnsupported: 'Este navegador no soporta notificaciones push.',
        permissionNotGranted:
            'No se concedi\u00f3 el permiso para las notificaciones. Seguir\u00e1n desactivadas.',
        permissionRequestFailed:
            'No se pudo solicitar el permiso para las notificaciones. Seguir\u00e1n desactivadas. Int\u00e9ntalo de nuevo.',
        stageChange: 'Cambio de Etapa',
        problemDetected: 'Problema Detectado',
        harvestReady: 'Cosecha Lista',
        newTask: 'Nueva Tarea',
        lowWaterWarning: 'Advertencia de Agua Baja',
        phDriftWarning: 'Advertencia de Desviacion de pH',
        quietHours: 'Horas de Silencio',
        enableQuietHours: 'Habilitar Horas de Silencio',
        quietHoursDesc: 'Las notificaciones se silenciaran durante este periodo.',
        quietHoursStart: 'Inicio de Horas de Silencio',
        quietHoursEnd: 'Fin de Horas de Silencio',
    },
    defaults: {
        title: 'Valores Predeterminados',
        growSetup: 'Configuracion de Cultivo Predeterminada',
        export: 'Formato de Exportacion Predeterminado',
        journalNotesTitle: 'Notas de Diario Predeterminadas',
        wateringNoteLabel: 'Nota para Riego',
        feedingNoteLabel: 'Nota para Alimentacion',
    },
    data: {
        title: 'Gestion de Datos',
        storageInsights: 'Informacion de Almacenamiento',
        dbStore: {
            title: 'Detalles del almacen IndexedDB',
            loading: 'Cargando datos del almacen...',
            empty: 'Informacion del almacen no disponible.',
        },
        offlineQueue: {
            title: 'Cola de acciones sin conexion',
            description:
                'Las acciones guardadas sin conexion se reproducen localmente al volver en linea. Separado de la sincronizacion Gist en la nube.',
            loading: 'Cargando cola...',
            count: '{{count}} accion(es) guardada(s)',
            refresh: 'Actualizar',
            retrySync: 'Reintentar sincronizacion',
            syncing: 'Solicitando sincronizacion...',
            syncRequested:
                'Sincronizacion en segundo plano solicitada. Las acciones en cola se reproduciran pronto.',
            syncUnavailable:
                'La sincronizacion en segundo plano no esta disponible en este navegador. Las acciones se reproducen cuando la app vuelve a estar en linea.',
            clear: 'Vaciar cola',
            clearConfirmTitle: 'Vaciar cola sin conexion?',
            clearConfirmText:
                'Eliminar todas las acciones offline en cola? Los cambios no sincronizados que dependan de la cola pueden no reproducirse.',
            clearConfirmButton: 'Vaciar cola',
            clearSuccess: 'Cola de acciones offline vaciada.',
            clearError: 'No se pudo vaciar la cola offline.',
            actionJournal: 'Entrada de diario',
            blocked: 'No se puede reproducir; se conserva para revisión',
        },
        crdtDocSize: 'Documento CRDT',
        crdtFallback: 'Sincronizacion CRDT en modo alternativo (LWW). Fusion offline desactivada.',
        crdtSizeWarning:
            'El documento CRDT supera 1 MB. Considere ejecutar limpieza de almacenamiento.',
        backupAndRestore: 'Copia de Seguridad y Restauracion',
        dangerZone: 'Zona de Peligro',
        importData: 'Importar Datos',
        importDataDesc:
            'Restaura una copia de seguridad de la aplicacion desde un archivo JSON. Esto sobrescribira todos los datos actuales.',
        importConfirmTitle: 'Confirmar Importacion',
        importConfirmText:
            'Estas seguro? Todos tus datos actuales seran reemplazados por el contenido del archivo seleccionado. Esta accion no se puede deshacer.',
        importConfirmButton: 'Importar y Sobrescribir',
        importSuccess: 'Datos importados exitosamente. La aplicacion se recargara ahora.',
        importError:
            'La importacion fallo. Por favor asegurate de que sea un archivo de copia de seguridad valido.',
        importNewerVersion:
            'Esta copia de seguridad se cre\u00F3 con una versi\u00F3n m\u00E1s reciente de CannaGuide. Recarga la aplicaci\u00F3n para obtener la versi\u00F3n m\u00E1s reciente y vuelve a importar la copia. No se ha cambiado nada.',
        setAside: {
            title: 'Datos guardados apartados',
            description:
                'CannaGuide no pudo cargar estos datos guardados, as\u00ED que guard\u00F3 una copia en lugar de borrarlos. Descarga la copia para conservarla; la descarga no incluye el PIN de la aplicaci\u00F3n ni la clave de sincronizaci\u00F3n, as\u00ED que guarda tambi\u00E9n la clave de sincronizaci\u00F3n en otro lugar. Restaurar reemplaza tus datos actuales por ella y solo funciona si esta versi\u00F3n puede leerla.',
            download: 'Descargar copia',
            restore: 'Restaurar',
        },
        restoreBlocked:
            'La restauracion de datos esta bloqueada temporalmente por una operacion de recuperacion segura.',
        resetError:
            'No se pudo completar el restablecimiento. Tus datos guardados no se modificaron.',
        sliceResetError:
            'No se pudo restablecer esta seccion de datos. Tus datos guardados no se modificaron.',
        growExportTitle: 'Copia de Seguridad por Cultivo',
        growExportDesc: 'Exportar "{{name}}" con {{count}} plantas como archivo JSON portable.',
        exportGrow: 'Exportar este Cultivo',
        importGrow: 'Importar Cultivo',
        growImportDesc: 'Importar un archivo de cultivo exportado previamente (formato v2.0).',
        growImportSuccess: 'Cultivo "{{name}}" importado exitosamente.',
        growImportError:
            'Importacion fallida. Asegurate de que sea un archivo de exportacion de cultivo valido (v2.0).',
        growImportLimit:
            'Importaci\u00F3n rechazada: ya tienes el m\u00E1ximo de {{max}} cultivos. Elimina primero un cultivo.',
        growImportAlreadyPresent:
            'Importaci\u00F3n rechazada: las plantas de este archivo ya est\u00E1n en la app.',
        growImportPlantLimit:
            'Importaci\u00F3n rechazada: no hay suficientes espacios libres para las plantas de este archivo. Solo se pueden cultivar como m\u00E1ximo tres plantas a la vez.',
        totalUsage: 'Uso Total',
        lastBackup: 'Ultima Copia de Seguridad',
        noBackup: 'Aun no se ha creado ninguna copia de seguridad',
        autoBackup: 'Copia de Seguridad Automatica',
        persistenceTitle: 'Persistencia y Capturas',
        persistenceInterval: 'Cadencia de guardado',
        backupOptions: {
            off: 'Desactivado',
            daily: 'Diario',
            weekly: 'Semanal',
        },
        persistenceOptions: {
            fast: 'Rapido (0.5s)',
            balanced: 'Equilibrado (1.5s)',
            batterySaver: 'Ahorro de Bateria (5s)',
        },
        localOnlyBadge: 'Solo Local',
        localOnlyDesc: 'Todos tus datos viven en este dispositivo. No se necesita cuenta -- nunca.',
        sync: {
            title: 'Sincronizacion en la Nube con Un Toque',
            description:
                'Respalda y restaura todo el estado de tu aplicacion via GitHub Gist anonimo. No se requiere cuenta ni registro.',
            unavailableDescription:
                'La sincronizacion en la nube no esta disponible temporalmente.',
            pushButton: 'Enviar a la Nube',
            pullButton: 'Obtener de la Nube',
            pushSuccess: 'Todos los datos sincronizados al Gist exitosamente.',
            pullSuccess: 'Datos restaurados desde el Gist. La aplicacion se recargara.',
            pushFailed: 'El envio de sincronizacion fallo (HTTP {{status}}).',
            pullFailed: 'La obtencion de sincronizacion fallo (HTTP {{status}}).',
            noSyncFile: 'No se encontraron datos de sincronizacion de CannaGuide en este Gist.',
            invalidPayload:
                'Los datos del Gist estan corruptos o no son una copia de seguridad valida de CannaGuide.',
            invalidGistUrl: 'URL o ID de Gist invalido.',
            lastSynced: 'Ultima sincronizacion',
            never: 'Nunca',
            gistIdLabel: 'ID del Gist',
            gistIdPlaceholder: 'Pega la URL o ID del Gist para restaurar',
            enableSync: 'Habilitar Sincronizacion en la Nube',
            disableSync: 'Deshabilitar Sincronizacion en la Nube',
            enabled: 'Habilitado',
            disabled: 'Deshabilitado',
            confirmPull:
                'Esto sobrescribira TODOS los datos actuales con la copia de seguridad del Gist. Continuar?',
            confirmPullTitle: 'Restaurar desde la Nube?',
            syncing: 'Sincronizando...',
            connected: 'Conectado al Gist',
            blockedByLocalOnly:
                'La sincronizacion en la nube esta deshabilitada mientras el Modo Solo Local esta activo. Deshabilita el Modo Solo Local en Privacidad y Seguridad para usar la sincronizacion en la nube.',
            temporarilyUnavailable:
                'Encontramos un error que haria fallar cada sincronizacion de inmediato, asi que esta funcion esta desactivada hasta que se solucione. Mientras tanto, no se envian datos de sincronizacion a GitHub.',
            gistSecurityWarning:
                'Tus datos se almacenan en un GitHub Gist no listado. Aunque cifrado, la URL del Gist es publicamente accesible si se conoce. Habilita E2EE para proteccion.', // machine-translated, review needed
            encryptionKeyRequired:
                'Esta copia de seguridad esta cifrada. Por favor proporciona la clave de cifrado para restaurarla.',
            e2ee: {
                title: 'Cifrado de Extremo a Extremo',
                description:
                    'Cifra tu copia de seguridad antes de subirla. Sin la clave, los datos de tu Gist son ilegibles -- incluso para GitHub.',
                active: 'E2EE activo -- las copias de seguridad estan cifradas',
                generateKey: 'Generar Clave de Cifrado',
                keyGenerated:
                    'Clave de cifrado generada. Guardala de forma segura -- la necesitas para restaurar copias de seguridad en otros dispositivos.',
                showKey: 'Mostrar Clave',
                hideKey: 'Ocultar Clave',
                copyKey: 'Copiar Clave',
                keyCopied: 'Clave de cifrado copiada al portapapeles.',
            },
            conflictTitle: 'Conflicto de sincronizacion detectado',
            conflictDescription:
                'Tus datos locales y la version en la nube tienen cambios divergentes. Elige como resolver:',
            localChanges: 'Solo local',
            remoteChanges: 'Solo remoto',
            conflictingItems: 'En conflicto',
            merge: 'Fusion inteligente',
            keepLocal: 'Mantener local',
            useCloud: 'Usar nube',
            viewDetails: 'Ver detalles',
            pendingSync: 'Sincronizacion pendiente -- se reintentara cuando haya conexion...',
            synced: 'Sincronizado a las {{time}}',
            syncError: 'Sincronizacion fallida',
            statusIdle: 'No sincronizado',
            keepLocalConfirm:
                'Esto descartara todos los cambios remotos y subira tu estado local a la nube. No se puede deshacer.',
            useCloudConfirm:
                'Esto descartara todos los cambios locales y reemplazara tus datos con la version de la nube. No se puede deshacer.',
            migrating:
                'Migrando formato de sincronizacion antiguo -- la aplicacion se recargara...',
        },
        replayOnboarding: 'Mostrar Tutorial de Nuevo',
        replayOnboardingConfirm:
            'Esto mostrara el tutorial de bienvenida en el proximo inicio de la aplicacion. Continuar?',
        replayOnboardingSuccess: 'El tutorial se mostrara en el proximo inicio.',
        resetPlants: 'Restablecer Plantas',
        resetPlantsConfirm:
            'Estas seguro de que quieres eliminar todas tus plantas actuales? Esta accion no se puede deshacer.',
        resetPlantsSuccess: 'Todas las plantas han sido restablecidas.',
        resetAll: 'Restablecer Todos los Datos de la Aplicacion',
        resetAllConfirm:
            'ADVERTENCIA: Esto eliminara permanentemente todas tus plantas, configuracion, favoritos y variedades personalizadas. Estas absolutamente seguro?',
        resetAllConfirmInput: "Para confirmar, por favor escribe '{{phrase}}'.",
        resetAllConfirmPhrase: 'eliminar todos los datos',
        resetAllSuccess:
            'Todos los datos de la aplicacion han sido restablecidos. La aplicacion se recargara ahora.',
        exportAll: 'Exportar Todos los Datos',
        exportAsJson: 'Exportar como JSON',
        exportAsXml: 'Exportar como XML',
        exportConfirm:
            'Estas seguro de que quieres exportar todos los datos de tu aplicacion como copia de seguridad?',
        exportSuccess: 'Todos los datos exportados exitosamente!',
        exportError: 'La exportacion fallo.',
        clearArchives: 'Borrar Archivos AI',
        clearArchivesDesc: 'Elimina todas las respuestas guardadas del Mentor y Asesor AI.',
        clearArchivesConfirm:
            'Estas seguro de que quieres eliminar todas tus respuestas AI guardadas?',
        clearArchivesSuccess: 'Todos los archivos AI han sido borrados.',
        clearArchivesError:
            'Una copia anterior de tus datos aún contiene las respuestas de la IA. Vuelve a borrar los archivos.',
        runCleanup: 'Ejecutar Limpieza de Almacenamiento Ahora',
        runCleanupDesc:
            'Archiva automaticamente registros de cultivo antiguos y elimina fotos antiguas que ninguna entrada del diario usa para liberar espacio. Las fotos de tu diario se conservan.',
        cleanupRunning: 'Limpiando almacenamiento...',
        cleanupSuccess:
            'Limpieza de almacenamiento completada. Se eliminaron {{count}} fotos sin usar y se archivaron registros mas antiguos.',
        cleanupError: 'La limpieza de almacenamiento fallo. Por favor intentalo de nuevo.',
        storageWarningTitle: 'El almacenamiento se esta llenando.',
        storageWarningBody: 'Considera ejecutar la limpieza pronto para evitar fallos al guardar.',
        storageCriticalTitle: 'Almacenamiento criticamente lleno.',
        storageCriticalBody:
            'Ejecuta la limpieza ahora para reducir el riesgo de errores de cuota de IndexedDB.',
        storageCalculating: 'Calculando almacenamiento...',
        storageUnavailable: 'Informacion de almacenamiento no disponible.',
        storageUsage: 'Uso de Almacenamiento',
        storageBreakdown: {
            plants: 'Datos de Plantas y Diarios',
            images: 'Fotos Guardadas',
            archives: 'Archivos AI',
            customStrains: 'Variedades Personalizadas',
            savedItems: 'Elementos Guardados',
        },
        sliceReset: {
            title: 'Restablecer Secciones Individuales',
            desc: 'Restablece una seccion de datos individual a sus valores de fabrica sin afectar otros datos.',
            confirmTitle: 'Restablecer "{{slice}}"?',
            confirmText:
                'Esto eliminara permanentemente todos los datos en la seccion "{{slice}}" y recargara la aplicacion. Esto no se puede deshacer.',
            confirmButton: 'Restablecer y Recargar',
            slices: {
                simulation: 'Plantas y Simulacion',
                genealogy: 'Cache de Genealogia',
                sandbox: 'Experimentos del Sandbox',
                favorites: 'Favoritos',
                notes: 'Notas de Variedades',
                archives: 'Archivos AI',
                savedItems: 'Elementos Guardados',
                knowledge: 'Progreso de Conocimiento',
                breeding: 'Datos de Cruce',
                userStrains: 'Variedades Personalizadas',
            },
        },
        gdprTitle: 'Privacidad (GDPR/DSGVO)',
        gdprExport: 'Exportar Todos los Datos Personales',
        gdprExportDesc: 'Descarga una copia completa de todos los datos (Art. 20 GDPR).',
        gdprExportError:
            'No se pudieron leer todos los datos guardados, asi que no se creo ninguna exportacion; tus datos no han cambiado. Cierra otras pestanas de CannaGuide o reinicia la app e intentalo de nuevo.',
        gdprErase: 'Borrar Todos los Datos',
        gdprEraseDesc:
            'Elimina permanentemente TODOS los datos de este dispositivo (Art. 17 GDPR). Esto no se puede deshacer.',
        gdprEraseWarning:
            'Esto eliminara permanentemente TODAS las bases de datos, almacenamiento local, caches y service workers. Escribe DELETE ALL para confirmar.',
        gdprEraseConfirmPlaceholder: 'DELETE ALL',
        gdprSelectiveTitle: 'Eliminacion Selectiva de Bases de Datos',
        gdprSelectiveDesc:
            'Eliminar bases de datos individuales en lugar de todos los datos a la vez (Art. 17 GDPR eliminacion parcial).',
        gdprSelectiveDelete: 'Eliminar',
        gdprSelectiveConfirm:
            'Esta seguro de que desea eliminar la base de datos "{{name}}"? Esto no se puede deshacer.',
        gdprSelectiveSuccess: 'Base de datos "{{name}}" eliminada con exito.',
        gdprSelectiveError: 'Error al eliminar la base de datos "{{name}}".',
    },
    privacy: {
        title: 'Privacidad y Seguridad',
        localOnlyMode: 'Modo Solo Local',
        localOnlyModeDesc:
            'Mantiene tus datos en este dispositivo y en tu red local. Mientras est\u00E1 activo, CannaGuide no env\u00EDa informes de errores ni solicitudes a la IA en la nube o a la s\u00EDntesis de voz en la nube, omite las consultas de variedades en l\u00EDnea y el uso compartido con la comunidad, conecta los sensores MQTT solo a brokers de tu red local, desactiva los comandos de voz y el dictado, porque el reconocimiento de voz del navegador puede procesar el audio en l\u00EDnea, y no descarga modelos de IA local: los que ya est\u00E1n en este dispositivo siguen funcionando. Esto incluye el modelo de chat (WebLLM). El generador de im\u00E1genes no se inicia en este modo. Si hay una descarga en curso al activarlo, se detiene, pero un archivo ya iniciado a\u00FAn puede llegar.',
        localOnlyModeActive:
            'El Modo Solo Local est\u00E1 activo. Los informes de errores, la IA en la nube, la s\u00EDntesis de voz en la nube, las consultas de variedades en l\u00EDnea, el uso compartido con la comunidad, los comandos de voz, el dictado y las nuevas descargas de modelos de IA local est\u00E1n desactivados, y MQTT se limita a tu red local. El generador de im\u00E1genes no se inicia en este modo. Desact\u00EDvalo para recuperar las funciones en la nube.',
        requirePin: 'Requerir PIN al Iniciar',
        requirePinDesc: 'Protege tu aplicacion con un PIN de 4 digitos.',
        setPin: 'Establecer/Cambiar PIN',
        setPinDesc: 'Almacena un PIN local de 4 digitos para proteccion al iniciar la aplicacion.',
        pinPlaceholder: 'Ingresa 4 digitos',
        savePin: 'Guardar PIN',
        clearPin: 'Eliminar PIN',
        clearAiHistory: 'Borrar Historial AI al Salir',
        clearAiHistoryDesc:
            'Borra las respuestas guardadas del Mentor IA, del Asesor y de la IA local la próxima vez que se abra la app.',
        unlockTitle: 'Desbloquear CannaGuide',
        unlockDesc: 'Ingresa tu PIN de 4 digitos para continuar.',
        unlockFailed: 'PIN incorrecto. Intentalo de nuevo.',
        unlockButton: 'Desbloquear',
    },
    about: {
        title: 'Acerca de la Aplicaci\u00F3n',
        projectInfo: 'Informacion del Proyecto y README',
        version: 'Version',
        update: {
            title: 'Actualizaciones de la app',
            check: 'Buscar actualizaciones',
            checking: 'Buscando actualizaciones...',
            upToDate: 'Tienes la versi\u00F3n m\u00E1s reciente.',
            available: 'La versi\u00F3n {{version}} est\u00E1 disponible.',
            notes: 'Notas de la versi\u00F3n',
            download: 'Descargar actualizaci\u00F3n',
            downloading: 'Descargando y verificando... {{percent}} %',
            downloadingUnknown: 'Descargando y verificando...',
            ready: 'La versi\u00F3n {{version}} est\u00E1 descargada y su firma verificada. Al instalarla se guardan tus \u00FAltimos cambios, se reemplaza la app y se reinicia.',
            install: 'Instalar y reiniciar',
            cancel: 'Cancelar descarga',
            cancelled: 'La solicitud de actualizaci\u00F3n se detuvo.',
            offline:
                'Est\u00E1s sin conexi\u00F3n. Con\u00E9ctate a internet para buscar actualizaciones.',
            installing: 'Guardando tus datos e instalando...',
            error: 'La actualizaci\u00F3n fall\u00F3: {{message}}',
            notSaved:
                'No se pudieron guardar tus \u00FAltimos cambios, as\u00ED que la actualizaci\u00F3n no se instal\u00F3. Int\u00E9ntalo de nuevo.',
            localOnly:
                'El Modo Solo Local est\u00E1 activo, as\u00ED que la app no contacta con el servidor de actualizaciones.',
            notification:
                'CannaGuide {{version}} est\u00E1 disponible. Inst\u00E1lala desde Ajustes > Acerca de la Aplicaci\u00F3n.',
        },
        whatsNew: {
            title: 'Novedades en v1.12',
            items: {
                ai: 'Claves Gemini: Se aceptan las claves nuevas que empiezan por "AQ.". Las claves guardadas ya no se borran a los 90 días, y una clave Gemini nueva solo sustituye a la anterior tras superar una prueba.',
                watering:
                    'Riego: "Regar Todas las Plantas" pregunta antes de escribir, desde la paleta de comandos, por voz y en el panel.',
                localAi:
                    'IA local: Si un modelo del dispositivo no puede ejecutarse, recibes una respuesta marcada como basada en reglas en lugar de un error.',
                privacy:
                    'Privacidad: El diagnóstico por foto y las imágenes de variedades piden tu consentimiento antes de enviar datos a Google, y el micrófono ya no se abre mientras la app habla.',
                data: 'Tus datos: El banco de semillas muestra la fecha elegida, las exportaciones PDF con tablas vuelven a funcionar y la app de escritorio ofrece recuperación en vez de arrancar vacía cuando no puede abrir tus datos.',
            },
        },
        techStack: {
            title: 'Pila Tecnologica',
            geminiLabel: 'IA:',
            gemini: 'Proveedores en la nube opcionales con tu propia clave (Google Gemini, OpenAI, xAI, Anthropic); de ellos, solo Gemini hace el diagnóstico por foto y las imágenes de variedades. Los modelos del dispositivo y las reglas integradas funcionan sin clave.',
            react: 'React 19 + TypeScript (estricto), Redux Toolkit, Zustand, RTK Query, 9 temas de cannabis.',
            indexedDb: 'Doble persistencia en IndexedDB para un uso offline-first.',
            webWorkersLabel: 'Web Workers:',
            webWorkers:
                'El trabajo pesado, como la simulación de plantas, la genealogía, la inferencia de IA y el análisis de imágenes, se ejecuta en Web Workers tras un bus de mensajes tipado.',
        },
        credits: {
            title: 'Agradecimientos y Enlaces',
            phosphorLabel: 'Phosphor Icons:',
            phosphor: 'Iconos proporcionados por Phosphor Icons.',
            dataProvidersLabel: 'Proveedores de Datos:',
            strainProviders:
                'El catalogo incluido es local. El enriquecimiento en linea esta desactivado en esta version. Kushy sigue siendo un conjunto estatico sin red.', // machine-translated, review needed
            webLlmOnnxLabel: 'WebLLM / ONNX:',
            corsProxiesLabel: 'Proxies CORS:',
            corsProxies:
                'Esta version no reenvia busquedas de variedades a traves de proxies CORS de terceros.',
            transformersJs:
                'NLP e incrustaciones en el dispositivo via Transformers.js (Xenova/Hugging Face).',
            webLlm: 'Inferencia LLM local via WebLLM (MLC AI).',
            onnx: 'Runtime ML por ONNX Runtime Web.',
            radixUi: 'Primitivas de UI accesibles por Radix UI.',
            recharts: 'Visualizaciones de graficos por Recharts y D3.js.',
            tailwind: 'Estilos utility-first por Tailwind CSS.',
            vite: 'Herramientas de build por Vite y TurboRepo.',
        },
        githubLinkText: 'Ver Proyecto en GitHub',
        devJourney: {
            title: 'Trayectoria de Desarrollo',
            content:
                'CannaGuide crece paso a paso con desarrollo asistido por IA. El primer prototipo se creó en Google AI Studio y se exportó a GitHub. Desde entonces el desarrollo continúa allí, con asistentes de IA para el código y el asesoramiento. La aplicación web se publica en GitHub Pages, Vercel y Cloudflare Pages; las versiones de escritorio están en GitHub Releases.',
        },
        disclaimer: {
            title: 'Aviso Legal',
            content:
                'Toda la informacion en esta aplicacion es solo para fines educativos y de entretenimiento. El cultivo de cannabis esta sujeto a regulaciones legales estrictas. Por favor informate sobre las leyes de tu region y actua siempre de manera responsable y conforme a la ley.',
        },
        readmeContent: {
            header: `
          <h1>CannaGuide 2025 (Espanol)</h1>
          <p><strong>El Companero Definitivo de Cultivo de Cannabis Potenciado por AI</strong></p>
          <p>CannaGuide 2025 es tu copiloto digital definitivo potenciado por AI para todo el ciclo de vida del cultivo de cannabis. Disenado tanto para entusiastas novatos como para cultivadores expertos, esta <strong>Aplicacion Web Progresiva (PWA)</strong> de ultima generacion te guia desde la seleccion de semillas hasta una cosecha perfectamente curada.</p>
        `,
            philosophyTitle: 'Filosofia del Proyecto',
            philosophyContent: `
            <blockquote><strong>Offline First</strong>: Tu jardín no se detiene cuando falla internet. La app es <strong>offline-first</strong>: solo la IA en la nube, el reconocimiento de voz de algunos navegadores y la primera descarga de modelos necesitan conexión.</blockquote>
            <blockquote><strong>El rendimiento importa</strong>: La interfaz se mantiene fluida. El trabajo pesado, como la simulación de varias plantas, va a <strong>Web Workers</strong>.</blockquote>
            <blockquote><strong>Soberanía de datos</strong>: Tus datos se guardan en tu dispositivo; no hay servidor de CannaGuide. Puedes <strong>exportar una copia de seguridad</strong> y restaurarla.</blockquote>
            <blockquote><strong>IA como copiloto</strong>: La IA es opcional. Usa tu propia clave de Gemini, OpenAI, xAI o Anthropic, o quédate con los modelos del dispositivo y las reglas integradas.</blockquote>
        `,
            featuresTitle: 'Funciones Principales',
            featuresContent: `
            <h4>1. La sala de cultivo (<code>Plantas</code>)</h4>
            <ul>
                <li><strong>Simulación</strong>: Crecimiento simulado en torno al <strong>VPD (déficit de presión de vapor)</strong>.</li>
                <li><strong>Diagnóstico por foto</strong>: Sube una foto para un diagnóstico con IA. Usa Google Gemini o un análisis más simple en el dispositivo.</li>
                <li><strong>Diario</strong>: Cada acción en un diario filtrable por planta.</li>
            </ul>
            <h4>2. La enciclopedia de variedades (<code>Variedades</code>)</h4>
            <ul>
                <li><strong>Biblioteca</strong>: Detalles de <strong>776 variedades de cannabis</strong>.</li>
                <li><strong>Árbol genealógico</strong>: Consulta el linaje de una variedad.</li>
                <li><strong>Laboratorio de cruces</strong>: Cruza las semillas recogidas para crear nuevos híbridos.</li>
                <li><strong>Consejos de cultivo con IA</strong>: Recomendaciones para una variedad.</li>
            </ul>
            <h4>3. El taller (<code>Equipo</code>)</h4>
            <ul>
                <li><strong>Configurador</strong>: Una lista de equipo con IA, o con reglas integradas sin conexión.</li>
                <li><strong>Calculadoras</strong>: Herramientas de luz, ventilación, nutrientes y más.</li>
            </ul>
            <h4>4. La biblioteca (<code>Conocimiento</code>)</h4>
            <ul>
                <li><strong>Mentor IA</strong>: Pregunta sobre cultivo; la respuesta puede usar los datos de tu planta activa.</li>
                <li><strong>Sandbox</strong>: Escenarios hipotéticos sin arriesgar tus plantas reales.</li>
            </ul>
            <h4>5. La ayuda (<code>Ayuda</code>)</h4>
            <ul>
                <li><strong>Ayuda</strong>: Manual, preguntas frecuentes con búsqueda, léxico y guías visuales.</li>
            </ul>
            <h4>6. El centro de mando (<code>Ajustes</code>)</h4>
            <ul>
                <li><strong>Ajustes</strong>: Temas, tamaños de letra, accesibilidad, IA, privacidad y copias de seguridad.</li>
            </ul>
        `,
            techTitle: 'Profundizacion Tecnica',
            techContent: `
            <h4>Tecnologías principales</h4>
            <ul>
                <li><strong>Frontend</strong>: React 19 con TypeScript, Tailwind CSS, Vite</li>
                <li><strong>Estado</strong>: Redux Toolkit con RTK Query, Zustand</li>
                <li><strong>IA</strong>: Gemini, OpenAI, xAI y Anthropic con tu propia clave; WebLLM, Transformers.js y ONNX Runtime Web en el dispositivo; reglas integradas como último paso</li>
                <li><strong>Concurrencia</strong>: Web Workers</li>
                <li><strong>Almacenamiento</strong>: IndexedDB</li>
                <li><strong>Sin conexión y escritorio</strong>: Service Worker (PWA), Tauri 2</li>
            </ul>
            <h4>Cómo se enruta una petición de IA</h4>
            <p>Un servicio (<code>aiService.ts</code>) decide el destino: un proveedor en la nube al que has dado tu consentimiento, un modelo del dispositivo o las reglas integradas. En el modo solo local y en los modos de IA local no se envía ninguna petición a un proveedor de IA en la nube.</p>
        `,
            devTitle: 'Desarrollo Local (Guia del Desarrollador)',
            devContent: `
            <h4>Requisitos</h4>
            <ul>
                <li>Node.js 24.15 o una versión 24.x posterior</li>
                <li>pnpm en la versión fijada en <code>package.json</code> (con Corepack)</li>
                <li>La clave de un proveedor de IA es opcional</li>
            </ul>
            <h4>Instalación y arranque</h4>
            <ol>
                <li>Clona el repositorio: <code>git clone https://github.com/qnbs/CannaGuide-2025.git</code></li>
                <li>Instala las dependencias: <code>corepack pnpm install --frozen-lockfile</code></li>
                <li>Inicia el servidor de desarrollo: <code>corepack pnpm --filter @cannaguide/web dev</code></li>
                <li>Para la IA en la nube, abre Configuracion → Configuracion de AI → Seguridad AI (Multi-Modelo BYOK) y guarda tu clave.</li>
            </ol>
        `,
            troubleshootingTitle: 'Solucion de Problemas',
            troubleshootingContent: `
            <ul>
                <li><strong>La IA no funciona</strong>: Abre Configuracion → Configuracion de AI → Seguridad AI (Multi-Modelo BYOK), valida tu clave y comprueba que esté guardada en este dispositivo. El modo solo local y los modos de IA local desactivan la IA en la nube.</li>
                <li><strong>La app no se actualiza</strong>: Recarga y acepta el aviso de actualización. Si sigue la versión antigua, anula el registro del Service Worker en las herramientas de desarrollo. <strong>No</strong> borres los datos del sitio: eso elimina tus cultivos. Exporta antes una copia de seguridad.</li>
            </ul>
        `,
            aiStudioTitle: 'Trayectoria de Desarrollo y Codigo Abierto',
            aiStudioContent: `
            <p>CannaGuide 2025 se creó con ayuda de IA; la página de información lo describe en «Trayectoria de Desarrollo».</p>
            <p>El proyecto es de código abierto. Lee el código, haz un fork o contribuye en GitHub.</p>
            <ul>
                <li><a href="https://github.com/qnbs/CannaGuide-2025" target="_blank" rel="noopener noreferrer">Ver el código en GitHub</a></li>
                <li><a href="https://deepwiki.com/qnbs/CannaGuide-2025/" target="_blank" rel="noopener noreferrer">Ver la documentación en DeepWiki</a></li>
            </ul>
        `,
            contributingTitle: 'Contribuir',
            contributingContent: `
            <p>Damos la bienvenida a contribuciones de la comunidad! Ya sea que quieras corregir un error, agregar una nueva funcion o mejorar traducciones, tu ayuda es apreciada.</p>
            <ol>
                <li><strong>Reportar Problemas</strong>: Si encuentras un error o tienes una idea, por favor abre un issue en GitHub primero para discutirlo.</li>
                <li><strong>Hacer Cambios</strong>: Bifurca el repositorio, crea una nueva rama, confirma tus cambios y crea un nuevo Pull Request.</li>
            </ol>
        `,
            disclaimerTitle: 'Aviso Legal',
            disclaimerContent:
                '<p>Toda la informacion en esta aplicacion es solo para fines educativos y de entretenimiento. El cultivo de cannabis esta sujeto a regulaciones legales estrictas. Por favor informate sobre las leyes de tu region y actua siempre de manera responsable y conforme a la ley.</p>',
        },
    },
    communityShare: {
        title: 'Compartir Variedades con la Comunidad',
        description: 'Compartir anonimo via GitHub Gist (alternativa ligera a IPFS).',
        unavailableDescription:
            'El uso compartido anonimo por Gist no esta disponible en esta version.',
        temporarilyUnavailable:
            'La exportacion y la importacion estan desactivadas porque no pueden llegar a GitHub desde esta aplicacion. No se envian datos de variedades.',
        exportButton: 'Exportar Variedades de Usuario a Gist Anonimo',
        gistPlaceholder: 'Pega la URL o ID del Gist',
        importButton: 'Importar Variedades desde Gist',
        exportSuccess: 'Gist anonimo creado.',
        exportError: 'La exportacion al Gist fallo.',
        importSuccess_one: '1 variedad importada.',
        importSuccess_other: '{{count}} variedades importadas.',
        importError: 'La importacion del Gist fallo.',
    },
    plugins: {
        title: 'Plugins',
        description:
            'Extiende CannaGuide con programas de nutrientes, integraciones de hardware y perfiles de cultivo.',
        installed: 'Plugins Instalados',
        noPlugins: 'Aun no hay plugins instalados.',
        install: 'Instalar Plugin',
        uninstall: 'Desinstalar',
        enable: 'Habilitar',
        disable: 'Deshabilitar',
        importJson: 'Importar desde JSON',
        exportJson: 'Exportar como JSON',
        invalidManifest: 'Manifiesto de plugin invalido.',
        installSuccess: 'Plugin "{{name}}" instalado exitosamente.',
        uninstallSuccess: 'Plugin "{{name}}" desinstalado.',
        maxPluginsReached: 'Numero maximo de plugins alcanzado.',
        categories: {
            'nutrient-schedule': 'Programa de Nutrientes',
            hardware: 'Integracion de Hardware',
            'grow-profile': 'Perfil de Cultivo',
        },
    },
    timeSeries: {
        title: 'Almacenamiento de Datos de Sensores',
        description:
            'Las lecturas de sensores se compactan automaticamente: los datos crudos se mantienen por 24 horas, los promedios por hora por 7 dias y los promedios diarios indefinidamente.',
        entryCount: '{{count}} entradas de series temporales almacenadas',
        compactionRun:
            'Compactacion completada: {{hourly}} por hora, {{daily}} agregaciones diarias.',
        clearDevice: 'Borrar datos del dispositivo',
        clearConfirm:
            'Esto eliminara permanentemente todos los datos de sensores de este dispositivo.',
    },
    predictiveAnalytics: {
        title: 'Analitica Predictiva',
        description: 'Predicciones potenciadas por AI basadas en datos historicos de sensores.',
        botrytisRisk: 'Riesgo de Botrytis',
        environmentAlerts: 'Alertas Ambientales',
        yieldImpact: 'Impacto en el Rendimiento',
        noData: 'No hay datos de sensores disponibles para el analisis.',
        riskLevels: {
            low: 'Bajo',
            moderate: 'Moderado',
            high: 'Alto',
            critical: 'Critico',
        },
    },
    pwa: {
        installBannerTitle: 'Instalar CannaGuide',
        installBannerDesc:
            'Agrega CannaGuide a tu pantalla de inicio para acceso sin conexion y una experiencia nativa.',
        installNow: 'Instalar ahora',
        later: 'Mas tarde',
        dontShowAgain: 'No mostrar de nuevo',
        offlineNotice: 'Estas sin conexion -- algunas funciones pueden estar limitadas.',
        updateAvailable: 'Una nueva version esta disponible!',
        updateNow: 'Actualizar ahora',
        installed: 'App instalada',
        notAvailable: 'Instalacion no disponible en este navegador',
    },
    grows: {
        title: 'Gestion de cultivos',
        subtitle: '{{count}} de {{max}} cultivos',
        createGrow: 'Nuevo cultivo',
        editGrow: 'Editar cultivo',
        name: 'Nombre',
        namePlaceholder: 'Ej. Interior Invierno 2025',
        description: 'Descripcion',
        descriptionPlaceholder: 'Notas opcionales sobre este cultivo',
        color: 'Color',
        activate: 'Activar',
        active: 'Activo',
        archive: 'Archivar',
        delete: 'Eliminar',
        confirmDelete: 'Confirmar eliminacion',
        archiveConfirmTitle: 'Archivar cultivo',
        archiveConfirmDesc:
            'Estas seguro de que quieres archivar este cultivo? Puedes restaurarlo mas tarde.',
        archived: 'Cultivos archivados',
        limitReached: 'Maximo de {{max}} cultivos alcanzado (limite CanG aleman).',
        activeGrow: 'Cultivo activo: {{name}}',
        plantCount_one: '{{count}} planta',
        plantCount_other: '{{count}} plantas',
        statsPlants_one: '{{count}} planta',
        statsPlants_other: '{{count}} plantas',
        statsJournal_one: '{{count}} entrada',
        statsJournal_other: '{{count}} entradas',
        statsHealth: 'Salud: {{value}}%',
        statsAge: 'Mas antigua: {{days}}d',
    },
    zipBackup: {
        title: 'Copia ZIP',
        description: 'Exporta y restaura tus datos completos de cultivo incluyendo fotos.',
        exportZip: 'Exportar copia ZIP',
        exportZipDesc: 'Exportar todos los datos incluyendo fotos como archivo ZIP.',
        importZip: 'Importar copia ZIP',
        importZipDesc: 'Restaurar datos desde un archivo ZIP exportado previamente.',
        exporting: 'Creando archivo ZIP...',
        importing: 'Restaurando desde ZIP...',
        exportSuccess: 'Copia ZIP exportada con exito.',
        importSuccess: 'Copia ZIP importada con exito. La app se recargara.',
        importPartialSuccess_one:
            'Copia restaurada; no se pudo restaurar {{count}} imagen. La app se recargara.',
        importPartialSuccess_other:
            'Copia restaurada; no se pudieron restaurar {{count}} imagenes. La app se recargara.',
        importError: 'No se pudo importar la copia ZIP. El archivo puede estar corrupto.',
        importTooLarge:
            'Esta copia es mas grande de lo que CannaGuide puede restaurar de forma segura, asi que no se importo nada; tus datos no han cambiado. Usa una copia exportada por CannaGuide.',
        exportError: 'No se pudo crear la copia ZIP.',
        exportImagesError:
            'No se pudieron leer tus fotos, asi que no se creo ninguna copia ZIP; tus datos no han cambiado. Cierra otras pestanas de CannaGuide o reinicia la app e intentalo de nuevo.',
        exportArchivedJournalError:
            'No se pudieron leer tus entradas archivadas del diario, asi que no se creo ninguna copia ZIP; tus datos no han cambiado. Cierra otras pestanas de CannaGuide o reinicia la app e intentalo de nuevo.',
        includePhotos: 'Incluir fotos',
        photoCount_one: '{{count}} foto',
        photoCount_other: '{{count}} fotos',
    },
    csvExport: {
        title: 'Exportar CSV',
        description:
            'Exporta datos de plantas y tareas como archivos CSV para analisis en hojas de calculo.',
        exportPlants: 'Exportar Plantas (CSV)',
        exportTasks: 'Exportar Tareas (CSV)',
        exportCsv: 'Exportar CSV',
        exportMetrics: 'Exportar metricas de plantas (CSV)',
        exportJournal: 'Exportar entradas del diario (CSV)',
        exportNutrients: 'Exportar lecturas de nutrientes (CSV)',
        exportSuccess: 'CSV exportado con exito.',
        exportError: 'Error al exportar CSV.',
        noData: 'No hay datos disponibles para exportar.',
    },
    iot: {
        title: 'Hardware y Sensores IoT',
        description:
            'Conecta sensores ESP32 u otros compatibles con MQTT via WebSocket para registrar datos ambientales automaticamente.',
        enableLabel: 'Activar sensores IoT',
        enableDesc:
            'Cuando esta activado, la app se suscribe a topics MQTT para datos de sensores en vivo.',
        statusLabel: 'Estado de Conexion',
        statusDisconnected: 'Desconectado',
        statusConnecting: 'Conectando...',
        statusConnected: 'Conectado',
        statusError: 'Error',
        brokerUrl: 'URL del Broker MQTT',
        brokerUrlHint: 'URL WebSocket (ws:// o wss://) de tu broker MQTT',
        username: 'Usuario (opcional)',
        password: 'Contrasena (opcional)',
        topicPrefix: 'Prefijo de Topic',
        topicPrefixHint: 'La app se suscribe a {prefix}/+/temperature, {prefix}/+/humidity, etc.',
        testing: 'Probando...',
        testConnection: 'Probar Conexion',
        testOk: 'El broker responde y acepta el tema de los sensores.',
        testFailed: 'La prueba ha fallado: {{reason}}',
        testNoAnswer: 'El broker no ha respondido en 10 segundos.',
        testLoginRefused: 'El broker ha rechazado el usuario o la contraseña.',
        testRefused: 'El broker ha rechazado la conexión (código {{code}}).',
        testTopicRefused:
            'El broker ha aceptado la conexión, pero ha rechazado el tema de los sensores.',
        telemetryTitle: 'Telemetria MQTT',
        messages: 'Mensajes',
        validRate: 'Tasa Valida',
        latencyMs: 'Latencia (ms)',
        errors: 'Errores',
    },
    workerTelemetry: {
        title: 'Telemetria de Workers',
        sabActive: 'Modo SAB: Activo',
        sabFallback: 'Fallback: Transferable',
        poolStatus: 'Estado del Pool',
        noPool: 'Pool de workers no inicializado',
        active: 'Activos',
        idle: 'Inactivos',
        spawned: 'Creados',
        terminated: 'Terminados',
        maxPool: 'Tamanio max. del pool',
        perWorker: 'Metricas por Worker',
        noWorkers: 'No hay workers activos',
        workerName: 'Worker',
        dispatches: 'Despachos',
        errors: 'Errores',
        avgLatency: 'Latencia media',
        preemptions: 'Apropiaciones',
        concurrency: 'Concurrencia',
        lastUpdated: 'Ultima actualizacion',
        sabLiveData: 'Datos SAB en vivo',
        sabVpdStatus: 'Estado VPD',
        sabVpdValue: 'Valor VPD',
        sabNoData: 'Sin datos SAB disponibles (requiere aislamiento de origen cruzado)',
        sabBufferUtil: 'Utilizacion del buffer',
    },
}
