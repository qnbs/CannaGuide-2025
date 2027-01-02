// French (Francais) -- common namespace
import { common as enCommon, problemMessages as enProblemMessages, ai as enAi } from '../en/common'

export const common = {
    ...enCommon,
    save: 'Enregistrer',
    cancel: 'Annuler',
    close: 'Fermer',
    back: 'Retour',
    next: 'Suivant',
    delete: 'Supprimer',
    edit: 'Modifier',
    export: 'Exporter',
    downloadAgain: 'Telecharger a nouveau',
    all: 'Tout',
    none: 'Aucun',
    loadingGeneric: 'Chargement...',
    growDeleted: 'Grow supprime.',
    outOfStock: 'Rupture de stock',
    critical: 'critique',
    dismiss: 'Ignorer',
    metrics: {
        temperature: 'Temp',
        humidity: 'Humidit\u00E9',
        vpd: 'VPD',
        ph: 'pH',
        ec: 'EC',
        co2: 'CO2',
        moisture: 'Humidit\u00E9 du substrat',
    },
    unknown: 'Inconnu',
    name: 'Nom',
    type: 'Type',
    typeDetails: 'Details du type',
    genetics: 'Genetique',
    description: 'Description',
    actions: 'Actions',
    page: 'Page',
    generated: 'Genere',
    loadMore: 'Charger plus',
    regenerate: 'Regenerer',
    confirm: 'Confirmer',
    exportConfirm: 'Voulez-vous vraiment exporter ces donnees ?',
    deleteConfirm: 'Voulez-vous vraiment supprimer cet element ?',
    deleteResponse: 'Supprimer la reponse',
    feedback: {
        helpful: 'Utile',
        notHelpful: 'Pas utile',
    },
    removeImage: "Supprimer l'image",
    capturedImage: 'Image capturee',
    imagePreview: "Apercu de l'image",
    clearSearch: 'Effacer la recherche',
    unchanged: 'Inchange',
    noDataToExport: 'Aucune donnee a exporter.',
    successfullyExported_one: '1 element exporte avec succes au format {{format}}.',
    successfullyExported_other: '{{count}} elements exportes avec succes au format {{format}}.',
    installPwa: "Installer l'app",
    installPwaHint:
        'Astuce : Vous pouvez installer cette app pour une utilisation hors ligne depuis le menu du navigateur.',
    installPwaSuccess: 'App installee avec succes !',
    installPwaDismissed: 'Installation annulee.',
    swUpdateAvailable: 'Une nouvelle version est disponible. Rechargez pour mettre a jour.',
    swUpdateReload: 'Recharger maintenant',
    remove: 'Supprimer',
    previous: 'Precedent',
    complete: 'Terminer',
    itemRemoved: 'Element supprime.',
    itemUpdated: '"{{name}}" mis a jour.',
    offlineWarning:
        'Vous etes actuellement hors ligne. Certaines fonctionnalites peuvent etre indisponibles.',
    preparingGuide: 'Preparation de votre guide...',
    error: 'Erreur',
    deepDive: 'Analyse approfondie',
    saveToJournal: 'Sauvegarder dans le journal',
    search: 'Rechercher',
    notes: 'Notes',
    editor: {
        bold: 'Gras',
        italic: 'Italique',
        list: 'Liste',
    },
    imageGenCapability: {
        ...enCommon.imageGenCapability,
        localOnly:
            "Le g\u00E9n\u00E9rateur d'images local ne d\u00E9marre pas en mode local uniquement.",
        pipelineUnavailable:
            "La g\u00E9n\u00E9ration d'images locale n'est pas disponible dans cette version.",
    },
    otherTab: {
        title: 'Ouvert dans un autre onglet',
        description:
            "CannaGuide est d\u00E9j\u00E0 ouvert dans un autre onglet ou une autre fen\u00EAtre. Un seul peut enregistrer vos donn\u00E9es ; celui-ci est donc en pause pour \u00E9viter qu'ils s'\u00E9crasent mutuellement. Fermez l'autre onglet et celui-ci se rechargera tout seul, ou rechargez-le manuellement.",
        reload: 'Recharger',
    },
    staleTab: {
        title: 'Modifi\u00E9 dans un autre onglet',
        description:
            "Les donn\u00E9es enregistr\u00E9es ont \u00E9t\u00E9 modifi\u00E9es par un autre onglet ou une autre fen\u00EAtre apr\u00E8s le chargement de celui-ci : cette page est obsol\u00E8te et a cess\u00E9 d'enregistrer pour pr\u00E9server ces donn\u00E9es plus r\u00E9centes. Rechargez pour continuer avec les derni\u00E8res donn\u00E9es. Les modifications faites dans cet onglet depuis son chargement n'ont pas \u00E9t\u00E9 enregistr\u00E9es et seront perdues au rechargement.",
        reload: 'Recharger',
    },
    newerSnapshot: {
        title: 'Enregistr\u00E9 par une version plus r\u00E9cente',
        description:
            "Vos donn\u00E9es ont \u00E9t\u00E9 enregistr\u00E9es par une version de CannaGuide plus r\u00E9cente que celle de cette page : cette page ne les a donc pas charg\u00E9es et n'enregistre rien, afin de pr\u00E9server ces donn\u00E9es. Rechargez pour obtenir la version plus r\u00E9cente. Si ce message r\u00E9appara\u00EEt, fermez tous les onglets et fen\u00EAtres CannaGuide, puis rouvrez l'application. Vos donn\u00E9es enregistr\u00E9es n'ont pas \u00E9t\u00E9 modifi\u00E9es.",
    },
    unreadableStorage: {
        title: "Impossible d'ouvrir les donn\u00e9es enregistr\u00e9es",
        description:
            "CannaGuide n'a pas pu ouvrir les donn\u00e9es enregistr\u00e9es sur cet appareil : il ne d\u00e9marre donc pas comme s'il s'agissait d'une premi\u00e8re utilisation et n'enregistre rien. Rien n'a \u00e9t\u00e9 modifi\u00e9 ni supprim\u00e9. Cela peut arriver lorsque les donn\u00e9es ont \u00e9t\u00e9 utilis\u00e9es en dernier avec un environnement d'ex\u00e9cution plus r\u00e9cent, par exemple avec un autre type d'installation comme l'AppImage, et sont maintenant ouvertes avec un plus ancien. D\u00e9marrez CannaGuide comme vous le faisiez auparavant, ou sur un syst\u00e8me avec WebKitGTK 2.52 ou plus r\u00e9cent, puis rechargez. Ne supprimez pas le dossier de donn\u00e9es.",
    },
    dataSetAside:
        "Vos donn\u00E9es enregistr\u00E9es n'ont pas pu \u00EAtre charg\u00E9es : CannaGuide a d\u00E9marr\u00E9 sans elles et en a gard\u00E9 une copie. Ouvrez R\u00E9glages > Donn\u00E9es pour la t\u00E9l\u00E9charger ou la restaurer.",
    saveFailed:
        "Vos derni\u00E8res modifications n'ont pas pu \u00EAtre enregistr\u00E9es et seraient perdues si vous fermez ou rechargez l'application. Le stockage du navigateur est peut-\u00EAtre plein : lib\u00E9rez de l'espace, et l'application r\u00E9essaiera \u00E0 votre prochaine modification.",
    previousSaveFailed:
        'La session précédente n’a pas pu enregistrer les dernières modifications. Les données affichées correspondent au dernier instantané enregistré avec succès.',
    unverifiedTab: {
        title: 'Enregistrement suspendu',
        description:
            "Cette page n'a pas pu confirmer qu'elle est le seul onglet ou la seule fen\u00EAtre \u00E0 enregistrer vos donn\u00E9es : elle n'enregistre donc pas, pour pr\u00E9server les donn\u00E9es plus r\u00E9centes d'un autre onglet ou d'une autre fen\u00EAtre. Fermez les autres onglets et fen\u00EAtres CannaGuide, puis rechargez pour r\u00E9essayer. Vos donn\u00E9es enregistr\u00E9es n'ont pas \u00E9t\u00E9 modifi\u00E9es.",
    },
    egress: {
        blockedByLocalOnly:
            "Le mode local uniquement bloque cette connexion : {{destination}} n'est ni sur cet appareil ni sur votre r\u00E9seau local.",
        modelDownloadBlocked:
            "Le mode local uniquement bloque le t\u00E9l\u00E9chargement des mod\u00E8les d'IA ; cette fonction a donc utilis\u00E9 une m\u00E9thode int\u00E9gr\u00E9e plus simple. D\u00E9sactivez le mode une fois pour t\u00E9l\u00E9charger le mod\u00E8le ; ensuite, il fonctionne aussi hors ligne.",
    },
    mqtt: {
        notConnected: "Le broker MQTT n'est pas connect\u00E9.",
        invalidBrokerUrl: 'URL du broker non valide. Utilisez ws:// ou wss://.',
        credentialsNeedWss:
            'Un identifiant ou un mot de passe exige une connexion chiffr\u00E9e wss://. Une connexion ws:// non chiffr\u00E9e avec des identifiants est bloqu\u00E9e.',
        connectionFailed: 'La connexion a \u00E9chou\u00E9.',
        insecureCredentials:
            'Les identifiants sont envoy\u00E9s via une connexion ws:// non chiffr\u00E9e. Utilisez plut\u00F4t wss://.',
        connectionRestored: 'Connexion MQTT r\u00E9tablie.',
        connectionLost: 'Connexion MQTT perdue.',
        payloadInvalid: 'Un message du capteur a \u00E9t\u00E9 rejet\u00E9 ({{detail}}).',
        payloadKind: {
            temperature: 'valeur de temp\u00E9rature',
            humidity: "valeur d'humidit\u00E9",
            ph: 'valeur de pH',
            env: 'valeurs ambiantes',
        },
    },
    errorBoundary: {
        partTitle: "Une partie de l'application n'a pas pu être chargée.",
        partDescription:
            "La connexion a peut-être été interrompue, ou l'application a été mise à jour entre-temps. Réessayez ou rechargez l'application.",
        partOffline:
            "Vous êtes hors ligne et cette partie n'est pas encore enregistrée sur votre appareil. Connectez-vous à Internet et réessayez.",
        title: 'Une erreur est survenue.',
        description: "Une erreur inattendue s'est produite. Veuillez recharger l'application.",
        retry: 'Réessayer',
        reload: "Recharger l'application",
        safeRecovery: 'Essayer la récupération sécurisée',
        safeRecoveryDescription:
            'Si le démarrage échoue toujours, vous pouvez restaurer explicitement la dernière sauvegarde validée.',
    },
    imageResizeFailed: "Echec du redimensionnement de l'image, utilisation de l'original.",
    imageResizeBlocked:
        "Echec du redimensionnement de l'image. La photo n'a pas ete conservee et ne sera pas envoyee.",
    offlineQueued: "Hors ligne. Action mise en file d'attente pour synchronisation.",
    failedToSave: 'Echec de la sauvegarde.',
    noDescription: 'Aucune description disponible.',
    startOver: 'Recommencer',
    on: 'Active',
    exportPdf: 'Exporter PDF',
    exporting: 'Exportation...',
    exportFormats: {
        pdfHint: "Export portable pour le partage et l'archivage.",
        txtHint: 'Sortie texte brut pour copier, comparer et outiller.',
    },
    proTip: 'Astuce Pro',
    resetState: "Reinitialiser l'etat",
    quality: 'Qualite',
    pagination: {
        previous: 'Page precedente',
        next: 'Page suivante',
    },
    accessibility: {
        ...enCommon.accessibility,
        gardenScoreGauge: 'Score du jardin : {{score}} sur {{max}}',
        scoreOutOf: '/{{max}}',
        chart: {
            ...enCommon.accessibility.chart,
            hour: 'Heure',
            day: 'Jour',
            date: 'Date',
            week: 'Semaine',
            plant: 'Plante',
            strain: 'Vari\u00E9t\u00E9',
            stage: 'Stade de croissance',
            terpene: 'Terp\u00E8ne',
            cannabinoid: 'Cannabino\u00EFde',
            flavonoid: 'Flavono\u00EFde',
            temperature: 'Temp\u00E9rature (\u00B0C)',
            humidity: 'Humidit\u00E9 (%)',
            water: 'Eau (ml)',
            waterTemperature: "Temp\u00E9rature de l'eau (\u00B0C)",
            height: 'Hauteur (cm)',
            health: 'Sant\u00E9 (%)',
            yield: 'Rendement (g)',
            count: 'Nombre',
            share: 'Part (%)',
            value: 'Valeur',
        },
        close: 'Fermer',
        skipToMain: 'Aller au contenu principal',
        mainContent: 'Contenu principal',
        mainNavigation: 'Navigation principale',
    },
    voiceControl: {
        speechConsent: {
            title: 'Autoriser la reconnaissance vocale du navigateur ?',
            description:
                "Certains navigateurs peuvent envoyer l'audio du microphone \u00E0 leur service vocal en ligne pour transcrire la voix. CannaGuide ne re\u00E7oit pas cet audio.",
            details:
                "Le fournisseur du navigateur contr\u00F4le le traitement et la conservation de l'audio. Cette autorisation est enregistr\u00E9e sur cet appareil, peut \u00EAtre r\u00E9voqu\u00E9e dans les param\u00E8tres et ne d\u00E9sactive pas le mode local uniquement.",
            allow: 'Autoriser et continuer',
            cancel: 'Pas maintenant',
        },
        listening: 'Ecoute...',
        processing: 'Traitement: "{{transcript}}"',
        toggle: 'Basculer le controle vocal',
        assistantThinking: 'Reflexion...',
        hotwordDetected: 'Mot cle detecte -- parlez maintenant.',
        noPlantContext: "Aucun contexte de plante actif n'est disponible pour l'assistant vocal.",
        assistantFailed: "La requete de l'assistant vocal a echoue.",
        readAloud: 'Lire a voix haute',
        mode: {
            idle: 'Inactif',
            listening: 'Ecoute',
            processing: 'Traitement',
            speaking: 'Parle',
            confirmation: 'En attente de confirmation',
        },
        hud: {
            title: 'Controle Vocal',
            collapse: 'Reduire le HUD vocal',
            expand: 'Agrandir le HUD vocal',
        },
        confirmation: {
            question: 'Executer "{{command}}" ?',
            yes: 'Oui',
            no: 'Non',
            cancelled: 'Commande annulee.',
            yesOrNo: 'Veuillez repondre oui ou non.',
        },
        errors: {
            generic: 'Une erreur de reconnaissance vocale est survenue.',
            noSpeech: 'Aucune parole detectee.',
            notAllowed: 'Acces au microphone refuse.',
            consentRequired: 'Autorisez la reconnaissance vocale du navigateur avant de parler.',
            startFailed: "Impossible de demarrer l'ecoute.",
            porcupineMissingKey:
                "Le mot d'activation Porcupine n'\u00E9coute pas : ajoutez une cl\u00E9 d'acc\u00E8s Picovoice dans les Param\u00E8tres.",
            porcupineStartFailed:
                "Impossible de d\u00E9marrer le mot d'activation Porcupine. V\u00E9rifiez votre cl\u00E9 d'acc\u00E8s et les autorisations du microphone.",
            localOnly:
                "La saisie vocale est d\u00E9sactiv\u00E9e en mode local uniquement : la reconnaissance vocale du navigateur peut traiter l'audio en ligne.",
            notUnderstood: 'Pas compris. Veuillez reessayer.',
            maxRetries: 'Impossible de comprendre apres plusieurs tentatives. Reessayez plus tard.',
        },
    },
}

export const nav = {
    strains: 'Varietes',
    plants: 'Plantes',
    equipment: 'Equipement',
    knowledge: 'Connaissances',
    settings: 'Param\u00E8tres',
    help: 'Aide',
}

export const plantStages = {
    SEED: 'Graine',
    GERMINATION: 'Germination',
    SEEDLING: 'Semis',
    VEGETATIVE: 'Vegetatif',
    FLOWERING: 'Floraison',
    HARVEST: 'Recolte',
    DRYING: 'Sechage',
    CURING: 'Affinage',
    FINISHED: 'Termine',
}

export const problemMessages = {
    ...enProblemMessages,
    nutrientDeficiency: { message: 'Carence nutritive detectee' },
    overwatering: { message: 'Arrosage excessif detecte' },
    underwatering: { message: 'Sous-arrosage detecte' },
    pestInfestation: { message: 'Infestation de parasites detectee' },
}

export const ai = {
    ...enAi,
    error: {
        ...enAi.error,
        generic: "Une erreur IA s'est produite. Veuillez reessayer.",
        photoUnsupported:
            "{{provider}} ne peut pas faire de diagnostic photo dans cette application. Votre photo n'a pas été envoyée. Vous pouvez lancer le diagnostic sur cet appareil ou choisir Google Gemini dans les paramètres IA.",
        imageUnsupported:
            "{{provider}} ne peut pas créer d'images de variétés dans cette application, et rien n'a été envoyé à un autre fournisseur. Pour obtenir des images, choisissez Google Gemini dans les paramètres IA.",
        missingApiKey:
            'Cle API introuvable. Ajoutez-la dans Parametres > Configuration IA > Securite IA.',
        providerInvalidKey:
            '{{provider}} a refusé votre clé API. Vérifiez-la dans les paramètres de sécurité IA ou créez-en une nouvelle.',
        providerNoCredit:
            'Votre crédit chez {{provider}} ne suffit pas pour {{model}}. Rechargez-le sur leur site ou choisissez un modèle gratuit.',
        providerKeyLimit:
            'Le plafond de dépenses de votre clé {{provider}} est atteint. Augmentez-le sur leur site ou attendez sa réinitialisation.',
        providerBlocked:
            "{{provider}} n'autorise pas cette demande avec votre clé. Vérifiez les droits de la clé sur leur site.",
        providerRefused:
            "{{model}} a refusé de répondre à ce sujet. Ce n'est pas une erreur technique. Essayez un autre modèle.",
        providerModelUnavailable:
            "{{model}} n'est pas disponible. Il a été retiré ou aucun hébergeur ne respecte votre réglage de confidentialité. Choisissez un autre modèle.",
        providerRateLimited:
            'La limite de demandes pour {{model}} chez {{provider}} est atteinte. Les modèles gratuits ont une limite quotidienne. Réessayez plus tard ou choisissez un autre modèle.',
        providerUnavailable:
            '{{model}} est injoignable chez {{provider}} pour le moment. Réessayez plus tard ou choisissez un autre modèle.',
        providerTimeout:
            "{{model}} n'a pas répondu à temps. Réessayez ou choisissez un autre modèle.",
        unknown: "Une erreur IA inconnue s'est produite.",
    },
    localFallback: {
        notice: "Le modèle d'IA local a échoué. Cette réponse provient de règles intégrées, pas d'un modèle. Vérifiez le modèle local dans les réglages IA.",
        label: 'basé sur des règles',
    },
    advisor: 'Conseiller IA',
    getAdvice: 'Obtenir un conseil',
    diagnostics: 'Lancer le diagnostic',
    generating: "L'IA reflechit...",
    disclaimer: 'Contenu genere par IA. Verifiez toujours les informations critiques.',
    webLlmLoading: {
        loadingModel: 'Chargement du modele dans le cache...',
        eta: '~{{time}} restant',
        ariaLabel: 'Progression du chargement du modele',
    },
}
