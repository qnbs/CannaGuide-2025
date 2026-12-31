# Every action of the app before the redesign

The list from step 1 of #1093. After each redesigned view it is compared: nothing on it may be lost. It was read from the code on 2026-12-30: 475 different texts of buttons, switches, fields and links, by component. Controls without an own text (icons, close buttons, tabs built from data) are not in it, so the pictures of each view are compared as well.

## Plants

- **PlantsView:** Cancel; Inspect archived grow
- **AiDiagnosticsModal:** Start Diagnosis; Remove Image; Revoke image consent; Diagnose on this device
- **App:** Skip to main content; Update; Require PIN on Launch; Unlock
- **DetailedPlantView:** Enhanced PDF Report; Download PDF Grow Report
- **EquipmentControls:** Circulation Fan; Exhaust Fan; Light; Wattage
- **GrowConfirmationModal:** Cancel; Confirm & Start
- **GrowPlannerView:** Toggle between week and month view; Cancel; Complete; Next; Previous; Remove; Generate Tasks; Add Task; [done]; Month; [x]; Week
- **GrowRoom3D** (missing in the first list, added on 2026-12-31): Fullscreen; Exit fullscreen, also with Escape; Try Again after a failure; turn, zoom and reset with pointer, touch, arrow keys, plus, minus and Home. It shows temperature, humidity, VPD with its rating and legend, the number of plants, and whether a sensor is connected
- **GrowStatsDashboard:** Share Grow Summary
- **HistoryChart:** Show growth metrics chart; Show substrate metrics chart; Growth; Vitals
- **LeafDiagnosisPanel:** Capture photo with camera; Clear image; Download Model (~15 MB)
- **LogActionModal:** Cancel; Remove Image; Save
- **PlantTagGenerator:** Export PDF; Export plant tags as PDF; Print; Print plant tags
- **ProactiveAlertBanner:** Dismiss
- **AiTab:** Get Advice; Delete response; Edit; Run Proactive Diagnosis
- **MetricsOverviewTab:** Add Reading
- **PostHarvestTab:** Simulate Next Day
- **ProblemTrackerTab:** Cancel; Delete; Save

## Strains

- **AddStrainModal:** Cancel; Description; Genetics; Save; Type Details; Comma-separated, e.g., Earthy, Pine; Cannabinoids; CBD %; CBD Range; e.g., <1%; Flowering Time Range; e.g., 8-9; Flowering Time (weeks); General Information; e.g., Haze x Northern Lights; Grow Data; e.g., 80-120 cm; e.g., 150-200 cm; Profile; Strain Name; e.g., Solar Haze BX1; Comma-separated, e.g., Myrcene; THC %; THC Range; e.g., 18-22%; e.g., Sativa 80% / Indica 20%; e.g., 450 g/m²; e.g., 500 g/plant; Aromas; Dominant Terpenes; Height (Indoor); Height (Outdoor); Yield (Indoor); Yield (Outdoor)
- **AlphabeticalFilter:** All
- **BulkActionsBar:** Delete; Add to Favorites; Remove from Favorites; Clear selection
- **DailyStrains:** Clear search; Dismiss; Edit before adding
- **EditStrainTipModal:** Cancel; Save
- **ExportsManagerView:** Delete; Download Again
- **FilterDrawer:** wks; CBD; Flowering Time; THC; {{count}} Matching Strains; Reset Filters
- **GenealogyView:** Reset genealogy cache (clears corrupted persisted trees); Select a Strain
- **GeneticTrendsView:** Clear search
- **SeedEntryCard:** Use for grow; Decrease quantity; Edit Entry; Increase quantity; Remove seed
- **SeedEntryForm:** Cancel; Remove tag; Save; {{count}} stars
- **SeedVaultPollenLog:** Cancel; Confirm Delete; Viable only; Remove record; Show all; Save
- **SeedVaultStats:** Inventory Overview
- **SeedVaultTab:** Cancel; Confirm Delete
- **SeedVaultToolbar:** Bulk Actions; Delete Selected; Deselect All; Grid view; List view; Select All; Ascending; Descending
- **StrainAiTips:** Experience Level; Focus; Growth Stage
- **StrainDetailView:** Start Growing; View in Genealogy Tree; Explore the genetic lineage of this strain in the genealogy
- **StrainImageGalleryTab:** Close; Full screen strain image
- **StrainLibraryView:** Clear
- **StrainLookupSection:** Clear
- **StrainTipsView:** Delete; Edit; Export; Sort by Date; Group by Strain
- **StrainToolbar:** Export; Add Strain; Advanced Filters; Sort by; Toggle View
- **StrainTreeNode:** {{name}}, {{type}} strain, THC {{thc}}%; Open strain details
- **StrainsViewContent:** Reload Application
- **BreedingSeedsTab:** New Strain Name
- **SeedComponents:** Quality; Clear {{title}}
- **NotesTab:** Redo; Undo
- **ResultCard:** Breeding Lab; Favorites; Similar; Share; Remove from Favorites

## Equipment and calculators

- **EditSetupModal:** Cancel; Name; Pro-Tip; Save; Wattage; Price; Product
- **GrowShopsView:** Clear search; Sort; Visit {{shopName}}
- **GrowTechView:** Clear search
- **HydroMonitorView:** Dismiss
- **SaveSetupModal:** Cancel; Save
- **SeedbanksView:** Clear search
- **SetupCard:** Delete; Edit
- **SetupConfigurator:** Next; Budget; Any other specific requests or information for the AI?; e.g., I need it to be quiet, I already have a tent...; Depth; Specify the dimensions of your grow area.; Grow Space (cm); Save Setup; Start Over; Custom Notes; Try Again; Width; Experience Level
- **WhatIfSandbox:** Reset defaults
- **BudgetCalculator:** EUR; Save this result
- **CalculatorHistoryPanel:** Clear
- **ChemotypeCalculator:** Caryophyllene; CBD; CBG; Limonene; Linalool; Myrcene; Pinene; THC
- **Co2Calculator:** Air Changes; How many times per hour fresh air replaces the room air (det; /h; Current CO2; Target CO2; Optimal enrichment: 1000-1500 ppm. Above 2000 ppm may be har; Save this result
- **ConverterCalculator:** EC (mS/cm); PPM (500 Scale); PPM (700 Scale)
- **CostCalculator:** h/day; €/kWh; Fan Hours/Day; Fan Power (Total); Light Hours/Day; Light Power; Other Equipment Power; Price per kWh
- **HumidityDeficitCalculator:** Relative Humidity; Growth Stage; Air Temperature; Temperature at canopy level (Buck 1981 SVP formula).; Use Sensor Data
- **LightCalculator:** Area Depth; Growth Stage; Area Width
- **LightHangingCalculator:** Save this result; Light Type; PPFD (Photosynthetic Photon Flux Density) in umol/m2/s. Seed; Target PPFD; Light Wattage; Efficiency factor for this light type: {{eff}} umol/s per W.
- **NutrientCalculator:** Delete; Component; e.g., Grow, Bloom; Dose; Reservoir Size
- **TimerScheduleCalculator:** Save this result; e.g. 30; Growth Stage; optional; PPFD at Canopy; e.g. 600; Target DLI
- **VentilationCalculator:** No; Using a Carbon Filter?; Tent Depth; Tent Height; Light Wattage; Higher wattage lights produce more heat, requiring more vent; Tent Width; Yes
- **YieldCalculator:** g/W; Grams per Watt (g/W); Beginners: 0.5-1.0. Intermediate: 1.0-1.5. Advanced: 1.5+.; Total Light Wattage
- **EcPhMonitorTab:** Electrical conductivity — measures total dissolved nutrients; EC Value; Input; Potential of Hydrogen — acidity/alkalinity scale from 0 (aci; pH Value; Plant; Reading Type; Runoff; Water Temp
- **EcPhScheduleTab:** Target EC; Target pH
- **EcPhSubcomponents:** Clear all alerts
- **HydroReadingForm:** Add Reading

## Knowledge

- **AnalyticsDashboardView:** Export CSV
- **DiseaseAtlasView:** All urgencies; Close
- **LearningPathView:** Mark as done; Reset progress
- **LexikonView:** All
- **MentorArchiveTab:** Delete; Edit
- **MentorView:** Start Chat; Select Plant
- **SandboxView:** Delete; Start Scenario; View Results
- **TerpeneEntouragePanel:** Add terpene; Remove

## Settings

- **AboutTab:** View Project on GitHub; Project Info & README; About the App
- **AiModeCard:** AI Execution Mode
- **AiSettingsTab:** Try Again
- **CloudSyncPanel:** Disable Cloud Sync; Copy Key; Hide Key; Show Key; Enable Cloud Sync; Paste Gist URL or ID to restore
- **CommunitySharePanel:** Paste Gist URL or ID
- **CostTrackingSection:** Token limit (0 = off); Reset cost history; Set
- **DefaultsSettingsTab:** Standard feeding.; Standard watering.; Default Grow Setup; Default Journal Notes
- **DesktopUpdateCard:** Cancel download; Check for updates; Download update; Install and restart
- **GeminiSecurityCard:** Remove Key; Clear audit log; Get API Key; Save Key; Validate Key; AI Security (Multi-Model BYOK)
- **GeneralSettingsTab:** Accessibility; Interactivity; Look & Feel
- **GrowCreateModal:** Cancel; New Grow; Optional notes about this grow; e.g. Indoor Winter 2025
- **GrowEditModal:** Cancel; Save; Archive; Confirm Delete; Delete; Optional notes about this grow; e.g. Indoor Winter 2025
- **GrowManagerTab:** Activate; Edit Grow
- **IotSettingsTab:** Enable IoT Sensors; Test Connection; Testing...
- **LocalAiFeaturesCard:** Clear Inference Cache; Persistent Inference Cache; Local AI Telemetry; Model Status Overview
- **LocalAiOfflineCard:** Download models on startup; Preload Offline Models; Preloading...; Local AI Offline Cache
- **NotificationsSettingsTab:** Quiet Hours; Notifications
- **OfflineActionQueuePanel:** Clear queue
- **OpenRouterModelCatalogSection:** Loading models...; Refresh models; Search by model name or ID...; Show more ({{remaining}} remaining)
- **OpenRouterModelRow:** Select; Active; Toggle favorite for {{model}}
- **PlantsSettingsTab:** Auto-Journaling; Simulation Behavior; Environmental Calibration; Advanced Simulation Physics (Expert); Real-Time Engine
- **PrivacySettingsTab:** Remove PIN; Enter 4 digits; Save PIN; Privacy & Security
- **SecretKeyField:** Remove Key; Save Key
- **StrainsSettingsTab:** Advanced Features; Defaults & Behavior; List View Customization
- **VoiceSettingsTab:** Command Reference; Test Voice; Speech Output (Text-to-Speech); Voice Control (Input); Clear; Export; Refresh Stats; Advanced Voice Options; Cloud TTS (optional); Wake-Word Engine
- **BackupRestorePanel:** Backup & Restore
- **CsvExportPanel:** CSV Export
- **DangerZonePanel:** Delete; Danger Zone
- **DataManagementDialogs:** Cancel; Loading...; Erase All Data; Import & Overwrite; Reset All App Data; Reset & Reload
- **GdprPrivacyPanel:** Delete; Export; Loading...
- **GrowExportPanel:** Per-Grow Backup
- **PersistenceSettingsPanel:** Persistence & Snapshotting
- **SetAsideSnapshotPanel:** Saved data set aside
- **SliceResetPanel:** Reset Individual Sections
- **StorageInsightsPanel:** Storage Insights
- **ZipBackupPanel:** ZIP Backup

## Help

- **ScreenshotGallery:** Close

## Shell and navigation

- **Header:** Open Command Palette; Install App; Help; Settings

## Shared parts and dialogs

- **AgeGateModal:** I am 18 or older; I am under 18
- **BrowserSpeechConsentDialog:** Allow and continue; Not now
- **CommandPalette:** Close Command Palette
- **ConfirmModal:** Cancel
- **ConsentBanner:** Accept & Continue; Privacy Policy
- **DataExportModal:** Cancel
- **EditResponseModal:** Cancel; Bold; Italic; List; Name; Save
- **ErrorBoundary:** Reload Application; Try Again; Try Safe Recovery
- **GeoLegalBanner:** I understand
- **GrowBibleExportButton:** Export Grow Bible; Exporting...
- **GrowSetupModal:** Cancel; Circulation Fan; Start Growing; Container; Environment; Flowering mode; Lighting; Pot Size (Liters); Wattage
- **GrowSwitcher:** Active grow: {{name}}
- **InlineStrainSelector:** Close
- **OnboardingModal:** Back; Next; I am 18+ and I agree; I am under 18; Perfect – let's grow! 🎉
- **Pagination:** Page; Next Page; Previous Page
- **ProviderConsentModal:** Confirm; Use local AI instead; View Data Processing Agreement
- **PwaInstallBanner:** Do not show again; Later
- **QRScannerModal:** Confirm
- **ReadAloudButton:** Read aloud
- **ReloadPrompt:** Reload
- **SearchBar:** Clear search
- **Speakable:** Read this section aloud
- **SyncConflictModal:** Keep Local; Use Cloud; View Details
- **TTSControls:** Next; Pause; Play; Stop
- **Toast:** Close
- **UpdateBanner:** Update Now
- **VoiceControl:** Toggle Voice Control
- **VoiceHUD:** No; Yes; Collapse voice HUD; Expand voice HUD
- **WebLlmPreloadBanner:** Dismiss; Cancel download
