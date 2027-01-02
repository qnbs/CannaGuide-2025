// Spanish (Espanol) -- common namespace
// Aromas, terpenes, and AI prompts fall back to English via i18next fallbackLng
import { common as enCommon, problemMessages as enProblemMessages, ai as enAi } from '../en/common'

export const common = {
    ...enCommon,
    save: 'Guardar',
    cancel: 'Cancelar',
    close: 'Cerrar',
    back: 'Atras',
    next: 'Siguiente',
    delete: 'Eliminar',
    edit: 'Editar',
    export: 'Exportar',
    downloadAgain: 'Descargar de nuevo',
    all: 'Todo',
    loadingGeneric: 'Cargando...',
    none: 'Ninguno',
    growDeleted: 'Grow eliminado.',
    outOfStock: 'Agotado',
    critical: 'cr\u00EDtico',
    dismiss: 'Descartar',
    metrics: {
        temperature: 'Temp',
        humidity: 'Humedad',
        vpd: 'VPD',
        ph: 'pH',
        ec: 'EC',
        co2: 'CO2',
        moisture: 'Humedad del sustrato',
    },
    unknown: 'Desconocido',
    name: 'Nombre',
    type: 'Tipo',
    typeDetails: 'Detalles del tipo',
    genetics: 'Genetica',
    description: 'Descripcion',
    actions: 'Acciones',
    page: 'Pagina',
    generated: 'Generado',
    loadMore: 'Cargar mas',
    regenerate: 'Regenerar',
    confirm: 'Confirmar',
    exportConfirm: 'Seguro que quieres exportar estos datos?',
    deleteConfirm: 'Seguro que quieres eliminar este elemento?',
    deleteResponse: 'Eliminar respuesta',
    feedback: {
        helpful: 'Util',
        notHelpful: 'No util',
    },
    removeImage: 'Eliminar imagen',
    capturedImage: 'Imagen capturada',
    imagePreview: 'Vista previa de imagen',
    clearSearch: 'Borrar busqueda',
    unchanged: 'Sin cambios',
    noDataToExport: 'No hay datos para exportar.',
    successfullyExported_one: 'Se exporto 1 elemento como {{format}}.',
    successfullyExported_other: 'Se exportaron {{count}} elementos como {{format}}.',
    installPwa: 'Instalar App',
    installPwaHint:
        'Consejo: Puedes instalar esta app para uso sin conexion desde el menu del navegador.',
    installPwaSuccess: 'App instalada correctamente!',
    installPwaDismissed: 'Instalacion cancelada.',
    swUpdateAvailable: 'Una nueva version esta disponible. Recarga para actualizar.',
    swUpdateReload: 'Recargar ahora',
    remove: 'Eliminar',
    previous: 'Anterior',
    complete: 'Completar',
    itemRemoved: 'Elemento eliminado.',
    itemUpdated: '"{{name}}" actualizado.',
    offlineWarning: 'Estas sin conexion. Algunas funciones pueden no estar disponibles.',
    preparingGuide: 'Preparando tu guia...',
    error: 'Error',
    deepDive: 'Analisis profundo',
    saveToJournal: 'Guardar en el diario',
    search: 'Buscar',
    notes: 'Notas',
    editor: {
        bold: 'Negrita',
        italic: 'Cursiva',
        list: 'Lista',
    },
    imageGenCapability: {
        ...enCommon.imageGenCapability,
        localOnly: 'El generador de im\u00E1genes local no se inicia en el Modo Solo Local.',
        pipelineUnavailable:
            'La generaci\u00F3n local de im\u00E1genes no est\u00E1 disponible en esta versi\u00F3n.',
    },
    otherTab: {
        title: 'Abierto en otra pesta\u00F1a',
        description:
            'CannaGuide ya est\u00E1 abierto en otra pesta\u00F1a o ventana. Solo una puede guardar tus datos, as\u00ED que esta queda en pausa para que no se sobrescriban entre s\u00ED. Cierra la otra pesta\u00F1a y esta se recargar\u00E1 sola, o rec\u00E1rgala manualmente.',
        reload: 'Recargar',
    },
    staleTab: {
        title: 'Cambiado en otra pesta\u00F1a',
        description:
            'Los datos guardados se cambiaron en otra pesta\u00F1a o ventana despu\u00E9s de cargar esta, as\u00ED que esta p\u00E1gina est\u00E1 desactualizada y ha dejado de guardar para proteger esos datos m\u00E1s recientes. Recarga para continuar con los datos m\u00E1s recientes. Los cambios hechos en esta pesta\u00F1a desde que se carg\u00F3 no se han guardado y se perder\u00E1n al recargar.',
        reload: 'Recargar',
    },
    newerSnapshot: {
        title: 'Guardado por una versi\u00F3n m\u00E1s reciente',
        description:
            'Tus datos se guardaron con una versi\u00F3n de CannaGuide m\u00E1s reciente que la que ejecuta esta p\u00E1gina, as\u00ED que esta p\u00E1gina no los ha cargado y no guarda nada, para mantener esos datos intactos. Recarga para obtener la versi\u00F3n m\u00E1s reciente. Si este aviso vuelve a aparecer, cierra todas las pesta\u00F1as y ventanas de CannaGuide y abre la aplicaci\u00F3n de nuevo. Tus datos guardados no han cambiado.',
    },
    unreadableStorage: {
        title: 'No se pueden abrir los datos guardados',
        description:
            'CannaGuide no pudo abrir los datos guardados en este dispositivo, as\u00ed que no se ha iniciado como si fuera la primera vez y no guarda nada. No se cambi\u00f3 ni se elimin\u00f3 nada. Esto puede ocurrir si los datos se usaron por \u00faltima vez con un entorno de ejecuci\u00f3n m\u00e1s reciente, por ejemplo con otro tipo de instalaci\u00f3n como el AppImage, y ahora se abren con uno m\u00e1s antiguo. Inicia CannaGuide como lo usabas antes, o en un sistema con WebKitGTK 2.52 o posterior, y recarga. No elimines la carpeta de datos.',
    },
    dataSetAside:
        'No se pudieron cargar tus datos guardados, as\u00ED que CannaGuide se inici\u00F3 sin ellos y guard\u00F3 una copia. Abre Ajustes > Datos para descargarla o restaurarla.',
    saveFailed:
        'Tus \u00FAltimos cambios no se pudieron guardar y se perder\u00EDan si cierras o recargas la app. Puede que el almacenamiento del navegador est\u00E9 lleno: libera espacio y la app lo intentar\u00E1 de nuevo con tu pr\u00F3ximo cambio.',
    previousSaveFailed:
        'La sesión anterior no pudo guardar los últimos cambios. Los datos que ves son la última copia que se guardó correctamente.',
    unverifiedTab: {
        title: 'Guardado en pausa',
        description:
            'Esta p\u00E1gina no pudo confirmar que es la \u00FAnica pesta\u00F1a o ventana que guarda tus datos, as\u00ED que no guarda, para proteger los datos m\u00E1s recientes de otra pesta\u00F1a o ventana. Cierra las dem\u00E1s pesta\u00F1as y ventanas de CannaGuide y recarga para intentarlo de nuevo. Tus datos guardados no se han modificado.',
    },
    egress: {
        blockedByLocalOnly:
            'El Modo Solo Local bloquea esta conexi\u00F3n: {{destination}} no est\u00E1 en este dispositivo ni en tu red local.',
        modelDownloadBlocked:
            'El Modo Solo Local bloquea la descarga de modelos de IA, as\u00ED que esta funci\u00F3n us\u00F3 un m\u00E9todo integrado m\u00E1s sencillo. Desactiva el modo una vez para descargar el modelo; despu\u00E9s tambi\u00E9n funciona sin conexi\u00F3n.',
    },
    mqtt: {
        notConnected: 'El broker MQTT no est\u00E1 conectado.',
        invalidBrokerUrl: 'URL del broker no v\u00E1lida. Usa ws:// o wss://.',
        credentialsNeedWss:
            'Un usuario o contrase\u00F1a requiere una conexi\u00F3n cifrada wss://. ws:// sin cifrar con credenciales est\u00E1 bloqueado.',
        connectionFailed: 'La conexi\u00F3n ha fallado.',
        insecureCredentials:
            'Las credenciales se env\u00EDan por ws:// sin cifrar. Usa wss:// en su lugar.',
        connectionRestored: 'Conexi\u00F3n MQTT restablecida.',
        connectionLost: 'Conexi\u00F3n MQTT perdida.',
        payloadInvalid: 'Se rechaz\u00F3 un mensaje del sensor ({{detail}}).',
        payloadKind: {
            temperature: 'valor de temperatura',
            humidity: 'valor de humedad',
            ph: 'valor de pH',
            env: 'valores ambientales',
        },
    },
    errorBoundary: {
        partTitle: 'No se pudo cargar una parte de la aplicación.',
        partDescription:
            'Puede que se haya interrumpido la conexión o que la aplicación se haya actualizado entretanto. Inténtalo de nuevo o recarga la aplicación.',
        partOffline:
            'No tienes conexión y esta parte aún no está guardada en tu dispositivo. Conéctate a internet e inténtalo de nuevo.',
        title: 'Algo salió mal.',
        description: 'Ocurrió un error inesperado. Por favor, intenta recargar la aplicación.',
        retry: 'Intentar de nuevo',
        reload: 'Recargar aplicación',
        safeRecovery: 'Intentar recuperación segura',
        safeRecoveryDescription:
            'Si el inicio sigue fallando, puedes restaurar expresamente la última copia de seguridad validada.',
    },
    imageResizeFailed: 'Fallo al redimensionar imagen, usando original.',
    imageResizeBlocked: 'Fallo al redimensionar imagen. La foto no se conservo y no se enviara.',
    offlineQueued: 'Sin conexion. Accion en cola para sincronizar.',
    failedToSave: 'Error al guardar la configuracion.',
    noDescription: 'Sin descripcion disponible.',
    startOver: 'Empezar de nuevo',
    on: 'Activado',
    exportPdf: 'Exportar PDF',
    exporting: 'Exportando...',
    exportFormats: {
        pdfHint: 'Exportacion portatil para compartir y archivar.',
        txtHint: 'Salida de texto plano para copiar, comparar y herramientas.',
    },
    proTip: 'Consejo Pro',
    resetState: 'Restablecer estado',
    quality: 'Calidad',
    pagination: {
        previous: 'Pagina anterior',
        next: 'Pagina siguiente',
    },
    accessibility: {
        ...enCommon.accessibility,
        gardenScoreGauge: 'Puntuaci\u00F3n del jard\u00EDn: {{score}} de {{max}}',
        scoreOutOf: '/{{max}}',
        chart: {
            ...enCommon.accessibility.chart,
            hour: 'Hora',
            day: 'D\u00EDa',
            date: 'Fecha',
            week: 'Semana',
            plant: 'Planta',
            strain: 'Variedad',
            stage: 'Fase de crecimiento',
            terpene: 'Terpeno',
            cannabinoid: 'Cannabinoide',
            flavonoid: 'Flavonoide',
            temperature: 'Temperatura (\u00B0C)',
            humidity: 'Humedad (%)',
            water: 'Agua (ml)',
            waterTemperature: 'Temperatura del agua (\u00B0C)',
            height: 'Altura (cm)',
            health: 'Salud (%)',
            yield: 'Cosecha (g)',
            count: 'Cantidad',
            share: 'Proporci\u00F3n (%)',
            value: 'Valor',
        },
        close: 'Cerrar',
        skipToMain: 'Saltar al contenido principal',
        mainContent: 'Contenido principal',
        mainNavigation: 'Navegacion principal',
    },
    voiceControl: {
        speechConsent: {
            title: '\u00BFPermitir el reconocimiento de voz del navegador?',
            description:
                'Algunos navegadores pueden enviar el audio del micr\u00F3fono a su servicio de voz en l\u00EDnea para transcribirlo. CannaGuide no recibe este audio.',
            details:
                'El proveedor del navegador controla el procesamiento y la conservaci\u00F3n del audio. Este permiso se guarda en este dispositivo, puede revocarse en Ajustes y no anula el modo Solo local.',
            allow: 'Permitir y continuar',
            cancel: 'Ahora no',
        },
        listening: 'Escuchando...',
        processing: 'Procesando: "{{transcript}}"',
        toggle: 'Alternar control por voz',
        assistantThinking: 'Pensando...',
        hotwordDetected: 'Palabra clave detectada -- habla ahora.',
        noPlantContext: 'No hay contexto de planta activo para el asistente de voz.',
        assistantFailed: 'La solicitud del asistente de voz fallo.',
        readAloud: 'Leer en voz alta',
        mode: {
            idle: 'Inactivo',
            listening: 'Escuchando',
            processing: 'Procesando',
            speaking: 'Hablando',
            confirmation: 'Esperando confirmacion',
        },
        hud: {
            title: 'Control por Voz',
            collapse: 'Minimizar HUD de voz',
            expand: 'Expandir HUD de voz',
        },
        confirmation: {
            question: 'Ejecutar "{{command}}"?',
            yes: 'Si',
            no: 'No',
            cancelled: 'Comando cancelado.',
            yesOrNo: 'Por favor responde si o no.',
        },
        errors: {
            generic: 'Ocurrio un error de reconocimiento de voz.',
            noSpeech: 'No se detecto habla.',
            notAllowed: 'Acceso al microfono denegado.',
            consentRequired: 'Permite primero el reconocimiento de voz del navegador.',
            startFailed: 'No se pudo iniciar la escucha.',
            porcupineMissingKey:
                'La escucha de la palabra clave Porcupine no est\u00E1 activa: a\u00F1ade una clave de acceso de Picovoice en Ajustes.',
            porcupineStartFailed:
                'No se pudo iniciar la escucha de la palabra clave Porcupine. Revisa tu clave de acceso y los permisos del micr\u00F3fono.',
            localOnly:
                'La entrada de voz est\u00E1 desactivada en el Modo Solo Local: el reconocimiento de voz del navegador puede procesar el audio en l\u00EDnea.',
            notUnderstood: 'No se entendio. Intenta de nuevo.',
            maxRetries: 'No se pudo entender tras varios intentos. Intenta mas tarde.',
        },
    },
}

export const nav = {
    strains: 'Variedades',
    plants: 'Plantas',
    equipment: 'Equipamiento',
    knowledge: 'Conocimiento',
    settings: 'Ajustes',
    help: 'Ayuda',
}

export const plantStages = {
    SEED: 'Semilla',
    GERMINATION: 'Germinacion',
    SEEDLING: 'Plantula',
    VEGETATIVE: 'Vegetativo',
    FLOWERING: 'Floracion',
    HARVEST: 'Cosecha',
    DRYING: 'Secado',
    CURING: 'Curado',
    FINISHED: 'Finalizado',
}

export const problemMessages = {
    ...enProblemMessages,
    nutrientDeficiency: { message: 'Deficiencia de nutrientes detectada' },
    overwatering: { message: 'Exceso de riego detectado' },
    underwatering: { message: 'Falta de riego detectada' },
    pestInfestation: { message: 'Infestacion de plagas detectada' },
}

export const ai = {
    ...enAi,
    error: {
        ...enAi.error,
        generic: 'Ocurrio un error de IA. Por favor, intentalo de nuevo.',
        photoUnsupported:
            '{{provider}} no puede hacer el diagnóstico por foto en esta aplicación. Tu foto no se ha enviado. Puedes hacer el diagnóstico en este dispositivo o elegir Google Gemini en los ajustes de IA.',
        imageUnsupported:
            '{{provider}} no puede crear imágenes de variedades en esta aplicación, y no se ha enviado nada a otro proveedor. Para obtener imágenes, elige Google Gemini en los ajustes de IA.',
        missingApiKey:
            'No se encontro clave API. Anadela en Configuracion > Configuracion de AI > Seguridad AI.',
        providerInvalidKey:
            '{{provider}} ha rechazado tu clave API. Compruébala en los ajustes de seguridad de IA o crea una nueva.',
        providerNoCredit:
            'Tu saldo en {{provider}} no alcanza para {{model}}. Recárgalo allí o elige un modelo gratuito.',
        providerKeyLimit:
            'El límite de gasto de tu clave de {{provider}} está agotado. Auméntalo allí o espera a que se restablezca.',
        providerBlocked:
            '{{provider}} no permite esta solicitud con tu clave. Comprueba allí los permisos de la clave.',
        providerRefused:
            '{{model}} se ha negado a responder sobre este tema. No es un error técnico. Prueba otro modelo.',
        providerModelUnavailable:
            '{{model}} no está disponible. Se ha retirado o ningún proveedor cumple tu ajuste de privacidad. Elige otro modelo.',
        providerRateLimited:
            'Se ha alcanzado el límite de solicitudes de {{model}} en {{provider}}. Los modelos gratuitos tienen un límite diario. Inténtalo más tarde o elige otro modelo.',
        providerUnavailable:
            'No se puede acceder ahora a {{model}} en {{provider}}. Inténtalo más tarde o elige otro modelo.',
        providerTimeout:
            '{{model}} no ha respondido a tiempo. Inténtalo de nuevo o elige otro modelo.',
        unknown: 'Ocurrio un error de IA desconocido.',
    },
    localFallback: {
        notice: 'El modelo de IA local ha fallado. Esta respuesta procede de reglas integradas, no de un modelo. Revisa el modelo local en los ajustes de IA.',
        label: 'basado en reglas',
    },
    advisor: 'Asesor IA',
    getAdvice: 'Obtener consejo',
    diagnostics: 'Iniciar diagnostico',
    generating: 'La IA esta pensando...',
    disclaimer: 'Contenido generado por IA. Verifica siempre la informacion critica.',
    webLlmLoading: {
        loadingModel: 'Cargando modelo en la cache...',
        eta: '~{{time}} restante',
        ariaLabel: 'Progreso de carga del modelo',
    },
}
