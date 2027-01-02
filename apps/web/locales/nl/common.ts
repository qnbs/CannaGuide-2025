// Dutch (Nederlands) -- common namespace
import { common as enCommon, problemMessages as enProblemMessages, ai as enAi } from '../en/common'

export const common = {
    ...enCommon,
    save: 'Opslaan',
    cancel: 'Annuleren',
    close: 'Sluiten',
    back: 'Terug',
    next: 'Volgende',
    delete: 'Verwijderen',
    edit: 'Bewerken',
    export: 'Exporteren',
    downloadAgain: 'Opnieuw downloaden',
    all: 'Alles',
    none: 'Geen',
    loadingGeneric: 'Laden...',
    growDeleted: 'Grow verwijderd.',
    outOfStock: 'Niet op voorraad',
    critical: 'kritiek',
    dismiss: 'Negeren',
    metrics: {
        temperature: 'Temp',
        humidity: 'Luchtvochtigheid',
        vpd: 'VPD',
        ph: 'pH',
        ec: 'EC',
        co2: 'CO2',
        moisture: 'Bodemvochtigheid',
    },
    unknown: 'Onbekend',
    name: 'Naam',
    type: 'Type',
    typeDetails: 'Type details',
    genetics: 'Genetica',
    description: 'Beschrijving',
    actions: 'Acties',
    page: 'Pagina',
    generated: 'Gegenereerd',
    loadMore: 'Meer laden',
    regenerate: 'Opnieuw genereren',
    confirm: 'Bevestigen',
    exportConfirm: 'Weet je zeker dat je deze gegevens wilt exporteren?',
    deleteConfirm: 'Weet je zeker dat je dit item wilt verwijderen?',
    deleteResponse: 'Antwoord verwijderen',
    feedback: {
        helpful: 'Nuttig',
        notHelpful: 'Niet nuttig',
    },
    removeImage: 'Afbeelding verwijderen',
    capturedImage: 'Vastgelegde afbeelding',
    imagePreview: 'Afbeelding voorbeeld',
    clearSearch: 'Zoekopdracht wissen',
    unchanged: 'Ongewijzigd',
    noDataToExport: 'Geen gegevens om te exporteren.',
    successfullyExported_one: '1 item succesvol geexporteerd als {{format}}.',
    successfullyExported_other: '{{count}} items succesvol geexporteerd als {{format}}.',
    installPwa: 'App installeren',
    installPwaHint: 'Tip: Je kunt deze app installeren voor offline gebruik via het browsermenu.',
    installPwaSuccess: 'App succesvol geinstalleerd!',
    installPwaDismissed: 'Installatie afgebroken.',
    swUpdateAvailable: 'Een nieuwe versie is beschikbaar. Herlaad om bij te werken.',
    swUpdateReload: 'Nu herladen',
    remove: 'Verwijderen',
    previous: 'Vorige',
    complete: 'Voltooien',
    itemRemoved: 'Item verwijderd.',
    itemUpdated: '"{{name}}" bijgewerkt.',
    offlineWarning: 'Je bent momenteel offline. Sommige functies zijn mogelijk niet beschikbaar.',
    preparingGuide: 'Je gids wordt voorbereid...',
    error: 'Fout',
    deepDive: 'Diepgaande analyse',
    saveToJournal: 'Opslaan in dagboek',
    search: 'Zoeken',
    notes: 'Notities',
    editor: {
        bold: 'Vet',
        italic: 'Cursief',
        list: 'Lijst',
    },
    imageGenCapability: {
        ...enCommon.imageGenCapability,
        localOnly: 'De lokale afbeeldingsgenerator start niet in de alleen-lokaal-modus.',
        pipelineUnavailable: 'Lokale beeldgeneratie is momenteel niet beschikbaar in deze versie.',
    },
    otherTab: {
        title: 'Geopend in een ander tabblad',
        description:
            'CannaGuide is al geopend in een ander tabblad of venster. Slechts een van de twee kan je gegevens opslaan, dus dit tabblad is gepauzeerd zodat ze elkaar niet overschrijven. Sluit het andere tabblad en dit laadt zichzelf opnieuw, of laad het handmatig opnieuw.',
        reload: 'Opnieuw laden',
    },
    staleTab: {
        title: 'Gewijzigd in een ander tabblad',
        description:
            'De opgeslagen gegevens zijn gewijzigd door een ander tabblad of venster nadat dit tabblad was geladen. Deze pagina is verouderd en slaat niet meer op, zodat die nieuwere gegevens veilig blijven. Laad opnieuw om met de laatste gegevens verder te gaan. Wijzigingen die je in dit tabblad sinds het laden hebt gemaakt, zijn niet opgeslagen en gaan verloren bij het opnieuw laden.',
        reload: 'Opnieuw laden',
    },
    newerSnapshot: {
        title: 'Opgeslagen door een nieuwere versie',
        description:
            'Je gegevens zijn opgeslagen door een nieuwere versie van CannaGuide dan de versie die op deze pagina draait. Deze pagina heeft ze daarom niet geladen en slaat niets op, zodat die gegevens intact blijven. Laad opnieuw om de nieuwere versie te krijgen. Verschijnt deze melding opnieuw, sluit dan alle CannaGuide-tabbladen en -vensters en open de app opnieuw. Je opgeslagen gegevens zijn niet gewijzigd.',
    },
    unreadableStorage: {
        title: 'Opgeslagen gegevens kunnen niet worden geopend',
        description:
            'CannaGuide kon de opgeslagen gegevens op dit apparaat niet openen, dus het start niet alsof het de eerste keer is en slaat niets op. Er is niets gewijzigd of verwijderd. Dit kan gebeuren als de gegevens het laatst met een nieuwere runtime zijn gebruikt, bijvoorbeeld met een ander installatietype zoals de AppImage, en nu met een oudere worden geopend. Start CannaGuide zoals je het eerder gebruikte, of op een systeem met WebKitGTK 2.52 of nieuwer, en laad daarna opnieuw. Verwijder de gegevensmap niet.',
    },
    dataSetAside:
        'Je opgeslagen gegevens konden niet worden geladen, dus CannaGuide is zonder ze gestart en heeft een kopie bewaard. Open Instellingen > Gegevens om die te downloaden of te herstellen.',
    saveFailed:
        'Je laatste wijzigingen konden niet worden opgeslagen en gaan verloren als je de app sluit of herlaadt. Mogelijk is de browseropslag vol: maak ruimte vrij, dan probeert de app het opnieuw bij je volgende wijziging.',
    previousSaveFailed:
        'De vorige sessie kon de laatste wijzigingen niet opslaan. De gegevens die je ziet zijn de laatst succesvol opgeslagen momentopname.',
    unverifiedTab: {
        title: 'Opslaan gepauzeerd',
        description:
            'Deze pagina kon niet controleren of zij het enige tabblad of venster is dat je gegevens opslaat. Daarom slaat zij niet op, zodat nieuwere gegevens uit een ander tabblad of venster veilig blijven. Sluit andere CannaGuide-tabbladen en -vensters en laad daarna opnieuw om het opnieuw te proberen. Je opgeslagen gegevens zijn niet gewijzigd.',
    },
    egress: {
        blockedByLocalOnly:
            'De alleen-lokaal-modus blokkeert deze verbinding: {{destination}} staat niet op dit apparaat en niet in je lokale netwerk.',
        modelDownloadBlocked:
            'De alleen-lokaal-modus blokkeert het downloaden van AI-modellen, daarom gebruikte deze functie een eenvoudigere ingebouwde methode. Zet de modus \u00E9\u00E9n keer uit om het model te downloaden; daarna werkt het ook offline.',
    },
    mqtt: {
        notConnected: 'MQTT-broker is niet verbonden.',
        invalidBrokerUrl: 'Ongeldige broker-URL. Gebruik ws:// of wss://.',
        credentialsNeedWss:
            'Een gebruikersnaam of wachtwoord vereist een versleutelde wss://-verbinding. Onversleuteld ws:// met inloggegevens is geblokkeerd.',
        connectionFailed: 'Verbinding mislukt.',
        insecureCredentials:
            'Inloggegevens worden via onversleuteld ws:// verzonden. Gebruik in plaats daarvan wss://.',
        connectionRestored: 'MQTT-verbinding hersteld.',
        connectionLost: 'MQTT-verbinding verbroken.',
        payloadInvalid: 'Een sensorbericht is geweigerd ({{detail}}).',
        payloadKind: {
            temperature: 'temperatuurwaarde',
            humidity: 'vochtigheidswaarde',
            ph: 'pH-waarde',
            env: 'omgevingswaarden',
        },
    },
    errorBoundary: {
        partTitle: 'Een deel van de app kon niet worden geladen.',
        partDescription:
            'Misschien was de verbinding onderbroken, of is de app intussen bijgewerkt. Probeer het opnieuw of herlaad de app.',
        partOffline:
            'Je bent offline en dit deel is nog niet op je apparaat opgeslagen. Maak verbinding met internet en probeer het opnieuw.',
        title: 'Er is iets misgegaan.',
        description:
            'Er is een onverwachte fout opgetreden. Probeer de applicatie opnieuw te laden.',
        retry: 'Opnieuw proberen',
        reload: 'Applicatie herladen',
        safeRecovery: 'Veilig herstel proberen',
        safeRecoveryDescription:
            'Als het opstarten blijft mislukken, kun je de laatst gevalideerde back-up expliciet herstellen.',
    },
    imageResizeFailed: 'Afbeelding verkleinen mislukt, origineel wordt gebruikt.',
    imageResizeBlocked:
        'Afbeelding verkleinen mislukt. De foto is niet bewaard en wordt niet verzonden.',
    offlineQueued: 'Offline. Actie in wachtrij voor synchronisatie.',
    failedToSave: 'Opslaan mislukt.',
    noDescription: 'Geen beschrijving beschikbaar.',
    startOver: 'Opnieuw beginnen',
    on: 'Aan',
    exportPdf: 'Exporteer PDF',
    exporting: 'Exporteren...',
    exportFormats: {
        pdfHint: 'Draagbare export voor delen en archiveren.',
        txtHint: 'Platte tekst uitvoer voor kopieren, vergelijken en tools.',
    },
    proTip: 'Pro-Tip',
    resetState: 'Status resetten',
    quality: 'Kwaliteit',
    pagination: {
        previous: 'Vorige pagina',
        next: 'Volgende pagina',
    },
    accessibility: {
        ...enCommon.accessibility,
        gardenScoreGauge: 'Tuinscore: {{score}} van {{max}}',
        scoreOutOf: '/{{max}}',
        chart: {
            ...enCommon.accessibility.chart,
            hour: 'Uur',
            day: 'Dag',
            date: 'Datum',
            week: 'Week',
            plant: 'Plant',
            strain: 'Soort',
            stage: 'Groeifase',
            terpene: 'Terpeen',
            cannabinoid: 'Cannabino\u00EFde',
            flavonoid: 'Flavono\u00EFde',
            temperature: 'Temperatuur (\u00B0C)',
            humidity: 'Luchtvochtigheid (%)',
            water: 'Water (ml)',
            waterTemperature: 'Watertemperatuur (\u00B0C)',
            height: 'Hoogte (cm)',
            health: 'Gezondheid (%)',
            yield: 'Opbrengst (g)',
            count: 'Aantal',
            share: 'Aandeel (%)',
            value: 'Waarde',
        },
        close: 'Sluiten',
        skipToMain: 'Ga naar hoofdinhoud',
        mainContent: 'Hoofdinhoud',
        mainNavigation: 'Hoofdnavigatie',
    },
    voiceControl: {
        speechConsent: {
            title: 'Spraakherkenning van de browser toestaan?',
            description:
                'Sommige browsers sturen microfoonaudio mogelijk naar hun online spraakdienst om spraak te transcriberen. CannaGuide ontvangt deze audio niet.',
            details:
                'De browseraanbieder bepaalt hoe spraakaudio wordt verwerkt en bewaard. Deze toestemming wordt op dit apparaat opgeslagen, kan in Instellingen worden ingetrokken en heft de modus Alleen lokaal niet op.',
            allow: 'Toestaan en doorgaan',
            cancel: 'Nu niet',
        },
        listening: 'Luistert...',
        processing: 'Verwerken: "{{transcript}}"',
        toggle: 'Spraakbesturing schakelen',
        assistantThinking: 'Nadenken...',
        hotwordDetected: 'Activeringswoord herkend -- spreek nu.',
        noPlantContext: 'Er is geen actieve plantencontext beschikbaar voor de spraakassistent.',
        assistantFailed: 'Spraakassistent-verzoek mislukt.',
        readAloud: 'Voorlezen',
        mode: {
            idle: 'Inactief',
            listening: 'Luistert',
            processing: 'Verwerkt',
            speaking: 'Spreekt',
            confirmation: 'Wacht op bevestiging',
        },
        hud: {
            title: 'Spraakbesturing',
            collapse: 'Spraak-HUD inklappen',
            expand: 'Spraak-HUD uitklappen',
        },
        confirmation: {
            question: '"{{command}}" uitvoeren?',
            yes: 'Ja',
            no: 'Nee',
            cancelled: 'Opdracht geannuleerd.',
            yesOrNo: 'Antwoord alsjeblieft met ja of nee.',
        },
        errors: {
            generic: 'Er is een spraakherkenningsfout opgetreden.',
            noSpeech: 'Geen spraak gedetecteerd.',
            notAllowed: 'Microfoontoegang geweigerd.',
            consentRequired: 'Sta eerst spraakherkenning door de browser toe.',
            startFailed: 'Kon niet beginnen met luisteren.',
            porcupineMissingKey:
                'Het Porcupine-activeringswoord luistert niet: voeg een Picovoice-toegangssleutel toe in Instellingen.',
            porcupineStartFailed:
                'Het Porcupine-activeringswoord kon niet worden gestart. Controleer je toegangssleutel en microfoonrechten.',
            localOnly:
                'Spraakinvoer staat uit in de alleen-lokaal-modus: de spraakherkenning van de browser kan audio online verwerken.',
            notUnderstood: 'Niet begrepen. Probeer het opnieuw.',
            maxRetries: 'Kon na meerdere pogingen niet worden begrepen. Probeer later opnieuw.',
        },
    },
}

export const nav = {
    strains: 'Rassen',
    plants: 'Planten',
    equipment: 'Apparatuur',
    knowledge: 'Kennis',
    settings: 'Instellingen',
    help: 'Help',
}

export const plantStages = {
    SEED: 'Zaad',
    GERMINATION: 'Ontkieming',
    SEEDLING: 'Zaailing',
    VEGETATIVE: 'Vegetatief',
    FLOWERING: 'Bloei',
    HARVEST: 'Oogst',
    DRYING: 'Drogen',
    CURING: 'Fermentatie',
    FINISHED: 'Afgerond',
}

export const problemMessages = {
    ...enProblemMessages,
    nutrientDeficiency: { message: 'Voedingstekort gedetecteerd' },
    overwatering: { message: 'Overbewatering gedetecteerd' },
    underwatering: { message: 'Onderbewatering gedetecteerd' },
    pestInfestation: { message: 'Plaaginfectie gedetecteerd' },
}

export const ai = {
    ...enAi,
    error: {
        ...enAi.error,
        generic: 'Er is een AI-fout opgetreden. Probeer het opnieuw.',
        photoUnsupported:
            '{{provider}} kan in deze app geen fotodiagnose doen. Je foto is niet verzonden. Je kunt de diagnose op dit apparaat uitvoeren of in de AI-instellingen Google Gemini kiezen.',
        imageUnsupported:
            '{{provider}} kan in deze app geen soortafbeeldingen maken, en er is niets naar een andere aanbieder verzonden. Kies voor afbeeldingen Google Gemini in de AI-instellingen.',
        missingApiKey:
            'Geen API-sleutel gevonden. Voeg deze toe in Instellingen > AI-configuratie > AI-beveiliging.',
        providerInvalidKey:
            '{{provider}} heeft je API-sleutel geweigerd. Controleer hem in de AI-beveiligingsinstellingen of maak een nieuwe aan.',
        providerNoCredit:
            'Je tegoed bij {{provider}} is niet genoeg voor {{model}}. Vul het daar aan of kies een gratis model.',
        providerKeyLimit:
            'De bestedingslimiet van je {{provider}}-sleutel is bereikt. Verhoog die daar of wacht tot hij wordt gereset.',
        providerBlocked:
            '{{provider}} staat dit verzoek met jouw sleutel niet toe. Controleer daar de rechten van de sleutel.',
        providerRefused:
            '{{model}} wilde niet antwoorden over dit onderwerp. Dit is geen technische fout. Probeer een ander model.',
        providerModelUnavailable:
            '{{model}} is niet beschikbaar. Het is verwijderd, of geen enkele host voldoet aan je privacy-instelling. Kies een ander model.',
        providerRateLimited:
            'De verzoeklimiet voor {{model}} bij {{provider}} is bereikt. Gratis modellen hebben een daglimiet. Probeer het later of kies een ander model.',
        providerUnavailable:
            '{{model}} is nu niet bereikbaar bij {{provider}}. Probeer het later of kies een ander model.',
        providerTimeout:
            '{{model}} heeft niet op tijd geantwoord. Probeer het opnieuw of kies een ander model.',
        unknown: 'Er is een onbekende AI-fout opgetreden.',
    },
    localFallback: {
        notice: 'Het lokale AI-model is mislukt. Dit antwoord komt uit ingebouwde regels, niet uit een model. Controleer het lokale model in de AI-instellingen.',
        label: 'op basis van regels',
    },
    advisor: 'AI-adviseur',
    getAdvice: 'Advies krijgen',
    diagnostics: 'Diagnose starten',
    generating: 'AI denkt na...',
    disclaimer: 'Door AI gegenereerde inhoud. Controleer altijd kritieke informatie.',
    webLlmLoading: {
        loadingModel: 'Model wordt in de cache geladen...',
        eta: '~{{time}} resterend',
        ariaLabel: 'Voortgang van het laden van het model',
    },
}
