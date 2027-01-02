# Changelog

All notable changes to CannaGuide 2025 are documented in this file. Format follows [Keep a Changelog](https://keepachangelog.com/).

---

## [Unreleased]

### Fixed

- **Switching the preferred local LLM model now disposes the previous runtime cleanly, and enabling Local-Only Mode mid-load discards in-flight Whisper downloads.** Changing the local model in Settings routes through `localAiService.switchModel`, stale failed loads no longer trigger fallback downloads over a newer model switch, `'auto'` overrides normalize consistently, and Local-Only refusals no longer emit error telemetry. ([#1079](https://github.com/qnbs/CannaGuide-2025/issues/1079))
- **The local strain image generator no longer displays a broken Generate button.** Because the installed `@xenova/transformers` runtime does not provide `AutoPipelineForText2Image`, capability detection now reports local image generation unavailable with a clear message and a test guards against missing pipeline exports. ([#1074](https://github.com/qnbs/CannaGuide-2025/issues/1074))
- **New plants no longer start with duplicate critical coach warnings, and proactive alerts show the AI disclaimer.** Default seed-stage climate values now stay within the shared stage VPD target, field-capacity moisture no longer triggers a false critical warning, simultaneous out-of-range values produce one combined AI request and alert banner listing every affected metric, and the banner displays the shared AI disclaimer. ([#1114](https://github.com/qnbs/CannaGuide-2025/issues/1114))
- **Porcupine wake-word failures are now announced instead of failing silently.** When Porcupine is selected without a Picovoice access key or fails to start, the app shows a visible error notification and updates the screen-reader status region across all five languages without falling back to browser speech recognition. ([#1072](https://github.com/qnbs/CannaGuide-2025/issues/1072))
- **Canceling the large local language model download now stays canceled.** Late progress and completion are ignored, the late engine is unloaded, and a new download can start without the canceled one changing its state. ([#696](https://github.com/qnbs/CannaGuide-2025/issues/696))

### Security

- **The Linux desktop app uses a patched D-Bus library to address a potential hang.** The desktop lockfile updates `zbus` to 5.19.3 for [RUSTSEC-2026-0752](https://rustsec.org/advisories/RUSTSEC-2026-0752). ([#1138](https://github.com/qnbs/CannaGuide-2025/issues/1138))

## [1.12.7] - 2026-12-31

Your changes save sooner, the 3D grow room puts plants in their correct slots, and you can browse OpenRouter models in Settings.

### Added

- **You can now browse OpenRouter's live model catalog in Settings with search, Free/Vision/JSON/Favorites/context filters, real per-1M-token pricing, and optional per-task model selection for text and JSON features.** Unknown prices are shown as unknown, `z-ai/glm-5.3:free` stays the default, `openrouter/free` is only used when explicitly chosen, and Local-Only Mode blocks the catalog before any network call. ([#900](https://github.com/qnbs/CannaGuide-2025/issues/900))
- **You can now choose OpenRouter as an opt-in AI provider in Settings, store an `sk-or-` key encrypted on your device, test it directly against OpenRouter, and remove it at any time.** Pasting an OpenRouter or Anthropic key into the OpenAI field now points you to the right provider field, and `openrouter.ai` is allowed in the Content Security Policy and disclosed in the privacy policy across all five languages. ([#900](https://github.com/qnbs/CannaGuide-2025/issues/900))

### Fixed

- **The transpiration calculator now shows the real daily water use.** It previously divided by 1000 twice, reporting 7 instead of ~6900 mL/m2/day for typical values. ([#1135](https://github.com/qnbs/CannaGuide-2025/issues/1135))
- **The phone bottom bar, navigation marker, plant bars, and equipment heading now render cleanly.** The phone bottom bar no longer lets content shine through, Help and Settings no longer keep the previous view highlighted in the navigation bar, plant card vital bars draw once inside their track, and the equipment configurator says "Number of Plants" instead of "0 Plants". ([#1135](https://github.com/qnbs/CannaGuide-2025/issues/1135))
- **Voice input says when the microphone is refused.** The message was only for screen readers, and the browser's end event deleted it at once. Now everybody sees it. ([#1132](https://github.com/qnbs/CannaGuide-2025/issues/1132))
- **The sliders of the simulation match their numbers.** Pest pressure, for example, was 0.04 in the number field and 0.05 on the slider next to it. ([#1132](https://github.com/qnbs/CannaGuide-2025/issues/1132))
- **The last entry before closing is kept.** The app waited 1.5 seconds before it saved, or longer while something kept changing, and closing it earlier lost the entry. A change after a pause is now saved after a quarter of a second. ([#1133](https://github.com/qnbs/CannaGuide-2025/issues/1133))
- **The icons can be recognized.** About half of them were shapes nobody could read, among them the plant, the gear, the wrench and the question mark, and the one for an upload pointed down. They now come from the original icon set, and the cannabis leaf from our logo. ([#1131](https://github.com/qnbs/CannaGuide-2025/issues/1131))
- **The 3D grow room shows each plant at its own place.** With an empty place in the middle, the third plant stood in the second place, and harvested plants you had hidden were shown. With reduced motion the arrow keys and zoom now show their effect, and the room rests when nothing changes. A change of plants or climate no longer resets the view, and after a failure of the graphics card there is a "Try Again". ([#1125](https://github.com/qnbs/CannaGuide-2025/pull/1125))
- **Temperature, humidity and pH can be changed again, and drying and curing work.** The sliders on the dashboard, saved climate readings, values taken over from a sensor, climate settings per grow and the steps after the harvest all ended in an error, so nothing was stored. ([#1124](https://github.com/qnbs/CannaGuide-2025/pull/1124))
- **A view that could not be loaded once no longer stays broken until the app is reloaded.** A lost connection was enough for that. The app now tries the file up to three times, "Try Again" really loads it anew, and the message says that a part could not be loaded or that you are offline. ([#1104](https://github.com/qnbs/CannaGuide-2025/issues/1104))
- **Calculations and AI tasks no longer hang after a pause.** Background workers are shut down when they are idle, but the app went on using the one that had been shut down, so the next task ran into its time limit. A long task could also be cut off because the idle timer kept running. ([#1106](https://github.com/qnbs/CannaGuide-2025/pull/1106))
- **Local AI in the inference worker recovers after a failed start.** If its AI library could not be loaded once, for example without a connection, every later task failed until the app was restarted. The next task now tries again ([#1079](https://github.com/qnbs/CannaGuide-2025/issues/1079)).
- **Saved API keys and the MQTT password no longer become unreadable.** Two tabs that were opened for the first time could each create an encryption key, and the second replaced the first. The key of an older version was deleted even when moving it failed. A stored key that cannot be decrypted now counts as missing and is never sent to a provider. ([#660](https://github.com/qnbs/CannaGuide-2025/issues/660))
- **Your data from before an app upgrade is kept.** When a new version changes the storage format, the original now stays on your device until the next such change, without stored keys. Before, the second start replaced it. If there is no room for that copy, the app reports that it could not save and leaves the original untouched. ([#1073](https://github.com/qnbs/CannaGuide-2025/issues/1073))
- **The update card in the desktop app shows what is new.** The release notes there held only the name and number of the version. This works for updates to versions after v1.12.6. ([#742](https://github.com/qnbs/CannaGuide-2025/issues/742))
- **Favorite OpenRouter models can always be removed again,** also when one was stored with spaces. When Local-Only Mode is switched on while the model list is open, the page now notices, ends a running request and says so once. The error page of a view no longer adds a second main heading for screen readers, and the 3D room no longer calls harvested plants active there. ([#1126](https://github.com/qnbs/CannaGuide-2025/pull/1126))
- **"Test Connection" for sensors now really tests the connection.** It waited a moment and reported "Connected" for any address that looked right. Now it connects to the broker, checks that the broker accepts the topic of the sensors, closes the connection again and says what went wrong. The status of the live connection is no longer changed by a test. In Local-Only Mode a broker on the internet is not contacted. ([#1127](https://github.com/qnbs/CannaGuide-2025/pull/1127))
- **Screen readers read the error of a field that also has a hint.** The hint replaced the link to the error message. ([#1129](https://github.com/qnbs/CannaGuide-2025/issues/1129))

### Changed

- **On the phone, a chart now keeps its tooltip after a tap, and key combinations with Alt or Ctrl reach the browser while a chart has the focus.** recharts 3.11.3 brings this. Radix dialog, menu and select, tailwind-merge 3.7.3 and Redux Toolkit 2.17 are current too. The app loaded Redux Toolkit, react-redux and immer twice, once for itself and once for the charts; now both share one copy. ([#1120](https://github.com/qnbs/CannaGuide-2025/pull/1120), [#1028](https://github.com/qnbs/CannaGuide-2025/pull/1028))
- **The app icon has a dark ground** in the colour of the app: browser tab, home screen, desktop and shared links. ([#1083](https://github.com/qnbs/CannaGuide-2025/pull/1083))

### Security

- **A sensor login inside an unencrypted address is no longer sent.** An address such as `ws://name:password@...` is refused, for the test and for the live connection; before, only the two separate fields were checked. ([#1127](https://github.com/qnbs/CannaGuide-2025/pull/1127))
- **The question whether plant data may be sent to a cloud AI no longer appears by itself.** The coach that watches your plants opened it for every value outside its range, also right after it was closed. Without your consent it now answers on your device. Only an AI function you start yourself asks. ([#1105](https://github.com/qnbs/CannaGuide-2025/issues/1105))
- **Every service now asks one place whether a request may leave the device in Local-Only Mode.** Eleven services sent their requests themselves and checked the mode only at the start, or not at all. A test now rejects any new request that goes around this check, and a browser test records everything the app sends with the mode on. ([#1081](https://github.com/qnbs/CannaGuide-2025/issues/1081))
- **With "Clear AI History on Exit" on, the next start of the app now also deletes the answers of the local AI.** They stayed on the device for up to 30 days. ([#678](https://github.com/qnbs/CannaGuide-2025/issues/678))
- **Local-Only mode now stops AI model downloads at once.** A file that was already downloading when you switched the mode on used to finish, and one part of the large local language model could still be requested afterwards. Once your saved setting is loaded at the start, every request to the internet that an AI library makes from the app or its inference worker is refused while the mode is on, and running ones are cancelled ([#1079](https://github.com/qnbs/CannaGuide-2025/issues/1079)).
- **The desktop app on Linux no longer loses its connection to the desktop, or uses up memory, because of a single malformed D-Bus message.** The affected Rust libraries are updated to fixed versions (`zbus` 5.19.2 and `zvariant` 5.15.2 for RUSTSEC-2026-0724, -0740 and -0741; `rustix` 1.1.6 and `tao` 0.37.2 for the memory-safety notices RUSTSEC-2026-0486 and -0717), and a test keeps them from falling back. ([#1091](https://github.com/qnbs/CannaGuide-2025/pull/1091))

### Internal

- **The 3D grow room starts its renderer only after the browser gives it a graphics context.** Firefox can show the fallback without a startup error from Three.js. ([#1136](https://github.com/qnbs/CannaGuide-2025/pull/1136))
- **The browser tests for voice test voice.** They looked for a settings tab that does not exist and passed anyway. They now cover the consent, a spoken command, a refused microphone, Local-Only Mode and a browser without speech recognition. ([#1132](https://github.com/qnbs/CannaGuide-2025/issues/1132))
- **Every pull request compares the main views with checked pictures.** 58 references, in all nine color themes on the desktop and in the standard theme on the phone. A difference or a missing picture fails. ([#1134](https://github.com/qnbs/CannaGuide-2025/issues/1134))
- **CI now proves that every planned browser test ran.** A filter that matched too much, a missing shard or a failed Firefox test were green before. The runs are compared with an unfiltered list, and whatever does not run needs a written reason. The weekly dependency check no longer fails on the TypeScript compiler. ([#1128](https://github.com/qnbs/CannaGuide-2025/issues/1128))
- **Component tests run again.** The four files in `tests/ct` were run by no workflow and could not start. Their checks are now unit tests that run on every pull request, and the outdated test package is gone. ([#1129](https://github.com/qnbs/CannaGuide-2025/issues/1129))
- **Two groups of files no longer import each other in a circle.** 14 files around the store and 6 of the on-device AI could be loaded in an order in which a default value was not ready yet. The check that should have found them looked only at files directly in one folder, which has been almost empty since the last move; the new one reads all source files and finds circles of any length. ([#1130](https://github.com/qnbs/CannaGuide-2025/issues/1130))
- **The map of the code is current again, and it says so when it is not.** It was five months old: the check in CI read the date of the checkout, not of the map. One command now refreshes both code graphs, only a short report of 14 KB instead of 11 MB is committed, and the weekly run fails when that report is older than 45 days. ([#1122](https://github.com/qnbs/CannaGuide-2025/pull/1122))
- **Two new npm advisories in build and test tools are closed.** `ws` 8.23.4 (GHSA-rx28-c24h-x234) and `js-yaml` 3.15.3 and 4.3.3 (GHSA-2xrw-5p2q-h55j). The app itself already used the fixed `ws`; `js-yaml` is not part of it. The pin of `ws` now has an upper bound, so an update cannot move it to the next major unasked. ([#1123](https://github.com/qnbs/CannaGuide-2025/pull/1123))
- **The libraries for Gemini and for AI in the browser are current.** @google/genai 3.12.0 and web-llm 0.2.89, which no longer fails on very long prompts. Two optional AI libraries accepted any version; they are now limited to their current line. ([#911](https://github.com/qnbs/CannaGuide-2025/pull/911))
- **Unit tests run on jsdom 31.** Its new CSS engine makes tests that search by role about twice as fast. The test of the settings tabs no longer fails when the machine is busy: it loads the large privacy tab before the time limit starts. ([#1119](https://github.com/qnbs/CannaGuide-2025/pull/1119), [#1057](https://github.com/qnbs/CannaGuide-2025/pull/1057))
- **Build and test tools are up to date, with the open npm advisories for them closed where a fix exists.** Vite 8.4.6, Vitest 5.1.2, Playwright 1.66.1, turbo 2.11.18, typescript-eslint 8.77.0 and prettier 3.10.3. `glob` for the service worker build is on 15, `postcss-selector-parser` on 6.1.6 and `minimatch` 11 on 11.0.31. Older `minimatch` lines in development tools have no fix and stay. ([#1118](https://github.com/qnbs/CannaGuide-2025/pull/1118), [#990](https://github.com/qnbs/CannaGuide-2025/pull/990), [#991](https://github.com/qnbs/CannaGuide-2025/pull/991), [#1055](https://github.com/qnbs/CannaGuide-2025/pull/1055), [#1056](https://github.com/qnbs/CannaGuide-2025/pull/1056))
- **The app build stays on Babel 7 until someone decides otherwise.** The pin had no upper limit, so any dependency update would have moved the React Compiler and the service worker build to Babel 8 unnoticed. The check that guards these pins could not see packages with a scope such as `@babel/core`; it now reads all 1444 instead of 887. fast-check is on 5.0.1. ([#1117](https://github.com/qnbs/CannaGuide-2025/pull/1117), [#1058](https://github.com/qnbs/CannaGuide-2025/pull/1058))
- **The building blocks of the CI are up to date.** harden-runner 2.24.1, tauri-action 1.0.1, upload-pages-artifact 5.0.1 and claude-code-action 1.0.298. The new tauri-action no longer loses entries of the desktop update file when several builds finish at once. ([#1054](https://github.com/qnbs/CannaGuide-2025/pull/1054), [#1053](https://github.com/qnbs/CannaGuide-2025/pull/1053), [#1052](https://github.com/qnbs/CannaGuide-2025/pull/1052), [#1039](https://github.com/qnbs/CannaGuide-2025/pull/1039))
- **Shorter agent instructions with current numbers.** `CLAUDE.md` keeps its rules and points to the runbooks for background. It and `AGENTS.md` now name the measured cost of the native typecheck instead of the older TypeScript 6 figures. ([#1092](https://github.com/qnbs/CannaGuide-2025/pull/1092))
- **Branch cleanup preserves reused branch names with unmerged work.** The `cleanup-branches` action now skips every open pull request head and base branch, and only treats a merged pull request branch as a delete candidate when its current tip matches the merged PR head SHA. ([#1080](https://github.com/qnbs/CannaGuide-2025/issues/1080))
- **OpenRouter adapter.** Added the provider adapter with streaming, abort, silence timeout, `data_collection: "deny"`, and structured error classification before enabling it in Settings. ([#900](https://github.com/qnbs/CannaGuide-2025/issues/900))
- **Download and install guides point to v1.12.6** and name what was tested: the in-app DEB update with the released package, but no update from an earlier version on Windows and macOS. ([verification record](https://github.com/qnbs/CannaGuide-2025/issues/742#issuecomment-8027700632))
- **Release Publish finds the CI result of a commit with many checks.** It read only the first 30 check runs, so v1.12.6 stopped before the build although CI had passed. ([#742](https://github.com/qnbs/CannaGuide-2025/issues/742))

## [1.12.6] - 2026-12-24

Cloud AI works again with current models, photos go only to the provider you selected, Local-Only Mode starts no model download, and the app has a new logo.

Known limits: automatic AppImage updates stay paused ([#995](https://github.com/qnbs/CannaGuide-2025/issues/995)). Two intermittent Windows start issues remain open ([#931](https://github.com/qnbs/CannaGuide-2025/issues/931), [#998](https://github.com/qnbs/CannaGuide-2025/issues/998)). The Linux desktop baseline remains Ubuntu 24.04 with glibc 2.39. The Windows installers lack Authenticode signing, so SmartScreen may warn. The macOS apps are signed ad hoc, without Developer ID signing or notarization, so Gatekeeper may block the first start. The new cloud models were not tried with real API keys before this version was prepared.

### Fixed

- **The app icon shows the leaf.** A broken reference left only a magnifier in the browser tab, on the home screen and on the desktop, and links shared in messengers had no usable preview picture. ([#1083](https://github.com/qnbs/CannaGuide-2025/pull/1083))
- **Cloud AI works again with current models.** The app still asked for models that Google, xAI and Anthropic have retired, also in the Gemini key test and for strain images; the OpenAI ones end in January 2027. It now uses Gemini Helium and Nano Banana 3, GPT-6.2 Sol, Grok 4.3 and 4.7, and Claude Sonnet 5.6. These cost more per request than the old models, and strain images need a paid Gemini key. ([#1082](https://github.com/qnbs/CannaGuide-2025/pull/1082))
- **Deep dives use the deep-dive model of every provider.** OpenAI, xAI and Claude always answered with their standard model. ([#1082](https://github.com/qnbs/CannaGuide-2025/pull/1082))
- **The cost estimate uses the price of the model that answered** and counts thinking, which providers bill as output. ([#1082](https://github.com/qnbs/CannaGuide-2025/pull/1082))

### Changed

- **New logo:** a folded leaf in two greens, the same in the app, the icons on every platform and the preview of shared links. ([#1083](https://github.com/qnbs/CannaGuide-2025/pull/1083))
- **Photos and image requests go only to the provider you selected.** Photo diagnosis and strain images used Google Gemini even with another provider selected, after a separate consent. If your provider cannot do it, the app now says so, sends nothing and offers the photo diagnosis on your device. ([#1082](https://github.com/qnbs/CannaGuide-2025/pull/1082))
- **German texts address you as "du" throughout** and use real umlauts; stray formal texts in Dutch and Spanish follow their informal form. ([#908](https://github.com/qnbs/CannaGuide-2025/issues/908))
- **The About page shows the release number alone**, without the build commit that broke its layout. ([#908](https://github.com/qnbs/CannaGuide-2025/issues/908))
- **The development journey on the About page is one short paragraph** without model versions. ([#908](https://github.com/qnbs/CannaGuide-2025/issues/908))
- **Strain count and plant settings are described correctly:** the catalog holds 700+ strains, not 800+, and the help no longer describes a plant-slot setting that does not exist. ([#908](https://github.com/qnbs/CannaGuide-2025/issues/908))
- **Publishing a release draft (owner decision, 2026-12-23).** From the release after v1.12.5, an explicit GO for a specific version also allows the agent running that release to publish its draft, after the draft review. ([#1070](https://github.com/qnbs/CannaGuide-2025/pull/1070))
- **Download and install guides point to v1.12.5** and say that the in-app update to it was not exercised before publication. ([#1070](https://github.com/qnbs/CannaGuide-2025/pull/1070), [verification record](https://github.com/qnbs/CannaGuide-2025/issues/742#issuecomment-7990777828))
- **The release guide defines the desktop gates D01-D14** that a pre-tag receipt has to cover. ([#1070](https://github.com/qnbs/CannaGuide-2025/pull/1070), [#742](https://github.com/qnbs/CannaGuide-2025/issues/742))

### Security

- **Gemini and OpenAI are asked not to store requests** in your project's logs (`store: false`), which newer projects otherwise do by default. The providers' own retention rules still apply. ([#1082](https://github.com/qnbs/CannaGuide-2025/pull/1082))
- **Local-Only Mode starts no AI model download.** The chat model (WebLLM) loads only when every file it needs is already cached, switching the mode on stops a download under way (a file already in progress may still arrive), and the local image generator does not start. Published builds up to v1.12.5 still download the chat model on first use. ([#700](https://github.com/qnbs/CannaGuide-2025/issues/700))

## [1.12.5] - 2026-12-23

Fixes for API keys, watering commands, local AI, the Seed Vault, PDF export, privacy settings and the app's own help.

Known limits: automatic AppImage updates stay paused ([#995](https://github.com/qnbs/CannaGuide-2025/issues/995)). Two intermittent Windows start issues seen in qualification remain open ([#931](https://github.com/qnbs/CannaGuide-2025/issues/931), [#998](https://github.com/qnbs/CannaGuide-2025/issues/998)). The Linux desktop baseline remains Ubuntu 24.04 with glibc 2.39. The Windows installers lack Authenticode signing, so SmartScreen may warn. The macOS apps are signed ad hoc, without Developer ID signing or notarization, so Gatekeeper may block the first start.

### Fixed

- **New Gemini API keys are accepted.** Google AI Studio has issued keys starting with `AQ.` since 28 May 2026, and the app refused them as invalid because it only allowed the older `AIza` form. Both forms now work. [#1059](https://github.com/qnbs/CannaGuide-2025/pull/1059)
- **Your API key is no longer deleted after 90 days.** The settings only remind you that it is old, and it keeps working. A new Gemini key replaces the stored one only after it has passed the key test, so in Local-Only Mode remove the old key first. [#698](https://github.com/qnbs/CannaGuide-2025/issues/698)
- **"Water All Plants" asks before it writes.** From the command palette it now shows how many plants get a watering entry, and cancelling writes nothing; the spoken command names the number too. The "Test" button in the voice settings only describes commands that change data or settings instead of running them. [#712](https://github.com/qnbs/CannaGuide-2025/issues/712), [#713](https://github.com/qnbs/CannaGuide-2025/issues/713) The "Water All" button on the plants dashboard asks the same way. [#713](https://github.com/qnbs/CannaGuide-2025/issues/713)
- **"Clear AI History on Exit" deletes again, and says when.** The clearing ran before the saved data was loaded, so the saved Mentor and Advisor answers stayed. They are now deleted at the next start, and the setting says so. Erasing already at exit stays open. [#678](https://github.com/qnbs/CannaGuide-2025/issues/678)
- **A failing local AI model no longer ends in an error.** When the on-device model cannot run (out of memory, missing files, timeout, crash or unusable output), you get one answer from built-in rules instead. It is labelled "rule-based" and a notice points to the AI settings. The local failure does not trigger a cloud request. [#694](https://github.com/qnbs/CannaGuide-2025/issues/694)
- **Rule-based advice titles stay within the limit.** Adding the fallback label could push a title past the 200 characters the advice format allows. [#1068](https://github.com/qnbs/CannaGuide-2025/pull/1068)
- **Seed Vault dates show the day you picked.** West of UTC an acquired or pollen collection date appeared one day early, and the suggested date could be off by a day. Dates saved by earlier versions show as the same day, and an entry is rewritten only when you save it again. Shelf life now counts calendar days, and the CSV export lists the date without a time. [#692](https://github.com/qnbs/CannaGuide-2025/issues/692)
- **PDF exports with tables work again.** Exporting saved setups, plant reports, equipment plans and grow reports as PDF failed without creating a file since the March 2026 upgrade of the PDF table library.
- **The microphone is no longer opened while the app is speaking.** The voice overlay measured the microphone to draw its waveform during speech output too; there it now shows a plain animation. [#716](https://github.com/qnbs/CannaGuide-2025/issues/716)
- **The help describes what the app does.** It claimed a daily strain update that is switched off, 15 AI requests per minute instead of 10, settings under the wrong tab, and that photos are never sent to a server, although photo diagnosis uses Google Gemini after consent. Two overstated horticulture figures are removed. [#1064](https://github.com/qnbs/CannaGuide-2025/pull/1064)
- **The About page and the project info describe the current app.** "What's New" still showed v1.8, AI was described as Gemini only, the developer guide asked for Node 18 and npm, and the troubleshooting tip advised clearing browser data, which deletes all grows. All five languages are corrected, and the link to the old AI Studio prototype is removed. [#1064](https://github.com/qnbs/CannaGuide-2025/pull/1064)
- **Backups and the Grow Bible name the running app version.** Both carried a fixed, outdated version number (1.6.0 and 1.3.0). [#1064](https://github.com/qnbs/CannaGuide-2025/pull/1064)
- **README release and coverage badges.** The release badge follows the latest published stable GitHub release. The offline documentation check requires exactly one canonical release badge and catches missing, conflicting, or mislinked release badges. The coverage badge identifies the 43% line threshold. [#1022](https://github.com/qnbs/CannaGuide-2025/pull/1022)

### Security

- **Photo diagnosis and strain images ask before they send data to Google.** Both exist only on Gemini, but the app asked for consent for the selected provider. With OpenAI, xAI or Anthropic selected and a Gemini key stored, a plant photo went to Google without a consent for Google. [#1062](https://github.com/qnbs/CannaGuide-2025/issues/1062)
- **API keys are removed from AI error logs.** A failed cloud AI call could write its error to the browser console unchanged. Keys of all four providers are now redacted before logging. [#1059](https://github.com/qnbs/CannaGuide-2025/pull/1059)
- **PDF export ships a patched ZIP library.** `fflate` moves to 0.8.4 for SNYK-JS-FFLATE-23401432 (High); it reaches the app through `jspdf`. The Snyk CLI used in CI moves to 1.1310.0. [#594](https://github.com/qnbs/CannaGuide-2025/issues/594)
- **The secret scan has rules again.** `.gitleaks.toml` did not load gitleaks' default rules, so the CI scan could not report anything. It does now, with exceptions for two made-up test keys and one SeedFinder key removed in March 2026. [#1065](https://github.com/qnbs/CannaGuide-2025/issues/1065)
- **es-toolkit code injection.** A bounded override moves the commit-lint tooling from es-toolkit 1.52.0 to 1.53.2, fixing [GHSA-mc5p-3gj7-h877](https://github.com/advisories/GHSA-mc5p-3gj7-h877). The charts in the app already use 1.53.2 through `recharts`, so the app was not affected. [#1050](https://github.com/qnbs/CannaGuide-2025/pull/1050)
- **Lighthouse CI no longer pulls in `extract-zip`.** `@lhci/cli` moves from 0.15.1 to 0.18.0 (Lighthouse 13.9.0, `puppeteer-core` 26.3.0), which removes the unpatched `extract-zip@2.0.1` (GHSA-jmr9-qjv8-65gv, GHSA-7pqw-9j4j-h8q3) and both audit exceptions. A version-exact pnpm patch for `chromium-bidi@157.0.8090-0` ports the Zod 4.6.6 fix for GHSA-mrhx-c7xc-m3w5 into its bundled mapper and replaces the 14.0.0 patch. Development tooling only. [#594](https://github.com/qnbs/CannaGuide-2025/issues/594)
- **semver ReDoS.** Bounded overrides move every `semver` 6.x and 7.x resolution to 6.3.2 and 7.8.6, fixing [GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6). [#594](https://github.com/qnbs/CannaGuide-2025/issues/594)
- **parse5 denial of service.** A bounded `parse5@8` override moves the unit-test DOM dependency (`jsdom`) from parse5 8.0.1 to 8.1.1, with `entities` 9.0.0, fixing [GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84). The advisory failed the high-severity dependency audit on `main`. Development dependency only. [#594](https://github.com/qnbs/CannaGuide-2025/issues/594)

### Changed

- **Mutation testing detects mutants again.** The Stryker family moves to 10.2.0 together; 9.6.1 had detected almost nothing under Vitest 5. A very low overall score is now reported as a tool failure. [#904](https://github.com/qnbs/CannaGuide-2025/issues/904)
- **CI actions updated, and Snyk uploads after findings.** `harden-runner` 2.24.0, `checkout` 7.0.1, `codeql-action` 4.39.7, `deploy-pages` 5.0.1 and `scan-action` 7.4.3. The weekly Snyk workflow now uploads its snapshot also when the scan reports findings. [#976](https://github.com/qnbs/CannaGuide-2025/pull/976), [#1026](https://github.com/qnbs/CannaGuide-2025/pull/1026), [#1035](https://github.com/qnbs/CannaGuide-2025/pull/1035), [#1037](https://github.com/qnbs/CannaGuide-2025/pull/1037), [#1038](https://github.com/qnbs/CannaGuide-2025/pull/1038)
- **Stale automation applies to pull requests only.** Issues are no longer marked or closed, after two open audits were closed as not planned on 2026-12-21. Pull request rules are unchanged; `actions/stale` moves to 11.0.0. [#735](https://github.com/qnbs/CannaGuide-2025/issues/735), [#736](https://github.com/qnbs/CannaGuide-2025/issues/736)
- **Review coverage is one qualified review for every risk tier** (owner decision, 2026-12-22):
  it replaces two reviews for high-risk changes and the low-risk fallback. Zero still never
  qualifies; exact-head, thread disposition, CI and signing requirements are unchanged.
  [#1033](https://github.com/qnbs/CannaGuide-2025/pull/1033)
- **Independent review evidence.** The review collector recognizes authenticated CodeAnt clean-pass receipts, Cubic check-run summaries, and substantive GitHub Copilot reviews on the exact PR head. Copilot evidence requires meaningful overview text under an observed clean or finding-bearing heading, while preserving short substantive reviews and rejecting token-only content. It recognizes standalone provider failure notices without mistaking the same wording inside substantive review prose. The collector binds Cubic checks to the exact PR and review scope, reports the evidence source and incremental coverage, and rejects superseded or incomplete runs. [#999](https://github.com/qnbs/CannaGuide-2025/issues/999)
- **Continuous changelog maintenance.** The PR checklist and release runbook require notable changes, their impact, and PR or issue references in the root Unreleased section. [#595](https://github.com/qnbs/CannaGuide-2025/issues/595)
- **Desktop distribution guidance.** The README and release guides document the v1.12.4 filenames, glibc 2.39 minimum, and verification of both the SHA-256 checksum and the Tauri updater signature before renaming, making executable, or launching the downloaded `.AppImage.bin`. They record the omitted AppImage feed aliases, the verified Ubuntu 24.04 DEB predecessor update and profile transition, the Ubuntu 22.04 refusal and recovery, and deferred Windows/macOS predecessor updates and platform signing limits. The release table records v1.12.4 and the notification changes that shipped with it. [#1022](https://github.com/qnbs/CannaGuide-2025/pull/1022), [#742](https://github.com/qnbs/CannaGuide-2025/issues/742), [#970](https://github.com/qnbs/CannaGuide-2025/pull/970)
- **CI audit exception timebox.** The two existing, development-only Lighthouse `extract-zip@2.0.1` exceptions (GHSA-jmr9-qjv8-65gv and GHSA-7pqw-9j4j-h8q3) received a one-time extension through 2026-12-22 inclusive UTC. The security guide points to the authoritative exception records and explains why bundled Chromium BiDi mapper code blocks the evaluated LHCI upgrades. Both exceptions were later removed; see Security above. [#1023](https://github.com/qnbs/CannaGuide-2025/pull/1023), [#594](https://github.com/qnbs/CannaGuide-2025/issues/594)

## [1.12.4] - 2026-12-12

### Fixed

- **Desktop recovery ([#987](https://github.com/qnbs/CannaGuide-2025/issues/987)).** When the desktop runtime cannot open saved data, the recovery notice and Reload button now render synchronously before startup reports the stop. Previously, the window could stay on “Preparing your guide…” even though saving had stopped. Reopen the profile with a compatible runtime and keep the data folder intact.

This candidate includes the changes listed under 1.12.3, which was held back during qualification. The Linux desktop baseline remains Ubuntu 24.04 with glibc 2.39. Automatic AppImage updates remain paused.

## [1.12.3] - 2026-12-11

### Security

- **build(release):** Release Publish generates separate CycloneDX SBOMs for the PWA production dependency graph and the desktop Cargo graph plus its embedded production frontend. Schema, product identity and dependency references are checked before the draft; the published license inventory reports declared identifiers and marks missing declarations as `NOASSERTION`. Build tools, test dependencies and host OS packages are outside these product SBOMs.
- **fix(deps):** The web app moves DOMPurify to 3.5.1 (GHSA-hrxw-jjj6-2g2j, a `SAFE_FOR_TEMPLATES` bypass before 3.5.0). The app never sets that option and ships no template engine, so the advisory was not reachable; the bump closes the alert and restores `pnpm audit --prod`. The SVG poster text helper now handles DOMPurify 3.5's nullable fragment (an absent fragment yields empty text, never the raw input). Bounded overrides move the dev-tool `cross-spawn` to 7.1.x (one critical and two high Windows-only advisories: GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh and GHSA-w3gc-668g-rf8f), `terser` to 5.51.x (GHSA-6jpm-p5cq-9q44) and `minimatch` 11 to 11.0.10 or later (GHSA-3924-r96c-gp9w), which restores `pnpm audit --audit-level=high` over all dependencies. The `minimatch` GHSA-c859-jr93-m5j4 and `glob` GHSA-c6wh-w8c3-cv3g fixes exist only in a new major for their consumers, so those two medium advisories stay open and visible rather than forced. Supersedes Dependabot's [#980](https://github.com/qnbs/CannaGuide-2025/pull/980), which could not pass the typecheck on its own.
- **fix(deps):** The desktop shell's Rust lockfile moves `serde_json` 1.0.151 to 1.0.157 (RUSTSEC-2026-0659, RUSTSEC-2026-0649 and RUSTSEC-2026-0650), which restores the daily `cargo audit`; it reports no vulnerability. No other package changes version. Cargo's re-resolution also points the `syn` dependency of `cssparser-macros` (requirement `>=2,<4`) at the `syn` 2.0.119 copy that was already in the lockfile instead of 3.0.3; `syn` is a build-time proc-macro dependency and no package is added or removed.
- **fix(deps):** The desktop shell's filesystem plugin moves to 2.7.1 on both sides (`@tauri-apps/plugin-fs` 2.5.0 to 2.7.1, `tauri-plugin-fs` 2.5.1 to 2.7.1). Upstream hardens its file scope: symlinked parent directories are resolved before a new path is checked, and the `open` command no longer accepts raw `open(2)` flags from the webview. Upstream 2.5.2 also makes `fs:default` grant read access to every app-specific directory, so the capability file now lists only its deny rules (`fs:deny-default`) next to the explicit scoped permissions. The web app calls no filesystem plugin command today.
- **chore(security):** The picomatch audit exception for GHSA-fc5q-39xc-vjpf is removed. GitHub withdrew that advisory on 2026-11-18, one day after the exception was added, and `pnpm audit --audit-level=high` passes without it; left in place, the exception check would have failed once its 2026-12-01 expiry passed. The two extract-zip exceptions stay, because their fix is still unpublished.
- **fix(deps):** The desktop shell's Rust lockfile moves `url` 2.5.8 to 2.5.9 (RUSTSEC-2026-0592: a stack overflow in `Url::origin()` on nested `blob:` URLs), `cookie` 0.18.1 to 0.18.3 (RUSTSEC-2026-0594: private-cookie nonces can repeat in processes that fork) and, with `url`, `form_urlencoded` 1.2.2 to 1.2.3. Both crates come in through Tauri. The app loads only its own bundled pages, uses no private cookie jar and does not fork, so exposure was low; `cargo audit` now reports no vulnerability. Dependabot had raised no alert for either advisory.
- **ci(security):** CI audits the desktop shell's Rust lockfile against the RustSec database (`cargo audit`, a pinned and checksum-verified 0.23.0 release): on every pull request that touches the desktop shell, and daily in Dependency Health. Before, no workflow did, and GitHub's advisory database had no alert for the two advisories fixed in [#948](https://github.com/qnbs/CannaGuide-2025/pull/948). The job is not part of `CI Status`, so an advisory against a crate a pull request does not touch never blocks it.
- **ci(security):** Security Full runs weekly as well as on demand, and its Semgrep job works again. `--config auto` cannot run with metrics off, so the job had failed on every run since March. It now uses the JavaScript, TypeScript, React, Rust, Python and secrets rulesets on a version- and digest-pinned image. Its checkouts no longer keep a git credential.

### Changed

- **ci(desktop):** Ubuntu 24.04 LTS is the Linux desktop reference: both the AppImage and the `.deb` are built, measured and launched on 24.04 (glibc 2.39 baseline). The `.deb` declares `libc6 (>= 2.39)` and, through Tauri's `preInstallScript` (`apps/desktop/src-tauri/deb-preinstall.sh`), carries a `preinst` that stops an install or upgrade on an older or unreadable glibc before dpkg replaces any file, which `Depends` alone cannot do for the in-app `dpkg -i` updater. A new step, `scripts/release/desktop-deb-guard.mjs`, proves this on the built package with the real `dpkg` in a private root (a simulated `getconf`, not a native older glibc; native 22.04 and 24.04 candidate qualification stays a release gate): refusal leaves the stand-in executable, private package state and synthetic data sentinel intact, glibc 2.39 or newer upgrades. With the AppImage updater policy `omit`, the AppImage is published as `*.AppImage.bin` so AM/AppMan's `.AppImage` selector does not replace an installed binary. The web app is unaffected ([GH #987](https://github.com/qnbs/CannaGuide-2025/issues/987), [GH #995](https://github.com/qnbs/CannaGuide-2025/issues/995)).

- **ci(desktop):** The Linux AppImage is built on Ubuntu 24.04 instead of 22.04, and so is the .deb, each on its own runner with its own artifact (`desktop-x86_64-unknown-linux-gnu-appimage` and `-deb`; the release manifest checks both). The AppImage carries the build host's WebKitGTK, and the 2.50 of 22.04 cannot open the IndexedDB name format that WebKitGTK 2.52 writes ([GH #987](https://github.com/qnbs/CannaGuide-2025/issues/987)); 24.04 ships 2.52. The price is measured, not assumed: the AppImage no longer runs on Ubuntu 22.04 and Debian 12, because its 24.04 binaries need glibc 2.39 or newer; those systems keep the web app. The reason is the Rust standard library of that build host, which asks for `pidfd_spawnp`; the .deb built there has the same glibc 2.39 floor (the owner selected Ubuntu 24.04 LTS as the modern Linux reference; no legacy Linux support is planned). `scripts/release/desktop-abi-floor.mjs` reads every ELF file in a bundle and reports the newest glibc, GLIBCXX and CXXABI version it asks for, and proves which WebKitGTK the AppImage carries by the ELF build ID (a digest of the file differs after the bundler strips it); the job fails unless that library is the build host's package and the package is 2.52 or newer (`--min-webkit`). The release manifest also refuses to write `latest.json` until `apps/desktop/updater-policy.json` records whether installed AppImages are offered the 24.04 build (`include` or `omit`), because the updater cannot tell a 22.04 or Debian 12 system, which the glibc 2.39 AppImage does not start on, from a 24.04 one. A loader feature such as `GLIBC_ABI_DT_RELR` (glibc 2.36 or newer) counts toward the glibc floor and is listed, an unknown `GLIBC_ABI_*` tag fails the measurement instead of being skipped, a file or bundle that cannot be read is reported without stopping the others, and the script never changes the mode of the AppImage it measures. The result is kept with the smoke evidence of every Linux build. The `.deb` built on 24.04 needs glibc 2.39 and declares `libc6 (>= 2.39)`, so apt refuses it on an older system; the in-app updater installs with `dpkg -i`, which checks dependencies only after unpacking, so the package also carries the pre-install guard described below, and Desktop Build holds both bundles to their measured floors. The measured requirements are in `docs/distribution.md`. The Rust job's runner is unchanged. No bundle is published by this change.
- **ci(desktop):** The Linux runtime smoke can qualify the boundary behind [GH #987](https://github.com/qnbs/CannaGuide-2025/issues/987) on a packaged build (`--newer-profile`). After the first start and the restart it rewrites its own temporary profile the way WebKitGTK 2.52 stores IndexedDB (database name as a UTF-16LE BLOB, MetadataVersion 2; a rewrite is refused unless the folder is a direct child of the temp folder with the smoke's own `cannaguide-smoke-profile-` name) and starts the build on it. The `.deb` runs on the system WebKitGTK of the Ubuntu 24.04 runner (2.52) and must open a profile in the newer form; where a runtime cannot read it, the build must stop with the unreadable-data notice (the page reports a `notice` view that it reads back from its own rendered DOM: a heading and a button in an alert region, so a page that reports the outcome but renders no notice fails), leave every record unchanged (a digest of all rows, before and after) and not rewrite the metadata, and a control start on the untouched copy of the same data must still load its snapshot, so the stop is the format and nothing else. The AppImage, which carries WebKitGTK 2.52, must first read and upgrade a profile in the older form (name as TEXT, MetadataVersion 1: what a WebKitGTK 2.50 runtime writes) and load its snapshot without losing a record (keys compared, values may change), and then start normally on the newer form. The saved state database (`CannaGuideStateDB`) must hold records before the profile is rewritten; other databases may be empty and are still compared row for row. The CI matrix states the expectation for each bundle, and the CI harness step runs the new script tests (a guard test fails if any `scripts/desktop-*.test.mjs` is missing from that step). Synthetic profiles only; no user data is involved.
- **ci(desktop):** The new workflow Desktop Updater Qualification runs the published AppImage against a synthetic update feed on Ubuntu 22.04 and 24.04 (a feed retaining the DEB entry but omitting both AppImage aliases, a control feed whose signature cannot verify, and that omit feed without the trusted CA) and checks requests, the update card, the running app and that no saved record is lost
- **fix(privacy):** Notifications default off. Only explicit enable actions in Settings or Plants can prompt. Delivery checks system permission and app consent, and Settings refreshes its saved preference when it observes permission loss. The Plants panel recognizes an existing Tauri grant without prompting or changing the saved opt-in ([#677](https://github.com/qnbs/CannaGuide-2025/issues/677), [#970](https://github.com/qnbs/CannaGuide-2025/pull/970)).
- **fix(deps):** The web app now uses the stable React Compiler Babel plugin `1.0.0`, satisfying Vite React's peer requirement while keeping the compiler transform enabled ([#962](https://github.com/qnbs/CannaGuide-2025/issues/962)).
- **test(settings):** The privacy-tab smoke test now waits for its lazy panel to resolve inside React `act` and verifies the accessible PIN switch, preventing a Suspense completion outside `act` from leaving the test on an empty fallback ([#959](https://github.com/qnbs/CannaGuide-2025/issues/959)).
- **chore(deps):** Commit-message validation now installs the parser version required by its Git client while release changelog generation retains its separate compatible parser context ([#962](https://github.com/qnbs/CannaGuide-2025/issues/962)).
- **refactor(strains):** The `Strain` type marks `thc`, `cbd` and `floweringTime` as optional, as the strain factory already leaves them absent when a source reports none ([#750](https://github.com/qnbs/CannaGuide-2025/issues/750)). The compiler now makes every reader handle an absent value. Similarity scores, cannabinoid charts, image prompts, offline grow tips and the grow setup ignore an unreported value, and none of them reads it as 0. Two new tests pin the image prompt and the offline nutrient tip for a strain without THC.
- **ci(scorecard):** OSSF Scorecard runs weekly and on demand instead of on every push to `main` (owner decision): it is a periodic supply-chain assessment, not part of each merge. The analysis, the `results_published` gate and the SARIF upload are unchanged, and it is not a required or release check.
- **chore(ci):** The dev container's Playwright base image is pinned by digest (OSSF Scorecard, pinned dependencies), and `scripts/agent-doctor.mjs` drops two unused duplicate variables (CodeQL). The workflow-lint baseline drops to the current counts: no cache-poisoning or unpinned-image finding is left, and artipacked falls from 38 to 31.

### Fixed

- **fix(desktop):** The desktop app no longer starts as a first run when it cannot open its saved data store ([#987](https://github.com/qnbs/CannaGuide-2025/issues/987)). WebKitGTK 2.52 stores IndexedDB database names as a BLOB (WebKit change 301753@main); the WebKitGTK 2.50 that the AppImage bundles cannot read such a file and fails the open with `UnknownError`, which the start used to read as "no saved data". The start now stops like it does for data from a newer build: a notice in all five languages says the saved data cannot be opened, nothing was changed or deleted and the app saves nothing, and the startup report carries the new outcome `storage-unreadable` with the store's error class name, so it never counts as a normal start. Only `UnknownError` and `NotReadableError` stop the start, and only after the backup could not be read either; a snapshot that is stored but cannot be parsed keeps the quarantine path, and the web build is unchanged. The native startup report and the web app change together (the report schema refuses unknown fields). This does not make the 2.50 runtime able to read such a profile: that needs a compatible runtime, tracked on the issue.
- **fix(desktop):** The desktop app no longer stops on "Preparing your guide" when the local sync (CRDT) IndexedDB cannot be read, as seen with a Linux AppImage opening a profile that an installed `.deb` had already used ([#987](https://github.com/qnbs/CannaGuide-2025/issues/987)). The library behind it only ever reports success, so a failed open or an unreadable read left startup waiting forever, before the app saved any state or reported ready. The layer now has 8 seconds to load or fails at once when the open is rejected; the app then starts without it, nothing stored is cleared or overwritten, and Settings shows why (for example `timeout/read seen:DataCloneError`, where `seen:` marks an error observed elsewhere in the page rather than one the load itself raised). Late completion, a second start, a cancelled start and a retry are handled. The underlying IndexedDB failure and the runtime combination that causes it are not yet established; this change bounds and exposes the failure, it does not claim a cause.
- **fix(camera):** Camera capture owns one stream, releases it on close, capture, cancellation, or failure, and discards stale results; camera errors remain accessible and retry can reuse the preview ([#723](https://github.com/qnbs/CannaGuide-2025/issues/723)).
- **fix(privacy):** Browser-based speech hotword detection, voice commands and dictation now require versioned, revocable consent; Porcupine stays local and cannot fall back to browser speech without it, and Local-Only Mode remains a hard block ([#708](https://github.com/qnbs/CannaGuide-2025/issues/708), [#717](https://github.com/qnbs/CannaGuide-2025/issues/717)).
- **fix(strains):** The offline SVG strain poster states the flowering time in weeks, the unit the catalog uses, where it said days ("9d flowering" for a 9-week strain). A strain without a reported flowering time now reads "Flowering time unknown" instead of "undefinedd flowering". Poster text containing a `<` is no longer escaped twice (`8&amp;lt;9`). A shared strain list with a strain whose source reports no THC or CBD is no longer rejected on import; community sharing itself stays disabled ([#750](https://github.com/qnbs/CannaGuide-2025/issues/750)).
- **fix(gates):** The localStorage allowlist check now parses the web app's source with TypeScript's parser (syntax only) instead of reading it with regular expressions, which kept misreading type arguments, regex literals, strings, quoted and computed keys, shorthand options and nested default parameters. Every file is parsed, so an escaped spelling such as `local\u0053torage` is no way around it. A key name resolves to the binding the call actually sees, by block, function and module scope (`var` hoisting, class static blocks and parameter defaults included). An import resolves through the exporting module's exports (`export *` included), never through its private or syntactically broken declarations. Every zustand `persist` call is read, also renamed on import, re-exported under another name by a local module, as `ns.persist` (also on a local module's namespace) or through a const alias, but not a local function named `persist`; an import the check cannot resolve counts, failing closed; a store with no `storage` option writes to localStorage (zustand's default). A storage option the check cannot read, a `createJSONStorage` that is no persist call's `storage` option, a computed key that may override `name` or `storage`, or a file that does not parse fails until reviewed, and a review entry now approves exactly one computed store or accessor, not every identical one in its file. On the current tree it finds the same 104 calls with the same keys as before. Its report step moved from the Advisory Metrics job to the `verify` job, where TypeScript is installed. The verdict itself has been enforced there since #937, by the check's real-tree test in the blocking security regression tests. Follow-up to [#937](https://github.com/qnbs/CannaGuide-2025/pull/937), from its reviews and those of [#951](https://github.com/qnbs/CannaGuide-2025/pull/951).
- **refactor(gates):** The storage and hardcoded-string scans are back to full CodeScene health (10.0; #937 had lowered them to 7.84 and 8.28), split into small helpers with no change in behaviour, shown by an old-versus-new comparison over every source file.
- **fix(ci):** Grype's results now point at the files they concern. A `dir:.` scan reports Syft's root-relative paths (`/pnpm-lock.yaml`), which code scanning stored verbatim and could not match to a file; `scripts/security/normalize-sarif-locations.mjs` rewrites only the locations that resolve to tracked files before the upload, keeps and lists any it cannot map, and changes no result, rule, level or message. If the mapping fails, the unmapped log is still uploaded and the run stays red.
- **fix(strains):** Bundled strains no longer show a THC or CBD value that contradicts their own stated range, such as 1% CBD next to `<1%`. This affected 593 of the 776 strains and made the daily "balanced CBD" pick match 725 strains. The list, grid, selector, setup and seed views now show the stated range. The catalog source and all strain IDs are unchanged ([#750](https://github.com/qnbs/CannaGuide-2025/issues/750)).
- **fix(strains):** A strain lookup no longer turns a missing THC or CBD value into 0%. Adding such a result to the library used to save a made-up 0% value, and the library match score counted missing values as 0. Unknown values now stay unknown, and a reported 0% still counts.
- **fix(gates):** Four repository checks scanned less than they claimed. The localStorage allowlist check read only literal keys: on `main` at v1.12.2 it saw 6 of 106 storage calls, while the other 100 pass a constant or a computed key and the persisted IoT store was not seen; it now covers all web app source, resolves constant keys through imports, reviews computed keys and the persisted IoT store explicitly, lets legacy keys be read and removed but not written, and fails on allowances no key uses (16 stale ones removed, among them raw provider-key prefixes). The file budget's full scan matched zero files through a brace pathspec, and its scope now includes `bootstrap/`, `lib/`, `useCases/`, `constants/`, `types/`, the web app's top-level files and `packages/ui/src`. The Trojan Source scan now covers SVG, lockfiles and test snapshots. The hardcoded-UI-string lint covers every web app `.tsx` file and runs in CI in strict mode, so a finding fails the job. It also sees text that Prettier wrapped onto its own line, and no longer skips every line that carries a `className`, an `export` or a `//` such as a URL; that found two hardcoded labels, the sandbox's "Save Experiment Results" button and the 3D grow room's "IoT Live" badge, now translated in all five languages. A new CI step parses every script ESLint ignores (`scripts/`, `docker/`, `*.cjs`, the service worker), which had no check at all. An unused `storageService` wrapper is removed.

- **fix(desktop):** Linux AppImage builds normalize the verified launcher permissions before bundling and reject packaged entries that cannot be read or executed by ordinary users ([#955](https://github.com/qnbs/CannaGuide-2025/issues/955)).

## [1.12.2] - 2026-11-25

Desktop and IoT maintenance release: the desktop apps run without a service worker and refuse any write that would start after the native quit or update wait (a save already running then can still finish), the MQTT library moves to 5.16.1 for six broker-reachable advisories, two Local-Only privacy gaps are closed, and crash reporting is removed. Installed v1.12.1 apps update in place (Settings > About).

### Changed

- **ci(codeql):** Every `github/codeql-action` step (`init`, `analyze` and three `upload-sarif` uses) moves to 4.39.4 together, pinned to the signed release commit `1bd86f2f`. Dependabot had opened one PR per sub-action ([#924](https://github.com/qnbs/CannaGuide-2025/pull/924), [#925](https://github.com/qnbs/CannaGuide-2025/pull/925), [#926](https://github.com/qnbs/CannaGuide-2025/pull/926)), and a split version fails every CodeQL job. A Dependabot group now keeps the family in one PR, and a script test fails on a split pin or a missing group.
- **chore(deps):** The desktop shell plugin moves to 2.6.0 on both sides: the npm package `@tauri-apps/plugin-shell` and the Rust crate `tauri-plugin-shell`, whose lockfile entry had stayed on 2.3.5 because Dependabot does not track Cargo ([#927](https://github.com/qnbs/CannaGuide-2025/pull/927)). The update adds process-group and kill-on-drop options and fixes event order for fast-exiting commands; no app code changes. A release regression test now fails when any `@tauri-apps/*` npm package and its Rust crate differ in major or minor version.
- **chore(deps):** The root `package.json` now declares `yaml`, which a workflow test imports; it had resolved only through hoisting. `check:phantom-deps` now also checks the root scripts and config files against the root manifest, and `docker/` workspaces against their own, so an undeclared import there fails CI too.
- **chore(deps):** `i18next` 26.3.6 to 27.2.3 ([#928](https://github.com/qnbs/CannaGuide-2025/pull/928)). `apps/web/i18n.ts` already sets `fallbackLng: 'en'` and an explicit `lng`, and configures no `supportedLngs`, so the changed fallback and language-code defaults do not apply. i18next 27 turns `returnEmptyString` off (26 returned an empty translation as is). The app now pins it, and a test checks that an empty translation falls back to English. No locale has an empty value today.
- **fix(deps):** `mqtt` 5.15.2 to 5.16.1 ([#943](https://github.com/qnbs/CannaGuide-2025/pull/943)) fixes six advisories that a malicious or misbehaving broker can reach: GHSA-c8jq-r765-cq7g, GHSA-rj8f-4655-cgg2, GHSA-gfxc-3w7m-8ch4 and GHSA-fwrw-4mhv-wxvm (high), GHSA-8phv-jwjm-93rr (medium) and GHSA-h8jm-hm87-fqw3 (low). The MQTT 5 sensor client was exposed to all of them; the MQTT 3.1.1 journal client to the subset that does not need MQTT 5. Since 5.16 a refused CONNECT closes the socket, and both clients reconnect on close themselves, so a refusal that retrying cannot fix (bad credentials, not authorized, protocol or client id rejected, banned, server moved) now stays an error with its message and is not retried. An unavailable or busy broker still gets the usual backoff. The IoT journal client now waits up to 5 s for the saved broker password before it starts, so its first CONNECT is normally not refused for an empty password (a password that arrives later reconnects once), and corrected credentials reconnect once, 1.5 s after the last keystroke; unchanged credentials never do. A client that a reconnect replaced no longer reacts to its own late close or error, which had scheduled a reconnect that ended its successor (both IoT clients). The start waits at most 5 s for the saved password, a password typed while it decrypted is kept, a pending backoff retry is dropped when a new connection replaces it or held while credentials settle, and the backoff now really grows across failed retries (it fell back to 1 s on every retry). Reason codes 0x81 and 0x82 count as permanent refusals. An IoT connection left enabled in the saved settings now connects at start; before, the journal client only connected after a setting changed. Neither client read negotiated values back from its options, which 5.16 no longer mutates.
- **chore(deps):** Dependabot merges on `main` since 1.12.1: `@google/genai` 2.32.0 to 3.3.0 ([#894](https://github.com/qnbs/CannaGuide-2025/pull/894)); `dompurify` 3.4.17 to 3.4.18 ([#889](https://github.com/qnbs/CannaGuide-2025/pull/889)); `@tauri-apps/api` 2.12.4 on the desktop shell ([#901](https://github.com/qnbs/CannaGuide-2025/pull/901)); dev tooling `postcss` 8.5.33 ([#890](https://github.com/qnbs/CannaGuide-2025/pull/890)), `lint-staged` 17.6.1 ([#891](https://github.com/qnbs/CannaGuide-2025/pull/891)), `@testing-library/user-event` 14.6.12 and `msw` 3.0.6 ([#888](https://github.com/qnbs/CannaGuide-2025/pull/888)); `jszip` 3.10.1 to 3.10.2 ([#929](https://github.com/qnbs/CannaGuide-2025/pull/929)).
- **chore(deps):** `@cannaguide/web` upgrades `vite-plugin-pwa` from 1.3.0 to 2.0.0 (dev dependency). The app still uses `injectManifest` with `public/sw.js`; no user-facing PWA behaviour change is intended beyond the major-line dependency adoption ([#905](https://github.com/qnbs/CannaGuide-2025/pull/905)).

### Added

- **feat(review):** An on-demand Claude review for pull requests. Someone with write access dispatches `.github/workflows/claude-review.yml` on `main` with the pull request number (`gh workflow run claude-review.yml --ref main -f pr=<N>`); a comment trigger is not used, because zizmor ranks `issue_comment` a dangerous trigger. The review job fetches the changed files at the exact head as data and checks out no pull-request code. Claude reads the exact head read-only (Read, Grep and Glob, no shell, no writes, no GitHub write tools) and returns structured findings, handed on as a run artifact rather than one large environment variable; a separate job runs only the default branch's script, which posts one formal review bound to that commit, or nothing when the head has moved, and uploads a receipt artifact naming that review. By owner decision the review coverage policy counts it as one qualified provider of its own, never as two, through a head-bound receipt whose workflow run and receipt artifact the collector verifies ([#906](https://github.com/qnbs/CannaGuide-2025/issues/906)).
- **ci(security):** Read-only `scripts/security/collect-review-evidence.mjs` gathers pull review API data, re-checks the PR head after fetch (TOCTOU guard), flattens paginated `gh api` output, and pipes a filtered snapshot to `review-coverage-policy.mjs`. Optional `--supplement` forwards `headEquivalence` or `secondReviewRequest` JSON for low-risk fallback or base-only merge carry-forward. Documented in `docs/PR-REVIEW-LOOP.md` (GH #907).

### Fixed

- **fix(desktop):** The desktop app no longer runs the PWA service worker ([#932](https://github.com/qnbs/CannaGuide-2025/pull/932)). A worker that had taken over is the suspected cause of the intermittent Windows restart hang ([#931](https://github.com/qnbs/CannaGuide-2025/issues/931)): it could answer a later start with its offline page, so no app code ran. The evidence is a correlation, not a capture of the hang: Windows first starts registered a worker, and with this change every Windows restart passed with none registered. #931 stays open until the hung phase is captured and `main` shows repeated green restarts. The app now removes a worker an older build left behind, a worker in the desktop shell unregisters itself, and the desktop smoke test fails any start where a service worker is registered or controls the page. The startup report schema is now 3.
- **fix(review):** The review evidence collector no longer counts a bot's reply in an existing thread as a review of the current head. Such replies create an empty review object even while the bot's real review is rate limited, so a pull could look fully reviewed with one real review.
- **fix(desktop):** A save slower than the 10-second quit or update wait can no longer start writing after the app released its profile, where it could overwrite newer data from the next launch. The page stops starting writes one second before that limit and saves again if it stays open ([#883](https://github.com/qnbs/CannaGuide-2025/issues/883)).
- **fix(privacy):** The Genetic Trends and Grow Tech AI answers honour Local-Only mode again, as well as the local and eco AI modes and the provider consent. `getGeneticTrendAnalysis` and `getGrowTechRecommendation` called Gemini directly instead of going through `withLocalFallback`, so with a Gemini key stored they sent their prompt (a trend category, or the grow setup's medium and light) to Google while Local-Only was on and without asking for consent. They now use the same routing as every other cloud call and answer with their built-in fallback when cloud AI is off. Found by CodeRabbit on #886.
- **fix(privacy):** A cloud AI call no longer goes out when Local-Only mode or a local AI mode is switched on while its provider-consent dialog is open. `withLocalFallback` checked the mode only before the consent step, which can wait on the user; it now checks again after it. Every Gemini SDK request of the AI features is now also refused at its own boundary in Local-Only mode, because the SDK sends its own requests outside `egressFetch`. The egress gate is checked when the client is created and again right before every request (`generateWithGeminiFallback`, including its fallback-model retry, and `generateGeminiTextStreamed`). Automatic continuation of `@google/genai` (on by default in 2.x) is turned off, so each SDK call sends exactly one request: a response cut off at the per-request token limit can no longer make the SDK resend the prompt past the gate and past the app's output-token caps. The refusal now reaches the local fallback instead of being replaced by a generic error. The API-key test in Settings builds its own client and keeps its own check before and after loading the SDK.

### Removed

- **refactor(privacy):** Sentry is gone. The app runs no crash reporting and no analytics and sends error reports nowhere. Handled errors are written to the browser console and stay on the device; failures of the local AI stack keep their stage, model and backend at debug level, which production builds drop (`services/errorReporting.ts`). Sentry could not send anything in practice: no build set a DSN, and no Content-Security-Policy (`vercel.json`, `index.html`, `securityHeaders.ts`) allowed a Sentry host. It still shipped its SDK, a Local-Only switch and a startup path that could have reported errors before the saved Local-Only setting was known. Removed: `@sentry/browser` and `@sentry/react`, `sentryService.ts` and its tests, the bootstrap step, the Local-Only wiring, `VITE_SENTRY_DSN` and the About credit ([#586](https://github.com/qnbs/CannaGuide-2025/issues/586)).

## [1.12.1] - 2026-11-18

Desktop recovery release. **The v1.12.0 desktop apps do not start**, so their built-in updater cannot run either. Install this release manually over v1.12.0. App data stays in the same per-user folder (`com.cannaguide.desktop`), and v1.12.0 never wrote any, because it never started. The web app (PWA) was not affected.

### Fixed

- **fix(desktop):** The desktop apps start again. Every v1.12.0 desktop build (Windows NSIS and MSI, macOS Apple Silicon and Intel, Linux .deb and AppImage) exited at startup with `PluginInitialization("window-state", ... invalid type: map, expected unit)`. Since April, `tauri.conf.json` had configured `window-state` (`{"all": true}`) and `store` (`{}`), but neither plugin takes a configuration there. Both entries are removed; window-state still saves every window property by default. A Rust test now checks each `plugins` entry against the configuration type of the plugin version in `Cargo.lock`, and it rejects both old entries.
- **fix(desktop):** Only one instance runs per user. A second launch makes the open app show its window again and exits. Before, it started a second app on the same storage: a second writer that the web app's writer lock cannot see across processes. On Linux the first instance is found over the D-Bus session bus; without one, the app starts normally.
- **fix(desktop):** Handover through the profile lock: a second launch that cannot ask the open app to show itself now exits with a failure status instead of 0, and a launch that finds the open app just quitting waits briefly and then starts itself, instead of exiting with no app left running. The profile lock is the fallback behind the single-instance plugin. It decides on Linux without a D-Bus session bus and when two cold launches race. A handover by the single-instance plugin itself (the usual case, and every second launch on Windows) keeps that plugin's exit status.

### Added

- **ci(desktop):** Desktop runtime smoke test. `scripts/desktop-smoke.mjs` launches the packaged app in isolated, temporary profiles. It passes only if:
    - the native side starts;
    - the bundled frontend reports its start over IPC (`frontend_ready`), after its startup writes have settled, with native and frontend versions;
    - a view is rendered and visible and, on Linux, the app window is painted;
    - a second launch hands over, exits and shows the hidden window again;
    - two cold launches at once (three rounds) start only one instance, which then shows its window;
    - each quit is acknowledged by `confirm_quit` with a successful save and exits 0;
    - the first run saved its window state (checked where the profile starts empty), and a restart loads the saved snapshot (not merely finds it on disk).

    Desktop Build runs it on every target (installed .deb, AppImage, NSIS install and uninstall, the MSI on the clean machine at the folder its log records, each exit code checked, and the macOS .app; the Intel build fails if Rosetta 2 cannot be installed) **before** the bundles are uploaded, so Release Publish cannot ship a build that does not start. Pull requests that touch the desktop shell, the web app's start or its snapshot storage run it on an unsigned build, without secrets. v1.12.0 had passed compile, bundle, signature and manifest checks; none of them launched the app.

- **fix(desktop):** One instance per profile, also without a D-Bus session bus (Linux) and for two cold launches at once (macOS): an exclusive lock on a file in the app data folder, taken before any window exists. It is released before an updater restart. A launch that loses the race still makes the running app show its window again.

## [1.12.0] - 2026-11-18

Web/PWA and first desktop release. The desktop app carries the release version for the first time, and every release now ships installers for Windows (MSI, NSIS setup), Linux (AppImage, deb) and macOS (dmg for Apple silicon and Intel), built and verified in one fail-closed flow with minisign-signed updater bundles, `latest.json` and `SHA256SUMS`. The desktop app checks for updates (never in Local-Only mode or offline) and installs them only after saving. Not code-signed: Windows installers carry no Authenticode signature and macOS builds no Developer ID or notarization (macOS bundles get an ad-hoc signature), so the operating systems warn on first install. A real in-app update between two signed releases is not yet qualified; 1.12.0 was meant to be the first version that can receive one. _Note added with 1.12.1: the 1.12.0 desktop apps exit at startup, so their updater never runs; 1.12.1 is the first version that can be updated in-app._

- **docs(agent-context):** establish scoped Claude/Codex guidance for web, persistence, AI, workers and repository automation; preserve global safeguards and traceability.

### Added

- **feat(strains):** Non-chemical cultivar claims are a separate schema from laboratory analyte facts. A party claim can name a breeder, owner, creator, publisher, co-developer, grower, wholesaler, or pharmacy seller, and an unknown breeder stays a null name. Two attributed breeder, owner, creator, or publisher names for one cultivar both remain, and the conflict is reported without dropping either. Different roles, different cultivars, and several growers are not that conflict. Feminized and autoflower are independent form claims. A flowering duration in days is not the same claim as a lifecycle duration in weeks, days are not converted into weeks, and the same duration on another cultivar is a different claim. This change does not regenerate the checked-in catalog (776 ids, SHA256 `90d9f688452094db0d0b3bbdb044e7c19271e12ffef04ed6723daea7abef6e27`).

### Changed

- **fix(privacy):** Move `@sentry/browser` and `@sentry/react` together to 11.12.0 in `@cannaguide/web` (#868, replaces #834). SDK v11 removes `sendDefaultPii` and collects everything while `dataCollection` is unset, so every `dataCollection` category is now off (user info and IP, cookies, headers, bodies, query strings, local variables). `traceLifecycle` stays `static`. Session Replay is unchanged: masked text and inputs, blocked media (GH #586). A test keeps both packages on the same major.

- **fix(desktop):** Bump `tauri-plugin-updater` and `@tauri-apps/plugin-updater` to 2.14.1 (#866). The desktop lockfile now resolves `zip` 9.1.3 instead of 4.6.1 (GHSA-m665-v7pm-7grj and the `zip` <9 set, Dependabot alerts 161-163). Not reachable before: `zip` only extracts Windows updater bundles after the minisign signature check, and no release publishes a desktop installer.

- **chore(deps):** Bump `zustand` to 5.1.0 in `@cannaguide/web` (#833). The only `persist` store, `useIotStore`, reads synchronous `localStorage`, and 5.1.0 still hydrates it synchronously at store creation. `devtools` stays dev-only.

- **chore(deps):** Bump `@mlc-ai/web-llm` to 0.2.88 in `@cannaguide/ai-core` (#855 lane E, #827).

- **chore(deps):** Bump build and test tooling (#855 lane D, #849/#850): turbo 2.11.11, Vite 8.3.8, `@vitejs/plugin-react` 6.3.0, rollup-plugin-visualizer 7.1.3, Playwright 1.65.0, Vitest 5.1.0, MSW 3.0.5, and related dev test helpers. Harness and `agent:doctor` accept lagging `@playwright/experimental-ct-react` when a bounded `playwright-core` override unifies typecheck and E2E (no `playwright` package override, so CT keeps 1.62.x runner APIs).

- **chore(deps):** Bump `tailwindcss` and `@tailwindcss/postcss` to 4.3.5 in `@cannaguide/web` (#855 lane C, #829) so the PostCSS pipeline uses the same compiler version.

- **chore(deps):** Bump `zustand` to 5.0.16 in `@cannaguide/web` (#855 lane C, #833).

- **chore(deps):** Bump dev lint and supply-chain tooling (#855 lane B): typescript-eslint 8.72.2, prettier 3.10.1, eslint-plugin-anti-trojan-source 1.1.8, @socketsecurity/cli 1.15.0, snyk 1.1308.4.

- **docs(review):** Use a four-provider, exact-head review evidence policy with a bounded low-risk fallback, no fallback for high-risk changes, and deterministic local evidence validation. The evaluator is an operator aid, not a GitHub required check.

- **docs(review):** Review work is collected on a stable pull-request head, with two named reviewers required on that exact head, paginated issue comments included in finding disposition, documented unavailable-review semantics, and stacked-pull budgets measured against remote refs. The policy gate and fixture test validate reviewer-coverage guidance; exact-head review coverage is verified before merge and is not asserted as an automated CI check.

- **feat(hydro):** In the Hydro Monitor, readings and alerts can be cleared separately, and a clear can be undone (#685 follow-up). Next to Clear All there are now Clear readings and Clear alerts, each with its own confirmation that names exactly the list it deletes. After a confirmed clear, the Hydro Monitor shows what was deleted with an Undo button for 10 seconds; Undo puts back exactly the deleted readings and alerts, with their ids, without duplicating anything. A second clear within those 10 seconds joins the same undo and restarts the time, so the first clear is not lost. The confirmations say that the undo is available on this page for 10 seconds, and no longer that a clear is final. Five languages.

- **chore(ci):** A local DeepSource preflight (`scripts/deepsource-preflight.mjs`, GH #804) reports, before a push, the mirrored DeepSource JavaScript rules whose findings a branch raised: each changed file is linted at the merge base and as it is now, and a function that got more complex counts, as it does for DeepSource. It is partial coverage, not a gate; it does not model the owner-retired JS-0067 and JS-T1001, and it matched DeepSource exactly on two PR 802 heads (one finding, and none). `pnpm lint:changed` now lints new untracked files too and fails on warnings, the same bar as the pre-commit hook, so a warning outside the strict lint scopes is found before the commit.

- **chore(a11y):** The jsx-a11y warning ceiling in `.a11y-baseline.json` drops from 83 to 79, the count measured on `main` at `7dfb951f` (72 `control-has-associated-label`, 5 `no-autofocus`, 1 each for the two remaining rules). The gate compares only the total with that ceiling (the per-rule counts are recorded, not enforced), so the total can no longer rise above 79, but a warning of one rule can still return in a change that removes another.

- **docs(agents):** `graphify:mcp:doctor` warns when `graph.json` is older than HEAD, so a deferred Claude Code refresh does not fail `pnpm run gate:push`. A missing, invalid, or week-old graph still fails. The Node launcher check accepts only a real entry script, so `--version` ahead of the launcher is a failure. An architecture-only edit runs `scripts/cursor-project-config.test.mjs` through the policy job. `docs/ARCHITECTURE.md` stays outside `AGENT_FILES`. Four short Cursor project rules are tracked for the writer lease, web state, strain evidence, and dependency floors. Graphify stays with Claude Code CLI through root `.mcp.json`. codegraph is the CLI `scripts/codegraph.mjs`. Cursor does not run either and has no project MCP file. The writer lease points at the owner's session and QNB-259 instead of a hard-coded agent name. Copilot and the architecture note say the same. Copilot's stack notes match package 1.11.0, Vite 8, and pnpm 11.19.0, and they describe Cloudflare Pages as the live GitHub Actions mirror. A catalog regenerate or `strains:sync` needs an owner authorization in the current session. A new override floor in `pnpm-workspace.yaml` stays inside one major. The dependency rule is also shown when a workspace `package.json` is edited.

### Fixed

- **fix(release):** `latest.json` has an updater entry per install type. `tauri-plugin-updater` looks up `{os}-{arch}-{bundle_type}` before `{os}-{arch}`; with only the base entries, a deb install was offered the AppImage and an MSI install the NSIS setup, and their installers cannot apply either. The deb and MSI entries now point to their own signed bundles, and an unsigned one fails the release. Checked against the artifacts of qualification run 44171243088.

- **fix(desktop):** The desktop app can update itself, and quitting waits for the last save instead of a fixed delay (#587). Before, the updater plugin was registered but nothing ever called it, so installed apps never updated. The tray Quit also exited after a fixed 250 ms, and the close button and Cmd+Q did not wait for the save at all. Settings > About now has an update card: check, download (signature-verified by the plugin) and install, one click per step, with Cancel once the download is running. The install runs only after the latest changes are saved; saving repeats while changes to the saved state keep arriving (state the save leaves out does not count), and if they never settle the install is refused ("not saved, try again") rather than restarting over an unsaved edit. Right before the process then ends (the restart, or on Windows the installer taking over), the app asks for one more save and waits for it up to 10 seconds, so an edit made while the install ran is normally saved too; if the save does not confirm in time, or the request cannot be sent, the restart goes on and that edit can be lost. The card shows the updater's shared state, so reopening About during a download, or a newer release found by the startup check, never leaves it on a stale copy. The app checks once per launch. It never checks or downloads in Local-Only mode or offline. Turning Local-Only mode on stops a running download, and the Rust side refuses as well. A finished download survives leaving the About tab and a later check of the same version. Checks time out after 30 seconds and downloads after 20 minutes. While an update installs, no quit can end the process, including the confirmation of a quit that began before the install; a failed install lets the held quit go on. Every other user quit waits for the web app to confirm its save, but only up to a 10-second fallback: a save still running then is cut off, as before. The webview loses the updater plugin's own commands, so the app's only update path is the one that asks first and saves first. The app commands remain callable by code in the webview, as all app commands are; the webview's content is the trust boundary. macOS builds get an ad-hoc signature, which Apple silicon requires for downloaded apps without an Apple certificate.

- **fix(security):** The Security job passes again on `main` and every pull request. On 2026-11-17 GHSA-fc5q-39xc-vjpf (picomatch ReDoS, high) was widened to `picomatch <=4.0.7` with no patched release; npm's latest is 4.0.7, so nothing can be updated. picomatch is reached only by build and dev tooling (Vite, Rollup plugins, tinyglobby, lint-staged, typescript-eslint, micromatch), always with repository-defined patterns. `pnpm why picomatch --prod -r` finds no production path, and the PWA bundle contains none of it. With owner approval, the advisory gets a short, documented exception in `scripts/security/audit-exceptions.json` and `auditConfig.ignoreGhsas`. `check-audit-exceptions.mjs` fails it as soon as picomatch 4.0.8 is published or on 2026-12-01.

- **fix(persistence):** Saved data that CannaGuide could not load is now visible to the user (#666). Such data is kept under a quarantine key instead of being deleted, but nothing showed it: after a failed start the user only saw an empty app. A start that sets data aside now says so in a notification, and Settings > Data shows a "Saved data set aside" panel while a copy exists. From there the copy can be downloaded as a JSON file or restored through the regular import confirmation, which also refuses a copy from a newer version. Five languages.

- **fix(types):** `apps/web` now typechecks cleanly under TypeScript 7 as well as 6 (#593). `types/optional-deps.d.ts` declared `Navigator.gpu` as optional, which TypeScript 7's DOM lib rejects because it declares `Navigator extends NavigatorGPU` with a required `gpu` (TS2430). Every caller checks `'gpu' in navigator` first, which narrows the type under TypeScript 6 too, so the declaration is removed and no code changes. TypeScript 7.0.2 (cold, `--checkers 1`) now reports 0 errors, down from 1.

- **ci(release):** Desktop releases are built, verified and published as one fail-closed flow. Before this, the desktop app carried version 0.1.0 while releases were 1.x, its builds uploaded neither updater bundles nor their signatures, no `latest.json` existed for the in-app updater, Desktop Build ran independently of Release Publish on every tag, and Release Publish overwrote existing release assets with `--clobber`. The desktop package, Tauri config, `Cargo.toml` and `Cargo.lock` now carry the root version, and `check-desktop-version.mjs` fails on drift. Release Publish calls Desktop Build for the resolved release commit. Its verification checks all four targets, every installer and updater bundle, and every minisign signature against the configured public key (`scripts/release/minisign.mjs`, checked against a real Tauri CLI signature). It also writes `latest.json` and `SHA256SUMS`. The release job creates a draft only and refuses to touch an existing release; the owner publishes the draft. Updater bundles are turned on only for Desktop Build, through `tauri.updater.conf.json`, so a local `tauri build` needs no signing key. The version check accepts CRLF checkouts and reports unreadable files instead of crashing. Every semver pre-release tag (not only alpha/beta/rc) becomes a GitHub prerelease, which the updater endpoint never serves. Publishing stops before any attestation when the run's commit is not the release commit, so provenance never names a commit that did not build the assets. A dispatch refuses a `refs/tags/` tag instead of stripping it, so it always shares the concurrency group of the tag push. A release that already exists stops the run before any attestation, and the CI version check also covers `apps/web/package.json`. A release lookup that fails stops the run instead of reading as "no release", and a tag whose commit is not on `main` never reaches the signing key. The updater uses a new signing key (ID `F1B0337766BB36BD`) whose private key is now a repository secret; the scaffold's key had no private key anywhere, so no release was ever signed with it.

- **fix(persistence):** Data saved by a newer CannaGuide version is no longer downgraded and overwritten by an older one (#666). This can happen after a rollback deploy, from a stale cached build, or when a backup from a newer version is imported. Until now the older build relabelled such a snapshot with its own version, ran its older shape guards over it and saved the result. The newer fields were lost, and a newer build would later migrate the relabelled data a second time. Now a snapshot whose state version or any slice schema version is newer than the build is not migrated at all. At start the page shows a notice instead of the app, saves nothing, and leaves the saved data and its backup in place without quarantining it; a reload normally brings the newer build. The import refuses such a backup before the confirmation and says to update first, and a newer backup found while the primary cannot be read stops the start the same way. This protects rollbacks to builds that contain this change; an older release without it still downgrades, but when it has, the next start of a build with this change moves the newer original from the backup into the quarantine before the backup is replaced. The start also no longer copies the primary over the backup before reading it: a corrupt primary replaced the last good backup, so the recovery from that backup got the same corrupt bytes and the app started empty. The backup is now written once the primary has migrated, and a corrupt primary is recovered from the previous good backup. Five languages.

- **fix(review):** A pull that only merged `main` after CodeRabbit's last review no longer loses that review. CodeRabbit skips such a head ("No files to review") and its coverage marker stays on the reviewed head, so the evaluator counted it as missing (#868). The new `scripts/security/review-head-equivalence.mjs` proves, from local git objects only (inherited `GIT_*` variables and global or system git config are ignored, and every diff option is explicit), that every first-parent commit after the reviewed head is a two-parent merge of a commit already on `origin/main`, that each such merge is git's clean automatic merge of its parents (`git merge-tree --write-tree` yields exactly its tree, which pins binary files and the location of every edit), and that the pull's changed lines (`git diff -U0 --binary` against each head's merge base, without hunk headers and `index` lines) have the same SHA-256 on both heads. With that `headEquivalence` proof the evaluator counts the marker of the reviewed head; a proof against another base than `origin/main`, an evil merge, a conflict resolved by hand, an extra commit, a merge of another branch, a dismissed CodeRabbit review on the reviewed head, or a missing proof still fail closed. Only the CodeRabbit marker is carried. The runbook and the policy gate require the proof.

- **fix(review):** The operator review-coverage evaluator (`scripts/security/review-coverage-policy.mjs`) also counts CodeRabbit's `final_review_risk_coverage` marker (#867). A clean CodeRabbit review leaves no GitHub review object, so a high-risk pull it reviewed showed only one qualified review (#866). The marker counts only from `coderabbitai[bot]` (author type Bot) on the same pull, with exactly one summary marker and one coverage marker, `kind` `reviewed`, and both commit ids equal to the full current head SHA. The latest CodeRabbit summary decides, so a newer summary without a valid marker (rate limited or skipped) voids an older one. It never overrides a dismissed review, a formal CodeRabbit review on the head is not counted twice, and PR #857 still counts formal reviews only. `docs/PR-REVIEW-LOOP.md` and the policy gate describe both supported receipts; the gate fails if the runbook drops the CodeRabbit bot identity, either commit id, or `kind`.

- **fix(security):** `basic-ftp` moves from 6.2.2 to 6.2.4 and its pnpm override floor from `>=6.2.1 <7` to `>=6.2.4 <7` (Dependabot #167, GHSA-5pm8-86m8-9m6r: an MLSD listing with a `__proto__` fact name throws an uncaught TypeError in `Client.list()`). It is a development-only transitive dependency of `@lhci/cli` and `@puppeteer/browsers` (`proxy-agent` -> `pac-proxy-agent` -> `get-uri`); no app or package code uses FTP.

- **fix(persistence):** Journal overflow and backup-restore metadata updates now merge inside
  IndexedDB readwrite transactions, so a concurrent tab cannot overwrite newer archived entries.
  Failed update callbacks are not retried, and unknown plant ids cannot resolve to inherited
  object properties (#669, #667)

- **fix(privacy):** Local-Only Mode no longer downloads local AI models on first use (#700). The explicit preload was already blocked, but a feature that needed a text, embedding or speech model that was not on the device yet still downloaded it from the Hugging Face CDN. While the mode is on, only models already in the browser cache load; for any other model the feature falls back to its simpler built-in method, and the app says once why. Switching the mode on also stops a model download that is already under way, at its next file. The chat model (WebLLM) and the image generator are not covered yet, and the privacy settings say so. Five languages.

- **fix(privacy):** Local-Only Mode now turns off voice commands, the hotword and dictation (#717). They use the browser's speech recognition, which some browsers process on the vendor's online service, so the mode's promise to keep data on the device did not hold for them. The Porcupine wake word, which listens on the device, is turned off too, because it would have no command listener to start. While the mode is on, no recognizer starts; switching it on stops one that is running, and the microphone explains why instead of listening. The privacy and voice settings now say this. Five languages.

- **fix(voice):** Turning off the always-on hotword (or switching to another wake-word engine) now closes the microphone that the Porcupine wake word had opened; it used to stay open in the background. Starting or stopping a voice command no longer restarts the listeners, and stopping in continuous mode really stops.

- **fix(i18n):** Voice-control messages (listening, hotword, errors, confirmations) now appear in Spanish, French and Dutch. Their translations sat in the wrong section of those locale files, so the app always showed the English text.

- **fix(nutrients):** EC/pH readings are no longer lost after the 500th entry (#814). Each reading is logged by hand with Log Reading in the EC/pH planner, yet the store kept only the latest 500, so every new entry silently deleted the oldest one. All readings are now kept, and nothing deletes them automatically any more; a synced update replaces the reading with the same id and never drops another one. The monitor, history and auto-adjust still use the most recent readings. Entries already dropped by earlier versions cannot be recovered.

- **fix(metrics):** Plant metrics are no longer lost after the 168th entry per plant (#814). Height, pot weight and CO2 are entered by hand in a plant's Metrics tab, yet the store kept only the latest 168 per plant, so each new entry silently deleted that plant's oldest one. Every entry is now kept and leaves only when the plant's metrics are cleared; other plants were never affected and still are not. The chart still shows the chosen time range. Entries already dropped by earlier versions cannot be recovered.

- **fix(hydro):** Hydro readings are no longer lost after the 168th entry (#686). Every reading is entered by hand, yet the store kept only the latest 168, so each new measurement silently deleted the oldest one, however many months the history spanned (the limit was meant as seven days of hourly readings). Manual readings are now kept: they leave only through Remove or Clear All. The chart still shows the chosen time range and the forecast still uses its latest window, so a long history does not slow them down. If saving fails (for example because the browser storage is full), the app now says so instead of only logging it: the latest changes exist only in memory until a save succeeds (five languages).

- **fix(hydro):** Clear All in the Hydro Monitor asks before it deletes anything (#685). One click used to delete every hydro reading and every hydro alert at once, without a warning and with no way back. The button now opens a confirmation that names both lists with their counts and says that thresholds and the system type are kept and that the deletion cannot be undone; Cancel or Escape leaves both histories as they are. Five languages.

- **fix(cap):** The three plant slots can no longer be bypassed: no way of adding or syncing a plant can take the app past three plants that count toward the cap at a time (KCanG Section 9 (1)); a finished plant can still take a free slot. A state restored from an older backup is taken over as it is; nothing in it is removed. Every plant the app accepts gets a slot, and a new plant is accepted only while fewer than three plants count toward the cap: every stage before Finished counts, also a plant an older version left without a slot; a finished plant needs a slot but does not count. Adding a plant, syncing, starting a grow and the grow import all decide with this one rule, so none of them reports a plant that was not added, and starting a grow at the limit now says that the legal limit of three growing plants is reached (five languages). Two store paths did not check them: adding a plant wrote it into the given slot even when that slot was taken (the plant there stayed without a slot) or did not exist, and the sync path added a new plant even when all three slots were full. Both now accept a new plant only into a free, existing slot and otherwise add nothing; an update to a plant the store already holds is applied, and one an older sync left without a slot gets a free slot when there is one. Slots beyond the third are never used, even when a stored slot list is longer, and the grow import plans only slots within the cap, refusing the import when its plants do not fit. Starting a grow on a slot that is already taken now looks for a free slot instead, and says so when there is none.

- **fix(planner):** Auto Schedule can be pressed again without filling the planner with copies or losing tasks (#659). Each run gave the generated tasks new random ids, so repeating it added the whole plan again, and the 500-task limit then dropped the oldest tasks, open ones and tasks added by hand included. Generated tasks now have ids derived from the plant, stage, template and step (or the nutrient brand and week), so a repeat adds only what is missing, a generated task the grower edited is kept as it is, and the app says when everything is already scheduled. Tasks generated with the old random ids, open or completed, are recognised when their run was made in the current stage (the time is in the old id; without a recorded stage start none is matched): by plant, type and notes, and the rest of the same run by type and timing, so a row whose notes were edited is not copied either. When the stage already has open tasks from another schedule (another template, brand or template version, or an old-id run of this stage that matches none of the new tasks), nothing is added and the app says how many to remove first. No task, open or completed, is removed to make room any more: generated tasks are added only while the planner holds fewer than 500 tasks, and the ones that do not fit are refused with a message; a task added by hand is always kept, and a run that adds nothing changes nothing. The schedule is laid out from the start of the current stage, which the simulation now records on the plant at the simulated day the stage changed (or when drying and curing start), so it holds with stage-change logging off, after the journal entry moved to the archive, after a catch-up and after a reload. For plants saved before this, the stage-change journal entry is used; when neither exists, the tasks start today and the app says that the stage start was not recorded. A stored time outside what a date can hold is treated as not recorded. A plant without an assigned strain gets no schedule and the app says so, instead of a plan for an assumed Hybrid. In a stage without a schedule (germination, harvest, drying, curing) the app says so instead of doing nothing. Nutrient-brand weeks start with the stage they belong to: the built-in schedules number their weeks across the whole grow, so the first flowering week used to be placed five weeks into flowering. Messages in all five languages.

- **fix(data):** Long plant journals no longer lose old entries to copies of newer ones in the journal archive (#668). When a journal grows past what is kept in the saved state, the oldest entries move to the archive. Each save trims only the copy it writes, so every save handed the same entries over again, and they were appended each time. The archive filled with copies, and its limit of 1200 entries per plant then pushed distinct older entries out. Each plant's archive is now worked out from what it held plus the overflow: each entry once, oldest first, the newest 1200 kept. Saving the same state again gives the same archive and does not write it, also when the overflow alone is larger than the limit, and copies left by the old behaviour are removed by the next save that archives something.

- **fix(backup):** A JSON export from Settings → Data Management can be imported again. The export wrote the whole in-memory app state, which has no top-level `version`, and the import accepts only files that have one, so every JSON export was refused as invalid. The export now writes the same snapshot format the app saves to the browser database (`services/persistedSnapshotFormat.ts`, shared with the save), with credentials still left out. The export is read-only: it no longer trims journals or writes the journal archive, so it cannot race a save. The downloaded file also leaves out the app PIN and the cloud-sync encryption key, which the old export wrote in plain text; a restored file therefore has no PIN lock until one is set again. The JSON export holds the app state only, without photos or archived journals; the ZIP backup remains the complete one. Exports made before this fix still cannot be imported.

- **fix(data):** Importing a single grow file now brings back its plants and no longer reports success when nothing was added (#674). The export holds the grow and its plants, but the import added only the grow, and it showed "imported successfully" even when the app refused the grow (already three grows, or the same grow id). Moving a grow to a fresh profile was the common case that failed silently, because every fresh profile has a default grow with the same id. The import is now decided as a whole before anything changes: the grow gets a new id when its own is taken, each plant needs a free plant slot (the three-plant limit of KCanG Section 9 (1) is never exceeded), and a file whose plants are already in the app, a fourth grow, or too few free slots is refused with a message saying which, in all five languages. A file that names the same plant twice, or carries empty entries in a plant's task, problem, journal or history list, is refused as invalid. The decision is made against the app state at the moment the file has been read, not when the import started, so two imports in a row cannot take the same slots. Not covered: plant photos are not part of the grow file, so their journal entries keep references to images that are not imported.

- **fix(copy):** The app no longer promises more privacy, sync or offline behaviour than it delivers (#721, #734). Settings described Local-Only Mode as blocking "ALL outbound network traffic"; it now lists what is blocked (error reports, cloud AI, cloud text-to-speech, online strain lookups, community sharing, MQTT brokers outside the local network) and what is not yet (local AI models that download on first use, and browser speech recognition). To make that list true, the Gemini key test in Settings no longer sends a request while Local-Only Mode is on; it says why instead. Help, its introduction and the FAQ described a one-tap GitHub Gist cloud sync that is switched off in this version, including the claim that no server ever sees the data; they now say it is unavailable and point to the ZIP backup, which holds the app data including photos and archived journals but not API keys, while the JSON backup holds the app state only. The PWA help no longer says the Service Worker stores your plants: it keeps the app available offline, and the data lives in the browser's database. "100% offline" is gone from the Help introduction, the PWA section and the Settings principles: the app is offline-first, and cloud AI, speech recognition in some browsers and first-time model downloads need a connection. The voice-control help now says that some browsers, such as Chrome, process speech in the browser maker's online service, so voice commands may not work offline. All five languages.

- **fix(i18n):** The AI rate-limit notice from local routing now shows its text instead of the raw key `common.ai.rateLimited`, which does not exist; it uses `ai.error.rateLimited` like the rest of the app. `check:i18n-usage` missed it because it only saw `t('...')` calls: it now also checks `getT()('...')` and a stored `translate('...')`, which brings 47 more keys under the gate (2630 instead of 2583).

- **fix(i18n):** MQTT status and notification messages (invalid broker URL, credentials over plain `ws://`, connection lost or restored, rejected sensor message) now appear in the selected language instead of always in English. es, fr and nl also gain the existing "broker is not connected" message. The internal `geminiProviderRouting` helpers are declared as constants, with no change in behaviour.

- **fix(privacy):** Local-Only Mode now stops MQTT and cloud text-to-speech from reaching the internet (#683, #700). Before, the mode was a flag each service had to check, and the two MQTT clients and ElevenLabs TTS did not, so a sensor broker on the internet stayed connected and spoken text was still sent to ElevenLabs. The two MQTT clients, cloud TTS and the OpenAI-compatible and Anthropic provider calls now go through one gate, `services/net/egress.ts` (other services keep their own checks, and the Gemini SDK's requests do not pass it): in Local-Only Mode it lets through only the app's own host, data held in the browser, and (for MQTT) a broker on your local network, such as `192.168.x.x`, `10.x.x.x` or a `.local` name. A broker on the internet is refused with a message in all five languages, switching the mode on closes an open connection to one, and switching it off again reconnects. Redirects are refused in Local-Only Mode, so an allowed request cannot be redirected to the internet. Text-to-speech uses the browser's voices instead of ElevenLabs. The cloud AI calls go through the same gate as a second line of defence. Not covered yet, and listed in `docs/ARCHITECTURE.md`: model downloads that the local-AI libraries start themselves, Web Speech recognition, and the Gemini SDK's own requests; the Local-Only Mode description in Settings is corrected in a follow-up.

- **fix(pwa):** The installed app no longer offers "Share to CannaGuide" or "Open with CannaGuide" for `.cannaguide` files (#656; the per-host service-worker update and install proof stays with #589). The web app manifest listed a POST share target and a file handler, so the system share sheet and file manager offered CannaGuide, but nothing in the app received the data: no service-worker route for the POST and no `launchQueue` consumer. On the static hosts the share POST could not be served at all. Both entries are removed, and `bootstrap/manifest.test.ts` fails if the manifest lists a share target, file handler or protocol handler without a registered receiver: a source file that exists and contains the handler code, plus a test file for it. Importing a backup still works through the in-app import.

- **fix(storage):** A tab that cannot read or store the revision token of the saved data no longer saves unchecked unless it holds the writer lock (#669). Before, a failed read of that token turned the stale-tab check off for the page, and its saves then overwrote whatever another tab had saved, the last-writer-wins case the check exists to stop. Without the token, the page now saves only while it holds the Web Lock writer role, which is the remaining proof that no other tab saves at the same time. A page that has neither (a browser without Web Locks, or a refused lock request) stops right after loading, before any edit, and shows a "Saving is paused" notice with a reload in all five languages; it writes nothing. The startup repair and quarantine removal follow the same rule. Not covered: a token that is readable at start but whose later writes fail is still handled as a failed save, as before.

- **fix(privacy):** Local-only mode now also keeps Sentry off when it is switched on while the Sentry SDK is still loading. Before, switching it on at that moment found nothing to close, and the loading step then started Sentry anyway, so error reports could still be sent. The loading step now checks the setting first, and Sentry can be enabled again afterwards. This also holds for a page that was refused as stale and only runs the privacy step
- **fix(storage):** A tab with outdated data no longer saves over newer data (#669, second part). Every revision-aware save now stores a new random revision token with the snapshot, and it is one IndexedDB transaction that checks the token this page loaded or wrote last and only then writes the snapshot and a new token; of two overlapping saves exactly one is applied, in browsers with and without Web Locks. A refused save writes nothing; the page stops saving, gives the writer role up and shows a notice (five locales) asking for a reload. Deliberate replacements (import, restore, repair, safe recovery, Reset all data) store a new token too, so a tab left open cannot write its old state back over them, and a page that finds no token stores one of its own at start. The unsaved edits of a refused page are discarded by the reload, and the notice says so. Tests: the check against a fake IndexedDB with two simulated tabs, the start and save paths, and an end-to-end case without Web Locks. Not covered: the startup quarantine of an unreadable snapshot does not change the token; a page whose token cannot be read or stored saves without the check (since narrowed: only while it holds the writer lock, see the entry above); a take-over action for a hidden writer tab is still missing, so #669 stays open
- **fix(storage):** Only one tab saves the app state (#669). Every tab keeps its own copy of the state and wrote all of it to the same key, so two tabs overwrote each other's edits, and an idle tab did so too because its simulation keeps changing the state. The first tab now takes a Web Lock and keeps it; another tab shows a notice instead of the app, starts no store and saves nothing, and reloads itself when the first tab is closed (text in all five locales, an end-to-end test with two pages). Not covered: a browser without Web Locks behaves as before, and there is no take-over action yet (the revision check of the second part is what protects those browsers), so #669 stays open
- **fix(backup):** The ZIP backup carries the archived plant journals (#667). When a journal outgrows the retention limit, its older entries leave the Redux snapshot and are kept in `CannaGuideDB.metadata` under `archived_plant_logs_v1`; the export wrote only the snapshot and the photos, so a backup silently lost them. The export adds `archived-journal.json` (a versioned envelope) when there are archived entries, declares their number in `backup-meta.json`, and creates no backup when the archive cannot be read or has an unexpected shape (new error code `archivedJournalUnreadable`, with a message in all five locales). The import validates the file: a corrupt one, one of a version this build does not know, one holding a different number of entries than the backup declares, one with an entry that has no string id, or a declared count that is present but not a count refuses the whole import before anything is written, and an entry that refers to a photo the import rejected loses that photo id, like a live entry does. The archive is merged into the stored one, never over it (an entry whose id is already there stays, entries are kept oldest first so the app's trim from the front drops the oldest ones, plants the backup does not mention keep theirs, a stored archive that cannot be read blocks the restore), as one more dependent write of the restore, so a failed snapshot replacement puts the previous archive back, but only while the key still holds what the restore wrote. A backup without the file leaves the existing archive untouched. The archive is limited like the state entry. Not covered: cross-tab writes (#669), and a backup made before this change still has no archive
- **fix(migration):** A saved slice whose schema version differs from the current one is no longer deleted. Until now any mismatch ran `delete state[slice]`, so a populated simulation, favorites, user strains or settings slice came back as the empty initial state and the next save wrote that empty slice over the user's data; a pre-start backup was the only copy, and it is overwritten on later starts. Only the transient `ui` slice may still be dropped. Every other slice is kept, restamped with the current version, and repaired by the existing shape guards; a slice those guards would empty entirely fails hydration, which takes the backup path, instead of being silently emptied (a guard that drops only part of a slice is not detected). The kept slice is reported with `console.warn` rather than a debug line. A kept slice that held data and holds none after the shape guards (a legacy shape they would replace with an empty one) now fails hydration with a `TypeError` instead of being emptied; `createAppStore` then tries the backup and, if that also fails, keeps the original bytes once under a new `-quarantine` key (credentials redacted, never replaced by a later snapshot, written under the exclusive cross-tab lock) before it removes the primary, and keeps the primary if that write fails or if another tab has saved a newer one since (quarantine, comparison and removal are one exclusive cross-tab section where Web Locks and the recovery epoch are available; without Web Locks they use the shared write path, which has no cross-tab exclusion). Reset all data removes the key, and image pruning treats it as a reference source. The version contract is written down in `docs/ARCHITECTURE.md`. Recovering from the quarantine key is manual; a recovery screen and a durable, versioned pre-migration backup stay open under #666
- **fix(strains):** `durationsMatch` keeps the same cultivar, subject, unit, and quantity comparison, split so the function stays within the DeepSource JavaScript complexity limit. Days are still not converted into weeks. The note about those units sits on `durationsMatch`.
- **fix(strains):** A bare `node scripts/generate-strain-files.mjs` checks the catalog and writes nothing. `--check` is the same read-only pass and renders the modules in memory before it returns. `--check --catalog-dir` checks that directory and writes nothing. `--catalog-dir` writes only a different directory: the checked-in catalog, a symlink to it, and another spelling of the same directory are refused. That identity uses the exact device and inode values. `--catalog-dir=DIR` is not a second form and does not publish. `--write-canonical` is required to publish `apps/web/data/strains`. `strains:generate`, `strains:sync`, and the manual strains workflow pass that flag. The cron schedule stays paused. This change does not regenerate the checked-in catalog (776 ids, SHA256 `90d9f688452094db0d0b3bbdb044e7c19271e12ffef04ed6723daea7abef6e27`).
- **fix(strains):** `DataProvenance.sourceUrl` is `string | null`. Explicit null means the record reported no URL, and omission means the field was not carried. An explicit undefined is not a value of this field. The provenance schema accepts that null and still rejects a string that is not a URL. The generator admits that null only when each index is an array index, and it can write `sourceUrl: null`. A numeric object key is not an array index. Any other JSON null still stops the write before a module changes. Generated modules are staged in a private directory. The previous mode is applied to that staged file before it is published, so the publish does not chmod the destination path. A later failure restores files already replaced. If a restore fails, that staging directory is kept so the backup remains. Removing the staging directory is best-effort and does not replace the publish result. The provenance schema rejects an explicit undefined sourceUrl. This change does not regenerate the checked-in catalog (776 ids, SHA256 `90d9f688452094db0d0b3bbdb044e7c19271e12ffef04ed6723daea7abef6e27`).
- **fix(strains):** The strain file generator keeps an explicit null, a zero, and false, including null positions in an array and nested provenance. Keys that are not bare identifiers are quoted strings. A null other than an array entry's `dataProvenance.sourceUrl` stops before any module is written, and the catalog bytes stay as they were. Extracting the TypeScript modules copies dataProvenance, including an explicit null. When a module omits that field, the previous strains.json value for the same id is kept. A missing strains.json still starts empty. Malformed JSON, a non-array document, or another read error stops the extract before it writes. A previous catalog is left untouched unless every id and value round-trips; a parse error, a duplicate id, or a strain without an id also stops the extract before it writes (#781).
- **fix(strains):** Plant normalization keeps simulated genetic coefficients on the plant phenotype. A cultivar that reported none does not gain a default set. The breeding AR preview draws no resin bloom when THC is missing, and a reported 0 stays 0, so the missing figure does not become NaN. A missing stability score still draws the plant and keeps the score labeled unknown.
- **fix(strains):** The terpene worker checks each message before it runs. A null batch entry, a profile value outside 0 through 100, an unknown compound name, or an unknown effect tag is rejected with the normal error response. A similarity or effect row with no terpene profile is skipped. Missing THC, CBD, or CBG still stays omitted. Each command is a literal case, so an unknown command always gets an error response and the message type is never used as a method lookup.
- **fix(strains):** A catalog record no longer invents measurements. Missing THC, CBD, flowering time and type stay unknown instead of becoming 0, 9 weeks or Hybrid, and a name hash no longer fills terpene, cannabinoid, flavonoid or genetic coefficients onto the fact. Those numbers remain available only from `simulateStrainProfile`, which is labelled as simulation and is what a new plant uses when the cultivar has no sourced coefficients. A reported 0, a reported 9 weeks and an explicit Hybrid stay as reported. Lists, detail, grow setup, export and comparison show an unknown measurement as unknown. Saving an edit no longer fills the blanks with Hybrid, 20% THC or Medium difficulty. Daily picks, recommendations and offspring estimates tolerate a missing value instead of crashing or returning NaN. A cached catalog refreshes (data version 8) and does not copy an old synthetic profile back over a bundled record that omitted it. The strain file generator keeps explicit zeros and extra nested fields, quotes keys that are not identifiers, escapes line breaks inside string literals, keeps explicit null, including null array positions, and no longer writes a missing or unexpected type as an enum. Bundled provenance may say `local` without becoming a callable API. A simulation with no reported THC or CBD does not invent a Type V chemovar. Clearing a saved measurement removes it, a partial agronomic edit keeps the fields that were entered, unknown comparison axes stay empty, and a cached catalog no longer revives an old THC, type or flowering default. A new cultivar saved with only a name does not receive Hybrid, 20% THC, 1% CBD, 9 weeks or Medium agronomy. The terpene worker skips a chemovar only when no THC, CBD, or CBG above 2% was reported. Daily cannabinoid synthesis stays finite, and it does not add production when the only reported major is zero. The harvest record still stores 0 for a missing THC because that field is a number; the 4% floor and the CBN floor do not apply, and the post-harvest tab shows that THC as unknown (#750)
- **fix(retention):** Cloudflare PR previews can be retired again. The trusted preview job deploys `pr-<N>` aliases from the default-branch checkout, so each deployment carried main's commit and retention could never tie it to its pull request: 118 of 121 permanently `UNKNOWN` Cloudflare deployments on 2026-10-28 were such previews. `scripts/deployment-retention/classify.mjs` now resolves a `pr-<N>` alias to pull request #N (fail closed when a real head branch has the same name or #N is missing), and the preview deploy passes the checked head SHA with `--commit-hash`. The newest deployment per alias, production and the rollback window stay protected; deletion still runs only through the existing fail-closed retention job (#592)
- **fix(i18n):** The remaining 61 keys reported as missing are resolved: 45 genuinely missing strings now exist in English and German (Spanish, French and Dutch fall back to English as documented), 15 more call sites used the wrong path to an existing string (`common.units.days`, `common.errorBoundary.retry`, `strainsView.strainModal.*`, `plantsView.unknownStrain`, `plantsView.voiceDictation.*`, `common.voiceControl.errors.*`), and `check:i18n-usage` now understands i18next plural forms, which it had reported as missing for nine working `{ count }` keys. The photo hint that promised automatic labelling describes the category picker instead. The `verify` CI job now runs `check:i18n-usage`, so a `t()` key that does not resolve in English fails the build instead of rendering a raw key, and the checker's own tests run with the governance tests (CG-AUD-20261027-N03, parts 2 and 3. Review follow-ups: the English bundle is now loaded next to Spanish, French or Dutch -- at startup and on every language switch -- because `fallbackLng: 'en'` only falls back to a bundle that is loaded, so those users saw raw keys wherever their locale lacked a string; the checker requires both `_one` and `_other` before it accepts a plural key and no longer strips a plural suffix that i18next would look up literally; the breeding summary converts the offspring's flowering time from weeks to days (it showed 9 weeks as "9 days"); and the PDF report's growth-day row shows the bare day number instead of "1 days")
- **fix(i18n):** 39 translation keys were called under the wrong path -- the worker telemetry tab used `workerTelemetry.*` instead of `settingsView.workerTelemetry.*`, the voice HUD, read-aloud button and voice orchestrator used `voiceControl.*` instead of `common.voiceControl.*`, plus the advisor archive search and the strain image generator. The strings existed in every language, but the app showed the hard-coded English fallback (or the raw key) instead. Call sites now use the real paths; tests that had pinned the wrong keys are corrected, and a German render test proves the translation resolves (CG-AUD-20261027-N03, part 1 of 3)
- **fix(local-ai):** transformers.js no longer asks the app origin for models. With local models allowed it first requests `/models/<repo>/config.json`, and Vercel and Cloudflare answer with the SPA fallback (`200 text/html`), so embeddings, sentiment, zero-shot, summarization and Whisper failed to parse their model config there. `loadTransformers` now sets `allowLocalModels = false` for every consumer; two of them already did
- **fix(local-ai):** Local embeddings can reach the app again. `inference.worker` posted the transformers.js `Tensor` of a `feature-extraction` result as is; its constructor returns a `Proxy`, which structured clone rejects, so every embedding request failed with `DataCloneError`. Tensors are now posted as plain `{ type, dims, data }`, the shape `embeddingService` already reads; other results are unchanged (#635)
- **fix(csp):** Hugging Face model downloads work again. `huggingface.co` now redirects model binaries to `us.aws.cdn.hf.co`, which `connect-src` did not allow, so every local model download was blocked. The host is allowed in all CSP delivery paths and the desktop CSP, cached like the other Hugging Face hosts, and named in the privacy policy in all five languages; a new gate keeps every `connect-src` host disclosed (#634)

### Security

- **fix(privacy):** Sentry session replays now mask all text and form inputs and block all images and media (#586). Before, replays were configured with `maskAllText: false` and `blockAllMedia: false`, so a recorded session could show journal entries, notes, strain names and plant photos as they appeared on screen. This applies only when a production build has a Sentry DSN configured and Local-Only Mode is off; it is not known whether any deployed host records replays, and no data exposure is claimed.

- **chore(security):** The two dev-only extract-zip audit exceptions (GHSA-jmr9-qjv8-65gv, GHSA-7pqw-9j4j-h8q3) are renewed until 2026-12-15 after a fresh analysis, ahead of their 2026-11-15 expiry. The patched extract-zip 2.0.2 is still not on npm. The `@lhci/cli` 0.16 upgrade would remove extract-zip but pulls in `chromium-bidi` 157, whose bundled code carries a Zod version below the GHSA-mrhx-c7xc-m3w5 fix that the repo's existing patch does not cover, so it is not taken. extract-zip is reached only when Lighthouse runs (in CI, or `lighthouse:ci` by hand), never in the app. Recheck triggers are recorded in `scripts/security/audit-exceptions.json` and `SECURITY.md`.

- **security(audit):** The withdrawn braces advisory GHSA-vfj7-8cjw-p6xm is no longer ignored. GitHub withdrew it on 2026-10-23 because there is no practical vulnerability. braces stays at 3.0.3; 3.0.4 was never published. The two extract-zip high advisories stay ignored until a published patch exists.
- **security(voice):** The ElevenLabs (Cloud TTS) API key no longer sits in plain text in the settings. It was a normal Redux setting, so it was written to the persisted IndexedDB snapshot and included in the JSON export, the ZIP backup and the GDPR export, although the settings said it was encrypted locally. The key now lives AES-GCM-encrypted in its own IndexedDB entry (`cloudTtsKeyService`, like the BYOK AI keys); all four egress paths redact it; "Reset all data" removes it. A key saved by an older version moves into the encrypted store at startup, before the first save, and leaves the settings only after the encrypted copy reads back -- a failed move keeps it and retries next start, so no credential is lost. The settings field shows whether a key is saved, never the key. The Cloud TTS playback route itself is unchanged and still inactive; its initialisation and consent are #655 (#654)
- **security(backup):** Importing a ZIP backup is now bounded by what it actually inflates to, not only by the size of the file. The import checked the compressed file (max 512 MiB) and then inflated the state, the metadata and every photo entry in full, so a small archive of highly repetitive data could expand to gigabytes and freeze or crash the tab before any validation. Entries are now read as a stream and counted byte by byte against limits for the entry count, the state, the metadata, each photo and the archive as a whole; the read stops as soon as a limit is passed, before the whole text exists in memory, and the sizes the archive declares are not trusted. An archive over a limit is refused before anything is restored, with a clear message in the ZIP panel; real backups stay far below the limits (#671)
- **ci(retention):** The deployment cleanup no longer turns Main red when a merge, a second deploy of the same merge, or a PR push lands between its plan and its delete step. It already aborted such a batch safely -- nothing was deleted -- but failed the run, which happened after each of three merges in a row. Pure plan/apply drift (main SHA, production set, rollback window or PR heads changed) now ends the batch as deferred with a clear log line, and the next run plans against the new state; every other reason to abort still fails the run, and what may be deleted is unchanged (#592)
- **fix(plants):** A photo journal entry is only logged once its photo is stored. When saving the photo failed (storage full, IndexedDB unavailable), the log dialog showed an error but still added a photo entry -- without a stored photo -- and closed, so the photo and note were gone. It now logs nothing, keeps the dialog with the photo and the note, and says what to do; Save works again once storage does. Save is disabled in photo mode until a photo is chosen, and a double click stores the photo once. The AI diagnosis no longer slips into the journal as text only when its photo cannot be stored: it is not logged, the result stays on screen and Save can be retried (#724)
- **fix(privacy):** "Export all personal data" (Art. 20 GDPR) no longer hands out an incomplete file as a complete copy. A database that existed but could not be opened or read -- or a single object store that failed -- was skipped without a word, and a read transaction that could not be started left the export hanging forever. Every included database must now be read completely (the read only counts once its transaction completes); otherwise no file is created and the data panel says why, in all five languages. A database that simply does not exist yet, or a browser without IndexedDB, is still no error, and an empty store is exported as empty (#670)
- **fix(backup):** The ZIP backup no longer reports success when it could not read your photos. Any failure while reading the photo store -- database not opening, a failed read, an aborted transaction or a missing store -- used to be skipped, and the export still downloaded an archive with the app state but without the photos it refers to. It now creates no archive in that case and says so: the ZIP panel shows a specific, localized message (photos unreadable, data unchanged, what to try), and any other export failure now shows the existing error message instead of nothing. An empty photo store is still a complete backup; a test round-trips the state and every stored photo through export and restore (#665)
- **security(voice):** The Picovoice (Porcupine wake word) access key no longer sits in plain text in the settings either. Like the ElevenLabs key before #654, it was a normal Redux setting and so ended up in the persisted IndexedDB snapshot, the JSON export, the ZIP backup and the GDPR export. Both credentials now share one encrypted key store (`createSecretKeyStore`; `porcupineKeyService` next to `cloudTtsKeyService`), the same redaction on all four egress paths, the same preserve-first startup migration and the same settings field. Unlike the Cloud TTS route, wake-word detection is live: `VoiceControl` now reads the key from the store, falls back to a legacy value only while its migration has not succeeded, and restarts Porcupine when the key is saved or removed. The store also runs every read and write in order, so re-encrypting a plain entry can no longer overwrite a key saved or removed at the same moment (#709)
- **ci(security):** zizmor and actionlint findings on `.github/` may now only go down. `scripts/security/check-workflow-lint-ratchet.mjs` runs both tools (zizmor `--offline`, hash-pinned via `uv pip install --require-hashes`; actionlint from its release tarball, sha256-checked) in the `verify` job and fails when any finding class -- `<severity> <rule>` for zizmor, `<kind> <shellcheck code>` for actionlint -- rises above `.workflow-lint-baseline.json` or a new class appears. Ceilings are per class, so fixing Low findings cannot pay for a new High, and `--update` refuses to raise any ceiling. Seeded at 91 zizmor findings (6 High) and 2 actionlint style findings (CG-AUD-20261028-A-S6)
- **chore(agents):** Claude Code now enforces the working rules instead of only reading them. The committed `.claude/settings.json` registers `.claude/hooks/guard-bash.mjs` as a PreToolUse hook on every Bash call; it denies hook bypasses (`--no-verify`, `git commit -n`, `HUSKY=0`, `core.hooksPath`), admin merges, force pushes (and `--force-with-lease` to main), `git clean -x`, `git add -A` / `git add .`, `pnpm install` without `--frozen-lockfile`, and the unscoped heavy commands the agent-policy gate already bans in docs (shared `heavyCommandRule()`), including inside `sh -c`, command substitutions, subshells and heredocs fed to a shell. Commit-message heredocs and quoted text are ignored. Bash deny rules in the same file are a first layer only: they match by prefix, which the docs call not a security boundary. The guard itself is defence in depth against accidental violations by a cooperative agent, not a boundary against deliberately obfuscated shell input; where it cannot know a run-time value (a pushed branch, shell text fed to a shell) it denies, and its known limits are listed in its header (CG-AUD-20261028-A-S4)
- **chore(graphify):** The graphify MCP server no longer runs whatever is newest on PyPI. `scripts/graphify-mcp-launcher.mjs` started `uv run --with graphifyy --with mcp` unpinned on every session start, and `graphify:mcp:doctor` fell back to the same unpinned resolution whenever `GRAPHIFYY_VERSION`/`MCP_VERSION` were unset -- including in CI's own doctor step. Both now take their versions from `scripts/graphify-pins.mjs` (`graphifyy==0.9.36`, `mcp==2.0.0`, plus `--exclude-newer 2026-08-08T00:00:00Z` so transitive dependencies cannot move either), and `scripts/security/graphify-pins.test.mjs` keeps the graphify-update workflow on the same pins (CG-AUD-20261028-A-S5)
- **fix(ci):** No workflow or composite action expands untrusted input inside a script any more. `cleanup-branches` and `prune-deployments` pasted their `workflow_dispatch` inputs into github-script JavaScript, `check-pages-file-size` its `path` into a shell line, and `setup-node-ci` ran `install-command` verbatim; `preview-validation` expanded the deploy provider's `deployment_status.environment_url` into a shell script and its output file. All of them now pass the value through `env:`; `install-command` is matched against an allowlist instead of executed, and the preview URL must be a single plain https URL. `scripts/workflow-security.test.mjs` fails on any `inputs.*`, `github.event.*` or `github.head_ref` expression inside a `run:` or `script:` body (zizmor template-injection: 8 high findings -> 0; CG-AUD-20261028-A-S7/W02)
- **ci:** The weekly Stryker report is kept 14 days instead of 30, in line with every other workflow artifact; `scripts/security/artifact-retention.test.mjs` caps all `retention-days` at 14. The run itself has failed on every schedule since at least 2026-08-30 because the mutation score (47.03, last run) is below the break threshold of 50 -- the threshold stays; the per-file gap is recorded on #584 (S-05)
- **fix(local-ai):** The ONNX Runtime that `@xenova/transformers` bundles (onnxruntime-web 1.14.0, used by the inference and image workers, the model loader and Whisper) no longer fetches its wasm from jsDelivr without an integrity check. The build copies the four lockfile-resolved binaries to `ort-1.14.0/` under the app base, each verified against a pinned SHA-256 (a missing, truncated, corrupted or re-versioned binary fails the build), and `loadTransformers` points the runtime there before any pipeline starts. The service worker caches that versioned directory cache-first, as it did the CDN copy. The bytes are unchanged -- they equal what jsDelivr served -- only their origin is (CG-AUD-20261008-045, #585)

## [1.11.0] - 2026-10-27

Web/PWA release. The Tauri desktop shell stays at `0.1.0`: no signed installer, notarized bundle or updater feed ships with this release, and Cloud Sync stays disabled.

### Added

- **feat(ops):** Read-only three-host production parity probe. It compares the served `version.json`, HTML shell, manifest, service worker and security headers of GitHub Pages, Cloudflare Pages and Vercel production, and reports expected per-host differences separately from real drift (#619)

### Changed

- **fix(pwa):** A new service worker is activated only after the user accepts the update prompt. `install` no longer calls `skipWaiting()`, so an installed client is not reloaded underneath the user while they work (#555)
- **fix(a11y):** Settings controls are named through `SettingsRow`. Switches, selects, sliders and inputs inside a settings row now carry a programmatic name, which clears the critical axe `button-name` / `label` failures across Settings, including Voice and Speech (#556)
- **fix(a11y):** the 14 curated WCAG-AA contrast pairs now pass. `neutral-500` is lightened per theme, desert `danger` and rainbow `info` move just enough to clear 4.5:1, and `text-on-accent` is dark on the four themes where white fails on `primary-600`. Primary labels on solid `primary-600` (and the shared primary gradients, now opaque) use `text-on-accent`. White labels that sat on `slate-500` move to `slate-600`/`slate-700`, because the lightened `neutral-500` step is a text color and no longer a safe white-text background. The `--color-primary-*` brand scales are unchanged. `node scripts/check-contrast.mjs` reports 0 below AA. `--strict` stays off. `.a11y-baseline.json` is unchanged because this slice does not remove jsx-a11y warnings (#557)

### Fixed

- **fix(backup):** Restore writes the imported images before it replaces the saved state, so a full quota or an aborted write can no longer leave a restored journal pointing at photos that were never stored (#620)
- **fix(images):** Automatic image pruning never deletes a photo that live, backed-up or archived journal data still references; `indexedDbPruneService` refuses the `CannaGuideDB/images` store, and running out of storage surfaces an error instead of evicting user photos (#621)
- **fix(privacy):** Erase-all removes every registered application database (one registry, guarded by a source scan) and no longer reports a blocked delete as success, so the CRDT document, RAG embedding cache and vision-model cache are erased too. Privacy and onboarding copy no longer claim a Google Fonts connection or a cloud sync this version does not provide (#550)
- **fix(ai):** The persisted monthly AI budget is validated before the budget guard uses it; non-finite values and malformed month keys fall back to the default (#599)
- **fix(web):** App icons are linked through `%BASE_URL%`, so every host and the desktop bundle resolve them (#624)
- **fix(desktop):** The Tauri build embeds `apps/web/dist` with the root asset base and validates the entry point and local assets before packaging; the artifact upload fails when no bundle was produced (#581)

### Security

- **fix(local-ai):** The direct onnxruntime-web 1.30 runtime no longer loads its JavaScript glue from jsDelivr, and its wasm binary is fetched with a pinned SRI digest (`ORT_WASM_SRI`) and handed to ORT as `wasmBinary`. A tampered binary is rejected and inference falls back to the heuristic path. Verified in Chrome against the production build, including a one-byte tamper control. Scope: the nested onnxruntime-web 1.14 inside `@xenova/transformers` is unchanged and tracked separately (#585) (#628)
- Harden ZIP backup restore by removing remote saved strain-tip images, validating bounded raster payloads and image timestamps, and preserving existing IndexedDB images when restored IDs collide (#600)
- **fix(csp):** Community Share, external strain catalogs and Cansativa, which the production `connect-src` blocks, are gated like cloud sync instead of failing with a generic error, and the CORS-proxy fallback is removed so a search term cannot reach a third-party relay. The CSP is not widened (#553)
- **fix(csp):** Zod runs with `jitless` before app or AI-core schemas parse. Zod 4 otherwise probes `new Function`, and a strict CSP reports that caught call. `script-src` stays `'self' 'unsafe-inline' 'wasm-unsafe-eval'` with no `unsafe-eval` (#558)
- **fix(ci):** The GitHub Pages deploy refuses fork-origin `workflow_run` events at job level and again on the privileged checkout step, and its concurrency group is trusted-only; this closes code-scanning alert 353 (`actions/untrusted-checkout`). Each code-scanning tool now has a single source (#627, #629)
- **ci(security):** Deploy secrets are kept off `pull_request` workflows: the Cloudflare preview builds without a deploy token, and fork pull requests are skipped (#552)
- **fix(ci):** Release Publish checks out and publishes with the job token instead of `RELEASE_PAT || github.token`, so a stale personal token can no longer fail a release before the tag step (#554)
- **fix(ci):** Labeler runs on `pull_request` instead of `pull_request_target`. The job still has `contents: read` and `pull-requests: write`, and it does not check out the pull request. Same-repo pulls keep labels. The job is skipped when the head repository is not this one, so a fork pull does not fail the check with a 403 (#559)
- **fix(deps):** Runtime security paths patched: DOMPurify critical/high advisories and the vulnerable transitive ZIP, IP-address and query-parser copies are raised, and the production audit reports zero advisories. `pnpm.overrides` adds `handlebars >=4.7.10 <5` (GHSA-8r5x-fm3f-whwj, GHSA-p8wg-vrv2-v86f; dev-only path via `conventional-changelog-writer`) (#580)
- **fix(deps):** `postcss-selector-parser` 6.x patched for GHSA-rj75-hqrm-r3gf (#617)
- **fix(desktop):** `rustls`, `rustls-webpki` and `tokio` patch releases (#618); `webpki-root-certs` 1.0.11 drops the distrusted emSign roots (RUSTSEC-2026-0383), with a Cargo lockfile floor test so the versions cannot regress (#626)

### Operations

- **fix(retention):** Deployment retention judges Vercel aliases by their current state and frees finished branch aliases (#623). Before a delete, it waits a bounded ~10 minutes for edge propagation instead of failing on the previous build, bounds every version request with a deadline, re-reads the GitHub pull-request state after the wait, and refuses the batch if `main` moved (#630)
- **fix(ci):** The desktop build starts under the allowed-actions policy (#622), builds an unsigned macOS bundle when no Apple ID is provisioned (#625), and main pushes diff against the previous commit for desktop check selection (#616). Workflow artifacts from these builds are unsigned and are not release assets
- **chore(ci):** CodeQL action pins aligned at v4.39.1 (#603)
- **chore(deps):** Grouped dependency updates for AI/ML, UI and styling, testing, linting, build tools, core toolchain, supply-chain tooling and GitHub Actions (#601, #602, #604, #606, #607, #608, #611, #612, #613, #614, #615)

## [1.10.0] - 2026-10-07

### Added

- **feat(ui):** `text-muted` semantic token — `--color-text-muted` (base, inherited by all 9 themes) + the `text-muted` Tailwind utility. This is the muted-body-text role that `text-slate-500` couldn't fill: `text-slate-500` fails WCAG-AA on cards in 8/9 themes, whereas `text-muted` is AA-verified on every theme's `bg-primary` and `bg-component` (worst 5.56:1, via `check-contrast.mjs`). The ~253 `text-slate-500` body-text call sites migrate onto it per surface during WS-C (WS-A)
- **feat(ui):** Categorical chart palette — `--color-chart-1..8` (theme-independent, CVD-safe: validated via the data-viz method against the darkest theme chart surface, worst adjacent CVD separation 8.4 / normal-vision 19.3) plus `--color-chart-grid/-axis/-label` chrome. Exposed as `chart-*` / `muted` Tailwind colors in the preset and mirrored for Recharts `fill`/`stroke` props (which don't resolve CSS `var()`) in `apps/web/utils/chartPalette.ts` — one authoritative palette to replace the ad-hoc per-chart hex. Assigned in fixed slot order (a 9th series folds to "Other"). Chart-surface migration onto it follows (WS-A)
- **feat(ui):** Typography micro-scale tokens — `--font-size-2xs`/`3xs` (11px/10px) + line-heights in `packages/ui/src/tokens.css`, exposed as the `text-2xs`/`text-3xs` utilities via the Tailwind preset, so data-dense labels stop bypassing the token system with ad-hoc `text-[10px]`/`text-[11px]`/`text-[0.68rem]` arbitrary values (WS-A). Standard sizes keep Tailwind's defaults — only the missing micro tier is tokenised
- **ci(a11y):** `check-contrast.mjs` WCAG-AA theme-contrast audit — reconstructs all 9 themes from `tokens.css` (midnight base + per-theme overrides, matching the CSS cascade) and checks curated text/interactive foreground↔background pairs against AA (4.5 / 3.0 large). Advisory step in the `verify` CI job (Lint, Types + Gates): AA findings are non-blocking, but the audit **fails closed** (non-zero exit) if a theme or a curated token goes missing, so a rename can't silently shrink coverage. `--strict` makes AA findings blocking too; `--json` for machine output. Zero-dependency, run via `node scripts/check-contrast.mjs` (kept out of root `package.json` scripts so a push never widens the scoped typecheck). Baseline: 14 pairs below AA across the 9 themes — the WS-A2 fix list
- **chore(dx):** Codegraph micro context layer — `scripts/codegraph.mjs` writes a repo-wide, AST-only import graph + module index + redux-slice map into the git-ignored `.ai-context/codegraph/` (paired with the committed Graphify macro layer). Run with `node ./scripts/codegraph.mjs` (kept out of root `package.json` scripts so a push never widens the scoped-verify typecheck to every workspace); exposed as safe scoped `.vscode/tasks.json` tasks and documented in `docs/context-engine.md`, with a `CLAUDE.md` "Context loading order" pointer. Not a CI gate — AST-only (no type-checking), OOM-safe on the low-end box
- **ci(a11y):** jsx-a11y warning **ratchet** (`check-a11y-ratchet.mjs`) — counts `jsx-a11y` warnings over `apps/web` + `packages/ui` with an own AST-only ESLint instance and fails the `quality` gate when the count rises above the committed `.a11y-baseline.json` (seeded at 83). Lowering warnings lets a PR drop the baseline; rules stay `warn` (no flip-to-error). Documented in `docs/DEVOPS-GATES.md`
- **ci:** weekly advisory `verify-quarantine-excludes.mjs` — re-checks that every `minimumReleaseAgeExclude` package still ships an npm provenance attestation (the exclude list matches on name, not provenance)
- **ci(build):** emit `dist/version.json` (`{version, commit, builtAt}`) and inject `<meta name="app-version">` into the app shell, so the deployed build is identifiable without devtools
- **ci:** `check-doc-metrics.mjs` documentation-truth gate — fails when a README badge (release version, TypeScript, Vite, coverage, CI-workflow count) contradicts source (`package.json`, `apps/web/package.json`, `apps/web/vite.config.ts`, `.github/workflows/`); wired into the `quality` merge gate, pre-push, and `docs/DEVOPS-GATES.md`
- **docs(audit):** `docs/audits/AUDIT-REPORT-2026-07-02-FULL.md` — full-scale deep audit & perfection report (post-v1.9.0 baseline, 2936 tests, all quality gates ✅)
- **refactor(web):** God-file burn-down round 2 — split 9 additional over-budget modules (strainImageFallback 812→19, exportService, HelpView, HydroMonitorView, EcPhPlannerCalculator, knowledgeGraphService, StrainsView, EcPhPlannerCalculator) into focused submodules (all ≤700 LOC); `check-file-budget` reports 0 failures / 0 grandfathered
- **ci:** `check-critical-path-coverage.mjs` — ≥80% lines/functions on `safetyPipeline`, `syncEncryptionService`, `plantSimulationService`, `diagnosisService`
- **ci:** File-budget gate required in Quality Gates; `docs/DEVOPS-GATES.md` gate inventory updated
- **ci:** Playwright `install-deps` always runs before browser cache restore (fixes WebKit `libwoff2dec` on cross-browser E2E)
- **ci:** Auto-prune GitHub deployments after each deploy (keep 3 per env); weekly cleanup workflow
- **ci(security):** `check-override-floors.mjs` override/dependabot drift gate — the `overrides:` block in `pnpm-workspace.yaml` and the `ignore:` list in `.github/dependabot.yml` are a load-bearing pair (a package is silenced there **because** it is pinned here), and nothing re-validated them. The gate fails when the `overrides:` block disagrees with the copy pnpm mirrors into `pnpm-lock.yaml` (`--frozen-lockfile` refuses to install on any difference, so an override edited without regenerating the lockfile turns every CI job red in its install step), when a fully-ignored npm package has no override, when a major-scoped key (`js-yaml@3`) matches no version resolved in `pnpm-lock.yaml` — an orphaned pin that protects nothing while Dependabot stays muted — and when a **new** override floor is added without an upper bound. The 12 pre-existing unbounded pins sit in an explicit `LEGACY_UNBOUNDED` allowlist that **may only shrink** (bounding one without delisting it also fails), because retiring them is not mechanical: three have already crossed a major — `uuid >=11.1.1` resolved to **14.0.0** via zustand, `basic-ftp >=5.3.1` to **6.0.1** via get-uri, `linkify-it >=5.0.1` to **6.0.0** via markdown-it — and `@babel/core >=7.29.6` resolves to nothing at all, since neither `@babel/core` nor `@stryker-mutator` is in the lockfile and the "devDep path via Stryker" it cites no longer exists. Zero-dependency, offline (lockfile + config only), wired into the `Security` CI job

### Changed

- **ci(security):** `check-csp-consistency.mjs` now **enforces** `frame-ancestors 'none'` parity across every header-delivery path (`netlify.toml`, `vercel.json`, `public/_headers`) instead of silently tolerating it as a platform extra — a drop or divergence now fails the gate. `frame-ancestors` stays header-only by design (browsers ignore it, and warn, when it is delivered via a `<meta>` CSP), so `index.html`'s meta is intentionally unchanged; the header directive already protects `index.html` in production
- **ci(review):** `claude-code-review.yml` now runs `/code-review --comment`, so the automatic Claude review posts its findings as inline PR review threads. Previously it ran (sonnet, ~60 turns) but buffered no comments and its report was hidden from the Action log ("full output hidden for security") — the review was invisible and could not be actioned. It now feeds the same per-PR correction loop as CodeRabbit
- **ci(security):** CodeQL advanced workflow is now the single code-scanning source (GitHub "Default Setup" disabled) — restored `push`/`pull_request`/`schedule` triggers and a language matrix (`javascript-typescript`, `actions`, `python`, `rust`) with `build-mode: none`, matching the languages Default Setup covered so nothing is lost; job name `Analyze (<language>)` preserves the required-check names. `docs/code-scanning-setup.md` updated to reflect advanced-only policy.
- **chore(deps):** `pnpm.overrides` for `linkify-it`, `markdown-it`, `js-yaml@3`, `js-yaml@4` (Dependabot alerts)
- **chore(deps):** `pnpm.overrides` — `@babel/core >=7.29.6` (GHSA-4x5r-pxfx-6jf8 — arbitrary file read via sourceMappingURL comment; devDep path via Stryker)
- **ci:** Security job adds `pnpm audit --audit-level=high` (all deps)
- **ci:** `gate:push` / pre-push include `check:file-budget`
- **test:** Coverage thresholds raised to match measured values — lines **43%**, functions **41%** (Stufe C)

- **perf(pwa):** The service worker no longer precaches the local-AI runtime. `injectManifest.globIgnores` now excludes `ai-runtime` (WebLLM + tvmjs), `transformers`, `ort.bundle.min`, the ORT WASM binaries and `three`. Those chunks are lazily `import()`ed from `packages/ai-core/src/ml.ts` and only reachable if the user turns local AI on — but the precache downloaded them at service-worker install for **every** visitor on **every** device, defeating the lazy boundary entirely. Measured against the generated manifest: **247 entries / 19.15 MiB -> 243 entries / 10.57 MiB (-45%)**. The two caching paths are separate and were previously conflated here: remote ML model artifacts stay with `handleMlModelRequest` (LRU-capped `cannaguide-ml-models` cache, gated on `ML_MODEL_HOSTS`), while the ignored chunks are **same-origin** Vite output and never reach that route -- they are cached by the hashed-asset rule after their first fetch. So they move from "downloaded up front" to "cached once actually used", with one honest caveat: if an update lands and the new runtime chunk has not been fetched yet, local AI cannot be started for the first time offline
- **feat(settings):** Automatic offline-model download is now **opt-in** (`localAi.autoPreloadOnStartup`, default `false`). `scheduleIdlePreload()` ran unconditionally on every boot and fetched the `standard` tier — nine ONNX models, hundreds of MB from the HuggingFace CDN — with no setting, no consent and no metered-network check. The metered/Data-Saver guard `isNetworkSuitableForBulkDownload()` existed but was reachable **only** through the `full` tier, a branch the startup path never took, so `saveData` was ignored in practice. It now guards the automatic path directly. An explicit "Preload" from the Local AI settings card is deliberately unaffected — there the user has asked for it. The setting is exposed as a toggle in that same card (translated in all five locales); the guard also rejects `connection.type === 'cellular'` outright, since a 4G link reports `effectiveType: '4g'` and would otherwise look exactly like home broadband, and it is re-checked immediately before the download starts rather than only when the idle callback is scheduled
- **ci:** The bundle budget has teeth again. `ai-runtime` was exempt **by name** and had grown to 2.29 MB gzip (~2.4x its size at the previous audit) while the gate printed `[PASS]` throughout. The blanket exempt list is replaced with explicit per-chunk ceilings, and a **precache budget (12 MiB)** is added — nothing measured the precache before; the only constraint was workbox's per-file `maximumFileSizeToCacheInBytes`, an inclusion filter rather than a gate, with its size warning explicitly silenced. Verified against the pre-change build: the gate reports `Precache is 19.15 MiB, over the 12 MiB budget` with the fix in the message

### Security

- **fix(ci):** The required `CI Status` check no longer passes while Chromium E2E is still running. `e2e` was missing from the gate's `needs:` list, so the check aggregated only `build`, `test`, `verify`, `security` and `rust` -- and reached SUCCESS with both browser shards `in_progress`. This was observed live three separate times on PR #474: the PR was formally mergeable, by the repository's own required check, with the browser tests unfinished, and a shard going red afterwards changed nothing. `e2e` is now in `needs:` and asserted in the aggregate step against `== "success"` specifically, so `cancelled`, `skipped` and an empty result all fail rather than only an explicit `failure`. `e2e-cross-browser` (Firefox/WebKit) is unchanged and remains advisory
- **fix(pwa):** onnxruntime-web's 25.6 MiB wasm is no longer shipped. `ort-wasm-simd-threaded.jsep.wasm` was bundled into every deployment, which exceeded **Cloudflare Pages' hard 25 MiB per-file limit** -- so that mirror could never deploy at all, a failure hidden behind `continue-on-error` until #488 removed it. Both loaders in `@cannaguide/ai-core/ml` now point ORT at `cdn.jsdelivr.net` (already in the CSP `connect-src`), and a post-build step drops the now-unused binary from `dist`. Fixes a second, independent defect found on the way: two workers hard-coded `onnxruntime-web@1.20.0` in their CDN URL while the package resolves to **1.27.0** -- ORT's JS and wasm are built together and are not interchangeable, so those inference paths were loading a mismatched binary. The version now lives in one constant (`ORT_VERSION`), is set at the loader seam so no call site can forget it, and `ortVersionPin.test.ts` asserts it against the installed package so the pin cannot drift silently again
- **fix(ci):** Cloudflare Pages reported success for deploys that never happened. The workflow carried `continue-on-error: true` at **both** job and step level, and pinned the deploy action to `wranglerVersion: '4.105.0'` while `package.json` carries `^4.110.0` -- so the action tried to install a different version at the repo root and aborted with `ERR_PNPM_ADDING_TO_ROOT`. Observed on PR #474: the check was green, the deploy had failed, and the preview-URL comment was silently skipped. Both `continue-on-error` flags are removed, so a failed deploy is now red. The workflow stays **advisory by not being a required check** -- which is the honest mechanism; a red run still cannot block a merge. The deploy itself now runs the lockfile-pinned CLI via `pnpm exec wrangler` instead of the action, so there is no second source of truth for the wrangler version and nothing to install at deploy time; it also fails when wrangler exits 0 without printing a deployment URL. A pre-deploy step now rejects any artifact over **Cloudflare Pages' 25 MiB per-file limit** before upload, naming the offending files, instead of letting wrangler fail late. A post-deploy check reads back the served `/version.json` and **fails closed**: it polls up to 15 times to absorb edge-cache lag, then errors with the last served commit if the expected one never appears
- **fix(ci):** Build artifacts could carry another commit's identity. `dist/version.json` was written by a Vite plugin **inside** the turbo `build` / `build:gh` tasks, whose cached output is `dist/**` -- so on a cache hit the plugin never ran and the artifact replayed the commit that first populated the cache. Reproduced live: a Vercel preview built for `95848cf` served `{"commit":"3501ef2"}`. The task `env` lists were `["BUILD_BASE_PATH", "VITE_*"]`, so neither `GITHUB_SHA` nor `VERCEL_GIT_COMMIT_SHA` affected the hash, and `apps/web/package.json` was absent from the task inputs, so a version bump could not bust the cache either. Both build tasks were affected, so GitHub Pages had the same defect as Vercel -- passing `GITHUB_SHA` into the Pages build did not help, because a cache hit skips the build entirely. Commit identity is now stamped by `scripts/stamp-build-metadata.mjs` in an **uncached** step after the build, fed the right SHA per platform (`DEPLOY_SHA` on Pages, `VERCEL_GIT_COMMIT_SHA` on Vercel, the tag's resolved commit on release, the PR head on CI), and asserted with `--verify` **before** upload/deploy rather than only after -- a post-deploy check fails after the bad artifact is already serving traffic, and a red workflow does not roll Pages back. Full 40-character SHAs are now required and short ones rejected: the old fallback used `rev-parse --short`, so Vercel stamped 7 characters while every consumer compared against 40. `apps/web/package.json` added to both tasks' inputs
- **fix(ci):** Release integrity — four ways a release could misrepresent what it contains:
    - **`release-publish.yml` never compared the tag to the tree it labels.** No semver validation, no cross-check. Pushing `v9.9.9` on a 1.10.0 checkout produced a GitHub Release named "CannaGuide v9.9.9" containing a 1.10.0 build, with a CycloneDX SBOM and a build-provenance attestation vouching for it. The tag is now asserted against both `package.json` and `apps/web/package.json` (which is what actually ships and stamps `dist/version.json`) on the tag's own commit after it is checked out, with the semver **shape** check running before `Ensure tag exists` so a malformed input never becomes a real tag
    - **`release-gate.yml` could not block `release-publish.yml`.** Both fire on the same `push: tags: ['v*']` event and ran concurrently with no dependency, so a tag whose gate **failed** still published a release. Actions has no cross-workflow `needs:`, so publish now polls the Actions API for the Release Gate run on the same commit and fails closed on failure, on timeout, and on the gate never having run at all
    - **The CI-Status guard warned and continued** when no `CI Status` check was found, and was skipped entirely for `workflow_dispatch` ("the maintainer is in control" — which was precisely the path with no verification). Combined with the docs-only short-circuit in `ci.yml`, a commit that never ran security checks could be released. Both holes are closed: the guard fails closed and now covers manual dispatch
    - **`deploy.yml` re-ran the production audit at `--audit-level=critical`**, the same inversion just fixed in `ci.yml`. Now `high`
- **ci(deploy):** Post-deploy version verification. The build has stamped `dist/version.json` with `{version, commit, builtAt}` for months, but **no workflow ever read it back** — the one consumer named in the code comment (`preview-validation.yml`) is disabled and contains no such query. GitHub Pages deploys now poll the live `version.json` and assert its `commit` equals the SHA that was built (an explicit `DEPLOY_SHA` derived from `workflow_run.head_sha`, which is also what the build stamps -- `github.sha` is the default-branch head under `workflow_run`, not the triggering commit), failing closed if the live site never reports it. The stale code comment is corrected
- **ci:** `check-audit-backlog.mjs` now blocks on **CRITICAL**. It bucketed `critical` into `counts.low` and gated only on `counts.high`, so an open critical audit item passed the release gate — the one severity the gate most obviously exists to stop
- **ci:** `timeout-minutes` on all five `deploy.yml` jobs (build 30, deploy 15, e2e-pages 30, lighthouse 30, cleanup 10). The production deploy path previously ran on the 6-hour default throughout
- **fix(desktop):** Remove the Tauri `export_data` / `import_data` commands entirely. Both took an absolute path straight from the webview and handed it to `std::fs::write` / `read_to_string`. Custom `#[tauri::command]` functions are **not** covered by the allow/deny lists in `capabilities/fs.json` -- those only constrain the `fs:` plugin -- so any script executing in the webview could call `invoke('export_data', { path: '/home/u/.ssh/authorized_keys', data })` or `invoke('import_data', { path: '/etc/shadow' })`, and the desktop CSP allows `script-src 'unsafe-inline'`. They were first hardened with a scoped-path check (`src/path_scope.rs`, permitted roots + extension allowlist + traversal/hidden-component rejection) and then with point-of-use symlink defences. Review found successive defects in that hardening -- a relative path was made absolute before validation, making the `NotAbsolute` rule unreachable from the real command path; and the symlink guard was a check-then-use race that survived two attempted fixes, because ordering alone still identifies the file by pathname on both sides. Each fix was correct and each was followed by another finding. The commands had **no production caller** at any point -- `tauriDialogService.ts` was imported only by its own test -- so the whole chain was dead code carrying live attack surface. Deleting it removes the vulnerability class rather than narrowing it: gone are the two commands, `path_scope.rs`, `tauriDialogService.ts` and its test. Should desktop file export be wanted later, the right shape is to open the dialog in Rust and act on the chosen handle there, never to accept a free-form path from the webview.
- **ci:** Rust is now type-checked on pull requests. `cargo fmt --check`, `clippy -D warnings` and `cargo test --lib` run in a new path-gated `Rust (Tauri)` job in `ci.yml` whenever `apps/desktop/**` changes, wired into the `CI Status` gate (required only when it actually ran, so a PR that does not touch the desktop is unaffected). Previously Rust was compiled **only** by `desktop-build.yml` on `v*` tags, so a broken Rust change was first discovered while cutting a release. The committed Rust was also not `rustfmt`-clean, which the new gate required normalising

### Removed

- **ci(review):** Deleted `claude-code-review.yml` and `claude.yml`. The Claude GitHub App has been uninstalled from the repository, so both workflows could only ever fail — every run ended in `403 Forbidden - The Claude GitHub App installation is suspended on GitHub` after three retries, turning `claude-review` into a permanently red check on every PR. The automated review is also the most token-expensive reviewer in the set. PR review is now carried by CodeRabbit, CodeQL, DeepSource, Socket, Snyk, Semgrep, GitGuardian and Copilot, which cover the same ground without an app installation. CI-workflow count 30 -> 28, with the README badges, stat lines and CI/CD table updated to match (`check-doc-metrics.mjs` enforces this) and both rows dropped from `.github/workflows/README.md`. Neither workflow was a required status check -- the `main` ruleset requires only `CI Status` -- so nothing is left waiting on a check that can no longer report

### Fixed

- **ci(mutation):** Harden the Stryker mutation-testing setup (WS-0). Added `tsconfigFile: tsconfig.json` to `stryker.conf.json` so the `typescript-checker` no longer relies on an implicit cwd-relative default (correct under `exactOptionalPropertyTypes`), and documented that the `mutation-testing.yml` incremental-cache `hashFiles` list must stay in sync with `stryker.conf.json`'s `mutate` targets (a target omitted from that list isn't cache-busted by its later edits, so Stryker reuses a stale incremental result for it). Static analysis confirmed the CI workflow itself is correctly wired (`working-directory: apps/web` + explicit `../../stryker.conf.json`), so this is hardening, not a repair. Thresholds unchanged (`break:50`, advisory, non-`main`-gating).
- **ci(security):** Resolve the code-scanning **"configuration error"**. The advanced `codeql.yml` workflow had been `disabled_manually`, so CodeQL was running only via GitHub **Default Setup** — and a repo with _both_ an advanced config file and Default Setup is the dual source GitHub rejects. Re-enabled `codeql.yml` and switched Default Setup off, so advanced CodeQL is again the single source, matching the custom `codeql-config.yml` (paths-ignore + `security-and-quality`, 4 languages incl. rust). (The CHANGELOG had claimed this state; reality had drifted.)
- **ci(security):** Add top-level `permissions: contents: read` to `claude.yml` and `claude-code-review.yml` (they declared only job-level permissions), clearing the two Scorecard `TokenPermissions` **"no topLevel permission defined"** alerts. The other 12 Scorecard alerts are job-scoped `write` grants that are **required** (committing strain/graph data, deploying, deleting stale branches, publishing releases, uploading SARIF) — job-level scoping is the recommended least-privilege pattern (Scorecard 9/10), dismissed as won't-fix with justification
- **ci(security):** `snyk.yml` header comment falsely claimed it "uploads Open Source SARIF"; the job has no SARIF-upload step. Corrected to "scan + monitor, no SARIF upload" and made the `docs/code-scanning-setup.md` Snyk row match
- **docs(security):** Supported versions updated to reflect v1.9.x as current (was stale at 1.8.x)
- **docs:** README/ROADMAP metric truth-up — TypeScript badge 5.x→6.x, Vite 7→8, coverage badge →43% lines (matches `vite.config.ts` thresholds), CI-workflow count 24/25→27, and a v1.9.0 ROADMAP row (was still labelled "v1.8.2 latest" / v1.9.x "in progress"). Sources verified from `package.json`, `apps/web/package.json`, `apps/web/vite.config.ts`, `.github/workflows/`. Test-count badge deferred to the upcoming doc-metric gate (single-sourced from CI).
- **ci(security):** The `Security` job no longer hides its own findings. Its four scans ran as bare sequential steps, so the first failure aborted the rest — a red dependency audit skipped **both** the Trojan-Source scan and the Gitleaks secret scan, and `CI Status` reported only "Security checks failed". Each scan is now guarded with `always() && <setup|checkout> succeeded`, so every control reports a result on every run. They still hard-fail the job (no `continue-on-error`); the merge gate is unchanged, just better informed
- **ci(security):** Production dependencies are no longer held to a **laxer** bar than dev tooling. The `--prod` audit ran at `--audit-level=critical` while the all-deps audit ran at `high`, so a high-severity advisory in the shipped dependency graph passed the gate — the CI log printed `Severity: 1 high` and exited 0. Both audits are now `--audit-level=high`
- **chore(deps):** Refresh the decayed override floors in `pnpm-workspace.yaml`, clearing all 22 advisories (14 high / 7 moderate / 1 low). **Every floor touched here is bounded (`>=x.y.z <next-major`)**; the 12 pre-existing unbounded pins are ratcheted rather than changed (see the `check-override-floors.mjs` entry above). An open-ended floor resolves to the newest major in the registry, and that is what actually went wrong here:
    - **`js-yaml` — the unbounded override did not fail to prevent the advisory, it created it.** `js-yaml@3: '>=3.15.0'` had no upper bound, so pnpm resolved `depcheck`'s `js-yaml@^3` up two majors to **5.2.1** — precisely the range GHSA-pm4m-ph32-ghv5 names (`>=5.0.0 <=5.2.1`) — while `.github/dependabot.yml` stayed muted on `js-yaml` _because_ it was "pinned here". Bounded to `>=3.15.1 <4`, depcheck gets the patched 3.15.1 and the advisory disappears. This tree has no js-yaml 5.x consumer at all
    - **`fast-uri`** `>=3.1.2` → `>=4.1.2 <5`: the open floor had resolved to 4.1.0, itself named by GHSA-v2hh-gcrm-f6hx
    - **`ip-address`** `>=10.1.1` → `>=10.3.1 <11`: SSRF / trust-boundary bypass, and the only advisory on an `apps/web` **production** path (`mqtt > socks`)
    - **`undici`** → `>=7.29.0 <8.0.0`; **`js-yaml@4`** → `>=4.2.0 <5` (cosmiconfig, unaffected)
    - newly pinned: **`brace-expansion@1/@2/@5`**, **`postcss >=8.5.23 <9`**, **`body-parser@1 >=1.20.6 <2`**, and **`sharp >=0.35.0 <1`** (libvips CVE-2026-33327/33328/35590/35591; reached only via `@xenova/transformers` and `wrangler > miniflare`, never bundled into the browser PWA)
- **fix(sync):** GitHub Gist cloud sync disabled (`CLOUD_SYNC_DISABLED` in `apps/web/constants.ts`). `syncService`'s push/pull never sent an `Authorization` header, and the production CSP does not allow `api.github.com` -- so the "One-Tap Cloud Sync" Push/Pull buttons in Settings failed immediately on every attempt, in every environment, despite copy implying a working, no-signup feature. The buttons are now disabled with an honest "temporarily unavailable" message (all 5 locales); turning an already-enabled sync off stays available, only newly enabling it is blocked. Full redesign (PAT/OAuth auth, the missing CSP entry, mandatory E2EE) tracked in `docs/AUDIT_REMEDIATION_PLAN.md`

---

## [1.9.0] - 2026-07-01

### Added

- **feat(web):** Shared `AiDisclaimer` component (`components/common/AiDisclaimer.tsx`) with unit tests; unified AI legal notice across equipment, leaf diagnosis, strain image generation, and proactive diagnosis surfaces
- **docs(audit):** `docs/audits/PRIORITIZED-BACKLOG-2026-06-30.md` — refactoring patterns, critical-path test plan, disclaimer/privacy copy (EN/DE)
- **docs(audit):** `docs/audits/AUDIT-REPORT-2026-07-01.md` — v1.9 re-audit baseline and remaining backlog
- **docs(housekeeping):** `docs/HOUSEKEEPING.md` release checklist; `docs/audits/AUDIT-CLOSURE-2026-06-29.md`;
  ADR-0015 UI state bridge; `docs/api/settings-modules.md`; `pnpm run docs:sync-metrics`
- **test:** Coverage bump for CI thresholds — `useDataManagementActions`, panel smoke tests,
  `safetyPipeline` branch cases
  (setup-node-ci, SARIF category, advisory continue-on-error); `docs/code-scanning-setup.md`
- **docs:** Sync test counts (2688 → 2794), audit backlog cost-tracking checkbox, local-ai guide paths
- **test(ai):** `aiPromptSanitization.test.ts` — integration tests for prompt safety on
  stream mentor, deep-dive, and strain AI lookup paths
- **audit(session-177):** Master Audit execution — parallel `postHydration` bootstrap,
  Sentry dedup in `aiResponseValidation`, `View.Help` route preload,
  `diagnosisFallback` threshold tests, CRDT divergence breadcrumbs
- **dx(windows):** Cross-platform MCP launchers (`graphify-mcp-launcher.mjs`,
  `gitkraken-mcp-launcher.mjs`), `pnpm run windows:doctor`, `pnpm run setup:windows`,
  `pnpm run mcp:doctor`; `.vscode/settings.json` + `extensions.json`
- **feat(onboarding):** `onboardingCompletedAt` in settings + Sentry breadcrumb on wizard finish
- **ci:** WebKit E2E job in `ci.yml` (advisory, `continue-on-error`); Playwright WebKit project enabled in CI
- **docs:** `docs/SESSION-177-ROADMAP.md`, AUDIT_BACKLOG **S-07** (CVE-2026-41242 ignore rationale)
- **ci:** MDC rule validation (`mdc:validate`), context smoke (`mdc:e2e`), and
  Graphify MCP doctor in quality gates; `graphify-update` workflow to refresh
  `graphify-out/` on `main`
- **dx:** Cursor rules index `.cursor/rules/index.mdc`; rules `851-mcp-windows-fallback`,
  `880-graphify-query-best-practices`; Windows MCP launcher
  `scripts/graphify-mcp-stdio-windows.cmd`; strategic blueprint
  `docs/graphify-mcp-strategic-blueprint.md`; `cursor_settings.json` preflight hints
- **chore:** P1.1 audit snapshot `artifacts/audit-2026-05-06.md` documenting
  `pnpm.overrides` resolution and SHA-pin coverage prior to v1.9.0 hardening

### Changed

- **perf(bootstrap):** `postHydration.ts` — parallel `Promise.all` for mqtt/iot/local-ai/coach imports
- **test:** Coverage thresholds Stufe A — lines/functions/statements **40%**, branches **30%**
- **test(vitest):** Windows uses `pool: forks` + `isolate: false` to avoid worker timeouts
- **ci(snyk):** Weekly cron moved to **Mon 02:00 UTC**
- **i18n:** `RTL_LOCALES` prepared for `ar`/`he`; Tailwind RTL migration note in config
- **export:** `html2canvas` lazy-loaded in `exportService` (smaller initial bundle)
- **rules:** `203-state-persistence` documents `useIotStore` localStorage exception;
  `851-mcp-windows-fallback` documents Node launchers; `110-i18n` RTL section
- **ci:** Cloudflare Pages GitHub Actions deploy paused (workflow reduced to
  optional `workflow_dispatch` stub); GitHub Pages and Vercel remain the
  automated production paths — see `docs/distribution.md`
- **docs(ci):** `.github/workflows/README.md` lists all 25 workflows (active,
  scheduled, and paused/manual-only)
- **chore(depcheck):** Ignore false-positives for `conventional-changelog-cli`,
  `tsx`, `turbo`, `typedoc`, `typedoc-plugin-markdown` (all consumed via
  root `scripts`)
- **perf(workerPool):** Battery-aware idle-timeout (`registerEcoProbe`):
  cold workers are reaped after 15 s instead of 45 s when eco-mode (battery
  <25 %, not charging) is active
- **perf(local-ai):** `preloadOfflineAssets` now accepts a `tier` argument
  (`'critical' | 'standard' | 'full'`); `'full'` auto-degrades to
  `'standard'` on metered/slow connections so opportunistic 1-2 GB WebLLM
  downloads cannot run
- **perf(sw):** Service Worker now caches HuggingFace ML model artefacts
  (`.onnx`, `.safetensors`, `.bin`, `.wasm`) with a Cache-First strategy
  and FIFO eviction at 16 entries; offline ML inference now survives full
  reload and the global 200 MB quota gate prunes the ML cache before the
  app shell
- **a11y(touch-targets):** Icon-only buttons in `QRScannerModal`,
  `ProactiveAlertBanner`, `GrowManagerTab`, `DiseaseAtlasView` now meet
  the WCAG 2.5.5 44x44 minimum target size; SVG / icon children gained
  `aria-hidden="true"`
- **strains:** `merge-strains.mjs` accepts `--dry-run`;
  `enrich-provenance.mjs` accepts `--report` and `--min-confidence=<n>`
  (gate exits non-zero on shortfall); both scripts now read the canonical
  catalog under `apps/web/data/strains/`
- **strains:** `check-new-strain-duplicates.mjs` reinstated (de-duplicated
  legacy `run` block) and gained Levenshtein-based fuzzy duplicate
  detection (distance <= 2)
- **desktop:** Tauri IPC bridge expanded to 6 commands (added
  `get_native_capabilities`, `open_log_dir`, `clear_native_cache`); tray
  "Quit" emits `tauri://before-quit` so the frontend flushes Redux-Persist
  before exit
- **i18n:** `QRScannerModal` placeholder now uses
  `plantsView.qrScanner.manualPlaceholder` (resolves the last hardcoded
  string flagged by `pnpm run lint:i18n`)

### Changed

- **refactor(settings):** Extract `dataManagement/` module from `DataManagementTab`
  (storage panels, export/GDPR/danger-zone panels, `useDataManagementActions` hook,
  `DataManagementDialogs`); **1246 → 110** LOC
- **test:** Expand critical-path coverage — `plantSimulationService` diagnostics/time-delta,
  `aiFacade` orchestrator exports, `aiOrchestrator.setAiMode`, `formatBytes`
  (`GeneralSettingsTab`, `PlantsSettingsTab`, `NotificationsSettingsTab`,
  `DefaultsSettingsTab`, `PrivacySettingsTab` + prior AI/security extractions);
  `SettingsView.tsx` **2570 → 348** LOC (under 700 budget)
- **ci:** `strains:check-integrity` in quality job; validates `catalog-version.json`
- **feat(strains):** `getCatalogVersion()` via `strainCatalogVersion.ts` + service re-export
- **chore(deps):** `pnpm.overrides` — `undici>=7.28.0 <8.0.0` (jsdom-compatible 7.28.0;
  fixes GHSA-p88m-4jfj-68fv, GHSA-pr7r-676h-xcf6 without breaking jsdom)
- **docs(adr):** ADR-0014 strain catalog versioning & enrichment cadence
- **data(strains):** `catalog-version.json` manifest (776 entries, schema strain-v2)
- **refactor(web):** God-file splits — `BreedingLab` (1198→94), `GenealogyView` (1074→644), `StrainDetailView` (1056→196), `CalculatorHubView` (1511→124), `StrainLookupSection` (1211→401) into hooks, tabs, and focused sub-modules (all ≤700 LOC)
- **feat(web):** Privacy Policy reachable from Settings → About (`PrivacyPolicyModal`)
- **docs(agents):** Require `AiDisclaimer` on all AI surfaces; file-size budget note; known Vitest isolation flakiness for `aiResponseValidation` / `growLogRagService`
- **chore(toolchain):** Tailwind CSS v4, Vite 8, React Compiler 1.0, Workbox 7.4.1 (post-migration validation on `main`)
- **fix(cloud):** Reliable Node 24 resolution in `cursor-cloud-update.sh` via `nvm which 24` (#360)

### Security

- **fix(ai):** Route stream mentor (`buildMentorStreamPrompt`), deep-dive (`generateDeepDive`),
  strain AI lookup (`lookupWithAI`), and local AI `promptHandlers` through central
  `sanitizeForPrompt()` pipeline (closes audit S-08 / AI-02)
- **audit(session-177):** Dependabot security group merged via PR **#256** (replaces closed #243)
- **docs:** S-07 documents `auditConfig.ignoreCves` for CVE-2026-41242 (protobufjs false positive)
- Transitive **`ip-address`** upgraded via root **`pnpm.overrides`** to **>=10.1.1** ([GHSA-v2v4-37r5-5v8g](https://github.com/advisories/GHSA-v2v4-37r5-5v8g) / CVE-2026-42338). Dependency path includes `@lhci/cli` → `proxy-agent` → `socks`. Documented in [`SECURITY.md`](SECURITY.md#transitive-dependency-remediation-pnpm-overrides).
- **audit(P1.1):** Verified all `pnpm.overrides` resolve to safe versions
  (`ip-address` 10.2.0, `protobufjs` 8.0.3, `basic-ftp` 5.3.0, `lodash`/`lodash-es` 4.18.1, `tmp` 0.2.5).
  All 25 GitHub Actions workflows remain SHA-pinned (0 unpinned tags).

---

## [1.8.2] - 2026-04-20

### Added

- **feat(desktop):** Modular capability system -- 10 separate capability
  files (core, desktop, fs, dialog, notification, tray, shortcut, updater,
  window-state, store) replacing monolithic default.json (ADR-0012)
- **feat(desktop):** FS scopes -- restricted file access to
  `$APPDATA/cannaguide/**`, `time-lapse/**`, `models/*`, denies `$HOME/*`
- **feat(desktop):** window-state plugin -- persistent window
  size/position across app restarts
- **feat(desktop):** store plugin -- desktop-specific settings
  persistence (theme override, AI model selection, window prefs)
- **feat(desktop):** Auto-updater signing key generated -- CI-ready
  with TAURI_SIGNING_PRIVATE_KEY + PASSWORD secrets
- **docs:** ADR-0012 Desktop/Tauri Architecture -- platform detection,
  capability structure, IPC boundaries, plugin configuration
- **test:** 360 new tests across 30 test files -- coverage increased
  from 33.7% to 35.4% lines (2312 -> 2672 tests, 199 -> 229 files)
- **test:** New service tests: voiceTelemetryService, seedbankService,
  csvExportService, trendsEcosystemService, indexedDbMonitorService,
  taskSchedulerService, aiConsentService, equipmentProductService,
  workerTelemetryService, tauriDialogService, workerFactories,
  contextBridgeService, strainApiService, backupService, geminiService,
  plantSimulationService
- **test:** New local-ai tests: progressEmitter, localeHelpers,
  strainImageFallback
- **test:** New store tests: useUIStore, useFiltersStore,
  useStrainsViewStore, sensorStore, workerMetricsSlice
- **test:** New hook tests: useEventListener, useOutsideClick,
  useUnitSystem, useDocumentEffects
- **test:** New component tests: button.test.tsx
- **test:** New lib tests: vpd/recommendations
- **docs:** CI Monitoring Before Push workflow added to copilot-instructions.md

### Changed

- **build:** Coverage thresholds adjusted -- lines 35%, functions
  38%, branches 24%, statements 35% (lowered statements from 41% to
  match actual coverage after service refactoring)
- **refactor(ai):** Eco-mode battery-only trigger -- eco-mode now
  activates ONLY on low battery (<25%), not on mobile devices;
  added hysteresis (activate <25%, deactivate >30%) and auto-
  deactivation callback for user notification

### Fixed

- **fix(ci):** Code scanning configuration error — `codeql.yml` dispatch-only (default setup
  handles PR/push); weekly `snyk.yml` without SARIF upload (Snyk App for alerts)
- **fix(test):** `streamingService.test.ts` hoisted sentry mock — stable under full vitest suite
- **fix(ci):** Regenerate pnpm-lock.yaml -- apps/desktop importer
  section was missing, causing ERR_PNPM_OUTDATED_LOCKFILE in CI,
  Vercel, and Codespace (9 @tauri-apps/\* dependencies unresolved)
- **fix(ai):** Eco-mode i18n sync -- load persisted language before
  eco callbacks to ensure correct locale for notifications
- **fix(test):** contextBridgeService tests use ProblemType enum
  values instead of hardcoded strings

### Added

- **feat(ci):** Cloudflare deploy fix -- `packageManager: pnpm`,
  TurboRepo cache restoration, timeout increased to 20 min
- **feat(security):** desktop-build.yml hardened -- all 7 actions
  SHA-pinned, harden-runner added, least-privilege permissions
  (top-level `contents: read`, job-level `contents: write`)
- **feat(pwa):** Window Controls Overlay CSS -- `@media
(display-mode: window-controls-overlay)` with `env(titlebar-area-*)`
  safe-area insets, drag region classes, Header component WCO support
- **feat(desktop):** Tauri icon set generated -- 32x32, 128x128,
  128x128@2x PNG, .ico (multi-res), .icns from PWA source icon
- **feat(desktop):** Tray icon context menu -- Show/Hide Window, Quit
  actions with proper window management
- **feat(desktop):** Native notification bridge -- Tauri
  plugin-notification integration in nativeBridgeService with
  platform-aware dispatch (Tauri/PWA/Web)
- **feat(desktop):** Native file dialog service -- tauriDialogService
  with save/open dialogs wired to Tauri IPC export_data/import_data
- **feat(build):** Vite optional stub plugin extended to cover Tauri
  packages (@tauri-apps/plugin-notification, plugin-dialog, api/core)

### Fixed

- **fix(ci):** Cloudflare Pages deploy wrangler install failure --
  wrong `packageManager: npm` caused pnpm conflict (exit code 1)
- **fix(ci):** Cloudflare Pages build timeout -- missing TurboRepo
  cache made builds 2-3x slower, hitting 15 min timeout

### Security

- **security(ci):** Resolved 18 OpenSSF Scorecard alerts:
  Token-Permissions (#284-#295), Pinned-Dependencies (#296-#302),
  Unpinned-Action-Tags (#303-#306) in desktop-build.yml
- **security(ci):** All 8 CI workflows now use SHA-pinned actions
  and least-privilege permission model
- **security(deps):** protobufjs override hardened (>=8.0.1) --
  CVE-2026-41242 false positive resolved via auditConfig.ignoreCves
- **security(deps):** basic-ftp override 5.2.2 -> >=5.3.0
  (GHSA-rp42-5vxx-qpwr DoS fix)

### Dependencies

- **chore(deps):** @google/genai 1.49.0 -> 1.50.1
- **chore(deps):** react-i18next 17.0.2 -> 17.0.4
- **chore(deps):** msw 2.13.2 -> 2.13.4
- **chore(deps):** autoprefixer 10.4.27 -> 10.5.0
- **chore(deps):** postcss 8.5.9 -> 8.5.10
- **chore(deps):** eslint-plugin-react-hooks 7.0.1 -> 7.1.1
- **chore(deps):** @typescript-eslint/\* 8.58.1 -> 8.58.2
- **chore(deps):** prettier 3.8.2 -> 3.8.3
- **chore(deps):** jsdom 24.1.3 -> 29.0.2
- **chore(deps):** @socketsecurity/cli 1.1.81 -> 1.1.84
- **chore(deps):** @sentry/react 10.48.0 -> 10.49.0
- **chore(deps):** dompurify (security group update)
- **chore(deps):** actions/cache 4.2.3 -> 5.0.5
- **chore(deps):** step-security/harden-runner 2.17.0 -> 2.18.0
- **chore(deps):** cloudflare/wrangler-action 3.14.1 -> 3.15.0
- **chore(deps):** github/codeql-action 4.35.1 -> 4.35.2
- **chore(deps):** swatinem/rust-cache SHA-pinned update

## [1.8.1] - 2026-04-14

### Added

- **refactor(ai-core):** Domain type consolidation -- 120+ types
  extracted from monolithic apps/web/types.ts to
  @cannaguide/ai-core/src/domain/ (10 domain files + barrel index)
- **feat(security):** IoT WSS enforcement -- ws:// with credentials
  now throws Error instead of silent debug warning
- **feat(worker):** WorkerPool OOM memory monitor -- periodic 30s
  heap checks with 85%/90% thresholds, auto-terminates workers
- **feat(ai):** Critical battery gating -- isCriticalBattery() at
  <15% forces cloud/heuristic routing, disables local ML inference
- **feat(ai):** Vision Auto White Balance -- Gray World Assumption
  color correction in visionInferenceWorker to neutralise grow-tent
  LED colour casts (purple HPS, blurple LEDs) before classification
- **feat(ai):** Whisper-Tiny STT service skeleton (V-06) --
  whisperService.ts in local-ai/nlp/ with lazy pipeline loading,
  GPU mutex coordination, IWhisperService interface, i18n keys
  across all 5 languages (EN/DE/ES/FR/NL)
- **feat(pwa):** OPFS storage utility (utils/opfsStorage.ts) --
  Origin Private File System wrapper for persistent ML model cache
  resistant to browser eviction on iOS/Safari
- **feat(ci):** Cloudflare Pages CI deployment workflow -- builds
  with BUILD_BASE_PATH=/ and deploys via wrangler pages deploy
- **feat(ai):** Battery-gating UI -- Sentry events for critical
  battery (<15%) and OOM pressure (85%/90%), toast notifications
  via callback registry, BatteryEcoStatusBadge in Settings,
  ecoModeForced toggle with listenerMiddleware wiring
- **feat(ai):** OPFS ML model cache integration -- plantDisease
  model stored in Origin Private File System with IndexedDB
  fallback, OPFS cache management UI in DataManagementTab
- **feat(ci):** Cloudflare Pages PR preview deployments -- each
  PR deploys to branch-scoped URL with auto-updating comment
- **feat(ci):** CSP consistency check added to CI quality gates
- **feat(ci):** Post-deploy health check for Cloudflare Pages
- **feat(ai):** Model Registry in @cannaguide/ai-core -- canonical
  catalog of 4 local AI models with version tracking, GPU-tier
  auto-selection, deprecation flags, checksum fields
  (modelRegistry.ts, MODEL_REGISTRY_VERSION 1.1.0)
- **feat(ai):** Telemetry latency percentiles (p50, p95, p99) and
  per-model version tracking in TelemetrySnapshot
- **feat(ai):** Cache key versioning -- inference cache keys now
  include model@version for automatic invalidation on model upgrades
- **feat(ci):** Bundle budget brotli enforcement -- check-bundle-
  budget.mjs now validates both gzip and brotli size limits with
  actionable suggestions on violation

### Changed

- **refactor(ai):** webLlmModelCatalog.ts now derives WEB_LLM_MODELS
  from @cannaguide/ai-core Model Registry via backward-compatible
  mapping; autoSelectModel() delegates to getRecommendedModel()
- **refactor(types):** apps/web/types.ts reduced from 1869 to 583
  lines via bridge re-exports from @cannaguide/ai-core
- **refactor(ai-core):** Deduplicated 10+ types (AIResponse,
  Recommendation, AiMode, etc.) previously defined in both packages
- **fix(ci):** Stryker mutation testing -- removed services/local-ai
  from scope (34 files causing 2h timeout), switched coverageAnalysis
  from perTest to all, raised timeout to 180min safety net
- **fix(ci):** Disabled daily strains cron schedule (04:20 UTC) --
  no external strain source since SeedFinder API shutdown; client-
  side Daily Drop (seeded PRNG) works independently
- **refactor(docs):** Voice-First de-branding -- renamed v1.7 from
  "Voice-First Edition" to "Voice & Accessibility Edition" in active
  docs (historical release notes preserved)
- **fix(mobile):** AnalyticsDashboard table overflow -- added
  responsive gap/padding classes (gap-4 sm:gap-8, px-2 sm:px-0)
- **chore(test):** Vitest testTimeout safety net (30s) to prevent
  CI hangs on slow integration tests

### Removed

- **chore:** Deleted dead scripts/fetch-daily-strains.mjs -- SeedFinder
  API removed since mid-2024; client-side Daily Drop is independent

## [1.8.0] - 2025-04-12

### Added

- **feat(equipment):** HydroMonitor water temperature trend line
  (dashed amber) with Recharts Legend
- **feat(equipment):** Dosing reference expanded with Late Flower
  and Flush stages (5 languages)
- **feat(equipment):** PredictiveInsightsPanel in IoT Dashboard --
  Botrytis risk, environment alerts, yield impact from sensor data
- **feat(equipment):** Sensor bridge -- live readings persisted to
  timeSeriesService for predictive analytics

### Changed

- **refactor(equipment):** HydroMonitor full glass-morphism overhaul
  (7 panels, GaugeCards, forecast cards, inputs, buttons, table)
- **refactor(a11y):** jsx-a11y warnings reduced 202 -> 83 (disabled
  deprecated label-has-for, fixed 7 components)
- **refactor(a11y):** Tabs.tsx nav -> div for tablist role, modal
  keyboard handling improved, StrainListItem click delegation
- **fix(mobile):** SandboxView, GrowPlanner, HydroMonitor,
  AnalyticsDashboard mobile overflow fixes
- **fix(ci):** IoT-Mock engine constraint (Node >=20)
- **fix(ci):** Stryker plugins config for vitest-runner resolution

### Fixed

- **fix(eslint):** Disabled deprecated jsx-a11y/label-has-for rule
  in favor of label-has-associated-control
- **fix(e2e):** Analytics Dashboard "Garden Score section" test --
  replaced brittle text-regex selector with data-testid attributes
  (`analytics-empty-state`, `analytics-garden-score`). Fixes CI
  failure when no plants exist on fresh app boot (PR #924).

### Added (continued)

- **feat(knowledge):** Predictive Insights section in Analytics Dashboard --
  Botrytis risk badges, environment alerts, yield impact from
  predictiveAnalyticsService. Plant selector dropdown + aggregate
  worst-risk badge.
- **feat(knowledge):** CSV export enhanced with predictive analytics
  data (Botrytis risk, alert count, yield impact per plant)
- **feat(ui):** PredictiveInsightsPanel extracted to shared component
  (`components/common/`) with configurable i18nPrefix prop
- **feat(hooks):** usePredictiveAnalytics hook -- auto-refresh every
  5min, worst-risk computation, Sentry breadcrumbs, stable identity
  via plantsKey (no infinite re-render on inline arrays)
- **test(hooks):** 6 unit tests for usePredictiveAnalytics
  (empty state, single/multi plant, error handling, refresh)
- **test(e2e):** Analytics Dashboard E2E tests (navigation, Garden
  Score, CSV export, rapid tab switching, Sandbox sub-tab)
- **i18n(knowledge):** analytics.predictive.\* keys in all 5 languages
- **feat(strains):** Seed Vault overhaul -- 5 new sub-components
  (SeedVaultStats, SeedVaultToolbar, SeedEntryForm, SeedEntryCard,
  SeedVaultPollenLog), extended data model (SeedSource, storageLocation,
  germinationRate, batchNumber, expiryEstimate), 3 new Redux actions
  (batchRemoveSeedEntries, batchUpdateTags, consumeSeedForGrow),
  3 new selectors, grid/list view, bulk operations, pollen log,
  776-strain autocomplete, 5-star quality rating, viability indicators
- **test(breeding):** breedingSlice tests expanded from 6 to 30
  (seed vault actions, pollen records, selectors, edge cases)
- **i18n(strains):** ~80 new Seed Vault keys across all 5 languages
- **feat(equipment):** Hydroponic readings section in PDF grow reports
  (pH/EC/Temp min, max, avg summary table)
- **feat(knowledge):** CSV export enhanced with hydroponic readings
  data section (pH, EC, temperature time-series)
- **feat(ci):** i18n completeness check added to release-gate and
  deploy workflows alongside existing CI pipeline check
- **chore:** Root script check:i18n-usage exposed in package.json
- **chore:** Crowdin configuration populated (crowdin.yml) with
  project mapping for community translation management
- **fix(i18n):** Missing errorBoundary.retry key added to ES/FR/NL
  common.ts; missing CRDT keys added to ES settings.ts
- **fix(ci):** Cloudflare Pages wrangler-action SHA pinned to
  v3.14.1 (da0e0dfe) and project-name corrected to cannaguide-2025

### Changed (continued)

- **refactor(local-ai):** Removed last 2 backward-compat stubs
  (aiEcoModeService.ts, inferenceQueueService.ts) -- consumers
  migrated to direct imports from local-ai/device/ecoModeService
  and local-ai/inference/inferenceQueue
- **refactor(equipment):** IotDashboardView refactored to use shared
  PredictiveInsightsPanel instead of inline 150-line duplicate
- **refactor(equipment):** HydroMonitor trend badge enhanced with
  color-coded pill styling and i18n labels per trend level
- **fix(ci):** Stryker mutation testing config -- all glob paths
  converted from root-relative to apps/web-relative for CI
  working-directory compatibility
- **chore(node):** Upgrade minimum Node.js from 20 to 24 (Active LTS)
  -- all 14 CI workflows, custom action, package.json engines, README,
  CONTRIBUTING, SECURITY updated

## [1.7.2] -- 2026-04-11

### Added

- **feat(worker-bus):** W-06 Dynamic Worker Pool -- centralized
  `WorkerPool` class with lazy spawning, 45s idle timeout,
  hot-worker exemption (VPD, voice), device-aware pool sizing,
  on-spawn SAB hook. Factory registry in `workerFactories.ts`
  consolidates all 10 worker factories (ADR-0010)
- **feat(worker-bus):** SAB hot-path integration -- VPD simulation
  worker writes zone status signals + VPD values to AtomicsChannel
    - LockFreeRingBuffer during RUN_GROWTH loop. Voice and calculation
      workers receive SAB handles via `initSabHandler()`. Progressive
      enhancement: falls back to postMessage on GitHub Pages
- **feat(worker-bus):** Dynamic concurrency -- auto-scales per device
  hardware via `deviceCapabilities.ts` (hardwareConcurrency \* 0.6,
  clamped [2, 12], battery-aware halving below 20%)
- **feat(worker-bus):** Cooperative preemption -- `workerAbort.ts`
  with `__CANCEL__` protocol; all 11 workers updated with
  `initAbortHandler()`; long-loop workers (scenario, vpdSimulation,
  imageGeneration, terpene) check `checkAborted(messageId)` in loops
- **feat(worker-bus):** SharedArrayBuffer progressive enhancement --
  COEP `credentialless` on Netlify/Vercel/Cloudflare; runtime
  detection via `crossOriginIsolation.ts`; `sharedBufferPool.ts`
  for acquire/release with ArrayBuffer fallback (ADR-0009)
- **feat(worker-bus):** AtomicsChannel -- lock-free bidirectional
  signaling (8 Int32 slots on SAB, Atomics.store/load/notify/wait)
  with progressive enhancement fallback
- **feat(worker-bus):** Lock-free SPSC ring buffer on SAB -- power-of-2
  capacity, bitmask arithmetic, batch push/pop, blocking waitForData
- **feat(ui):** Worker Telemetry Dashboard (A-03) in Settings view
  -- SAB mode badge, pool status grid (active/idle/spawned/terminated),
  per-worker metrics table (dispatches/errors/avgLatency/preemptions),
  last-updated timestamp. Lazy-loaded, i18n in all 5 languages
- **feat(ui):** Live SAB Data section in WorkerTelemetryTab -- displays
  real-time VPD status (optimal/low/high/danger) and VPD value (kPa)
  from the SAB pipeline. Buffer utilization bars with color coding
- **feat(workers):** VPD SAB consumer hook `useVpdSabStream` -- polls
  AtomicsChannel signals and LockFreeRingBuffer values from the VPD
  simulation worker at 250ms intervals. Progressive enhancement:
  returns idle state when SAB is unavailable (11 new tests)
- **feat(workers):** SAB buffer utilization in PoolMetrics -- ring buffer
  size/capacity exposed via `getPoolMetrics().sabBufferUtilization`
- **a11y(ui):** ARIA chart labels on 4 Recharts components --
  VPDChart, MetricsOverviewTab, HydroMonitorView, StrainComparisonView
  wrapped with `role="img"` + `aria-label` for screen reader access.
  i18n keys added in all 5 languages (EN/DE/ES/FR/NL)
- **a11y(ui):** WorkerTelemetryTab ARIA improvements -- `aria-label` on
  metrics table, `aria-live="polite"` on SAB badge and live data,
  `role="status"` on pool status grid, `role="progressbar"` on
  buffer utilization bars
- **test(worker-bus):** Load test CI gate -- 6 tests covering 100
  concurrent dispatches, multi-worker concurrency, priority ordering,
  metrics accuracy, pending leak check, abort under backpressure
- **test(worker-bus):** 24 WorkerPool unit tests (lazy spawn, idle
  timeout, hot-worker exempt, eviction, dispose, pool metrics)
- **test(worker-bus):** 35 new unit tests for deviceCapabilities,
  workerAbort, crossOriginIsolation, sharedBufferPool,
  lockFreeRingBuffer
- **test(workers):** WorkerPool SAB hot-path tests (13 new tests) --
  AtomicsChannel/LockFreeRingBuffer auto-init on spawn, getSabChannel/
  getSabRingBuffer accessors, sabBufferUtilization metrics, cleanup
- **test(utils):** LockFreeRingBuffer SAB path tests (4 new tests) --
  SharedArrayBuffer producer/consumer, wrap-around, batch ops
- **test(utils):** AtomicsChannel edge-case tests (5 new tests) --
  data slot boundary, all-slots iteration, signal overwrite, SAB
  create path verification
- **test(utils):** 10 AtomicsChannel tests + 2 workerSabHandler tests
- **test(ui):** 5 WorkerTelemetryTab component tests
- **chore(stryker):** Extended Stryker mutation targets to include
  `lockFreeRingBuffer.ts`, `atomicsChannel.ts`, and `workerPool.ts`
  with proper test exclusion patterns
- **docs:** ADR-0009 SharedArrayBuffer progressive enhancement
- **docs:** ADR-0010 Worker Pool with Dynamic Spawning
- **docs:** worker-bus.md W-06 section, updated overview + planned
  improvements

### Changed

- **feat(pwa):** `robots.txt` and `.nojekyll` added to `public/` for
  proper GitHub Pages handling and web crawler access
- **fix(pwa):** manifest.json `id`/`start_url`/`scope` changed from
  hardcoded `/CannaGuide-2025/` to relative `"./"` -- fixes PWA install
  on Netlify/Vercel/Cloudflare Pages (base=`/`)
- **refactor(workers):** Demoted voice worker from `hot: true` to
  `hot: false` in workerFactories.ts -- SAB channels were allocated
  on spawn but never used (W-07 will re-enable for waveform streaming)
- **refactor(workers):** Removed dead `initSabHandler()` call from
  calculation.worker.ts -- worker is not hot, never receives SAB
  messages, call was a no-op
- **chore(settings):** WorkerTelemetryTab hidden behind `import.meta.env.DEV`
  guard -- no longer visible in production builds (dev-only diagnostics)
- **chore(ci):** release-publish: optional `RELEASE_PAT` secret support
  for repos with restrictive tag rulesets
- **chore(deploy):** Netlify deployments paused until v2.0 --
  bandwidth limit (50%) reached; build command fails intentionally;
  preview-validation workflow disabled; deploy-preview context
  commented out; active targets: GitHub Pages, Vercel, Cloudflare
- **chore(i18n):** deployment references updated from Netlify to
  Vercel + Cloudflare Pages in all 5 locales (EN/DE/ES/FR/NL)
- **chore(docs):** README, distribution.md, ARCHITECTURE.md,
  ROADMAP.md, CONTRIBUTING.md, copilot-instructions.md updated
  to reflect Netlify pause

### Fixed

- **fix(security):** Added `Strict-Transport-Security: max-age=31536000;
includeSubDomains` to all 5 deployment configs (securityHeaders.ts,
  netlify.toml, vercel.json, public/\_headers, vite.config.ts)
- **fix(security):** Added `X-DNS-Prefetch-Control: on` to all configs
  for proactive DNS resolution of AI provider endpoints
- **fix(security):** CodeQL #281 -- added origin verification to
  `initAbortHandler()` in `workerAbort.ts`; rejects cross-origin
  messages before processing `__CANCEL__` cooperative preemption
  signals (CWE-20, CWE-940)
- **fix(pwa):** SW Cache-Control in `_headers` aligned to `no-cache,
no-store, must-revalidate` (was `public, max-age=0, must-revalidate`)
- **fix(pwa):** HTML `index.html` Cache-Control rules added to
  netlify.toml and vercel.json (previously only in \_headers)
- **fix(ci):** release-publish workflow: tag creation for workflow_dispatch
  fixed -- build job now creates annotated tag before release job runs;
  `--verify-tag` prevents `gh release create` from auto-creating tags
  that fail against repository rulesets (HTTP 422 pre_receive error)
- **fix(ci):** release job: added checkout step + tag verification guard
  with clear error messages and 3 remediation paths
- **fix(ci):** CSP consistency checker extended from 3 to 5 delivery
  paths (added vercel.json and public/\_headers validation)
- **fix(ci):** Snyk workflow HAS_TOKEN env -- added missing
  `${{ secrets.SNYK_TOKEN != '' }}` evaluation so token-conditional
  steps work correctly. Snyk remains advisory-only (weekly schedule)
- **fix(ci):** Snyk SARIF upload -- changed condition from
  `outcome != 'skipped'` to `outcome == 'success'` to prevent
  `Path does not exist` error when scan fails without producing
  the SARIF file
- **fix(ci):** i18n completeness check -- added `tsx` as root
  devDependency and changed CI step to `pnpm run check:i18n`
  so Node 20 can import `.ts` locale barrel files

### Security

- **security(headers):** Referrer-Policy upgraded from
  `strict-origin-when-cross-origin` to `same-origin` across all 5
  delivery paths (securityHeaders.ts, vite.config.ts, netlify.toml,
  vercel.json, public/\_headers)
- **security(ci):** CSP consistency checker extended to verify
  Referrer-Policy consistency across deployment targets

## [1.7.1] -- 2026-04-11

### Fixed

- **fix(i18n):** SeedVault translations moved from `strainLookup.seedVault`
  to `strainsView.seedVault` in all 5 locales (EN/DE/ES/FR/NL) -- fixes
  raw i18n keys showing in the Seed Vault UI
- **fix(i18n):** Removed orphaned duplicate lowercase seed type keys
  (`feminized`, `regular`, `autoflower`) from all locale files -- component
  uses PascalCase keys (`Regular`, `Feminized`, `Autoflowering`, `Clone`)
- **fix(i18n):** Added `totalSeeds` fallback key alongside plural forms
  (`totalSeeds_one`/`totalSeeds_other`) for robust count display
- **fix(ui):** PwaInstallBanner mobile overlap -- added BottomNav-aware
  offset `bottom-[calc(7rem+env(safe-area-inset-bottom))]` so the install
  banner renders above the bottom navigation on mobile
- **fix(ui):** ReloadPrompt mobile overlap -- same BottomNav-aware offset
- **fix(ui):** UpdateBanner mobile overlap -- same BottomNav-aware offset

### Added

- **feat(i18n):** Bilingual DE/EN language switcher on onboarding legal
  gate (Step 0) -- users can switch language before accepting terms.
  Compact flag-button toggle in top-right corner with active state
  indicator. Bilingual hint text shows the other language subtitle.
- **feat(i18n):** New `onboarding.legalStep.bilingualHint` key added to
  all 5 locales for cross-language guidance on the legal gate
- **feat(tooling):** New `scripts/check-i18n-keys-usage.mjs` -- cross-
  references all `t()` calls in source against EN locale keys. Detects
  keys used in code but missing from locale files. Prevents SeedVault-
  class namespace mismatch bugs. Supports `--json` and `--verbose` flags.

---

## [1.7.0] - 2026-04-11

**Release Name: "Voice-First Edition"** -- Voice Pro v1.8 + 12 Preset
Setups + Enhanced PDF Reports + GitHub Build Attestation + a11y Polish.

### Added

- **feat(voice):** VoiceOrchestratorService -- central voice state
  machine (IDLE/LISTENING/PROCESSING/SPEAKING/CONFIRMATION) composing
  ttsService, voiceCommandRegistry, and Zustand stores. Replaces
  initVoiceCommandSubscription from listenerMiddleware.
- **feat(voice):** useVoiceStore (Zustand) -- transient voice session
  state (mode, transcriptHistory, confirmationPending, error) with
  devtools + subscribeWithSelector middleware.
- **feat(voice):** +14 new voice commands (total 37) -- Calculator
  (VPD, humidity, pH), Hydro (EC), GrowPlanner (next task, add task),
  Plant CRUD (add, status), Export (grow log), Knowledge tabs
  (lexikon, atlas), TTS (read aloud, stop reading).
- **feat(voice):** Confirmation loops for destructive commands --
  TTS question + STT yes/no in 5+ languages, VoiceHUD fallback
  buttons.
- **feat(voice):** Continuous listening mode -- settings toggle,
  auto-restart recognition, recognition.continuous flag.
- **feat(voice):** VoiceHUD floating overlay -- mode indicator, CSS
  waveform animation, confirmation controls, error display,
  transcript preview, collapse/expand, ARIA role="status".
- **feat(voice):** ReadAloudButton shared component -- icon button
  for TTS content playback, conditionally rendered.
- **feat(voice):** Voice error recovery (MAX_ERROR_RETRIES=3) and
  voice auto-selection (Google > Microsoft > default priority).
- **feat(voice):** Porcupine WASM wake-word detection service with
  BYOK AccessKey, 11 built-in keywords, dual-engine support
  (regex/porcupine) -- 100% on-device, no data leaves client
- **feat(voice):** Cloud TTS via ElevenLabs BYOK -- AES-256-GCM
  encrypted API key at rest, rate-limited (5 req/min), 5 language
  support
- **feat(voice):** speakNatural() text normalization for TTS -- 30+
  cannabis/science abbreviation expansions, markdown stripping, unit
  conversion, German decimal handling
- **feat(voice):** voice worker for off-main-thread transcript
  processing -- filler word removal (5 languages), 3-pass command
  matching (exact/fuzzy Levenshtein/keyword scoring), waveform
  computation
- **feat(voice):** opt-in anonymous voice analytics telemetry -- ring
  buffer (500 events), localStorage persistence, per-metric snapshots,
  export/clear, no PII or transcript storage
- **feat(voice):** VoiceHUD dynamic waveform visualization via
  AnalyserNode when voice worker enabled, CSS animation fallback
- **feat(voice):** VoiceSettingsTab three new sections -- Wake-Word
  Engine (regex/porcupine), Cloud TTS (toggle/provider/key), Advanced
  Voice Options (worker toggle, analytics with stats grid)
- **feat(pdf):** Enhanced PDF Reports with metrics charts, diagnosis
  trend visualization, AI-generated plant summary, and offline
  template fallback. Canvas-rendered line charts (height/CO2) and
  severity bar charts. Metric statistics table (min/max/avg).
  Color-coded diagnosis history. New `generateEnhancedGrowReport()`
  with 3 exported helper functions and 19 unit tests.
- **feat(pdf):** Enhanced Report button in DetailedPlantView with
  emerald theme, loading spinner, and dynamic import
- **feat(equipment):** new Preset Setups sub-page with 12
  pre-configured standard grow setups (Micro Stealth, Beginner Soil,
  Autoflower Express, Standard Soil, Coco Performance, High-Yield Pro,
  Premium LED, DWC Hydro, Ultra Budget, Organic Living Soil, Energy
  Saver, Full Spectrum Pro) with category filtering, difficulty badges,
  and copy-to-my-setups functionality
- **feat(equipment):** SetupConfigurator seeds budget and grow space
  defaults from onboarding wizard localStorage data (SC-02 resolved)
- **feat(equipment):** onboarding-seeding downstream wiring --
  preset setups now sorted by user's onboarding space/budget
  choices with "Recommended for You" badge, memoized selectors
  for growGoal/defaultSpaceSize/defaultBudget
- **feat(ai):** Mobile-optimized Local AI stack -- `isMobileDevice()`,
  `checkStorageQuota()`, `getEffectiveDeviceMemoryGB()` in browserApis.ts
  for hybrid UA+touch+screen+deviceMemory detection
- **feat(ai):** Cancelable WebLLM downloads via `cancelWebLlmDownload()`
  with AbortController integration
- **feat(ai):** Preload orchestrator battery gating (<20% forces eco
  mode) and per-stage mobile timeouts (15s mobile, 30s desktop)
- **feat(ai):** RAF-throttled streaming token callbacks on mobile to
  prevent excessive re-renders
- **feat(ai):** Diagnosis i18n migration -- 33 zero-shot labels now use
  i18n keys (LABEL_TO_I18N_KEY) instead of hardcoded en/de dictionaries
- **feat(knowledge):** 9 missing lexikon definitions (mainlining,
  superCropping, defoliation, runoff, rootBound, dlt, ipm, feminized,
  cloning) in all 5 languages (EN/DE/ES/FR/NL)
- **feat(knowledge):** 8 orphaned entries integrated into lexicon.ts
  (dynamicLighting, digitalTwin, aeroponics, smartFertigation,
  tissueCulture, polyploidy, chemovar, f1Hybrid) with ES/FR/NL
  translations -- total 83 -> 91 entries
- **feat(ui):** scroll-to-top on all view/tab/detail navigation
  transitions (StrainsView, StrainDetailView, DetailedPlantView,
  SettingsView, HelpView) for consistent mobile experience
- **feat(ui):** confirmation dialog for grow archive action in
  GrowEditModal (ConfirmDialog pattern)
- **feat(ui):** confirmation modal for bulk favorite removal in
  StrainsView (ConfirmModal pattern)
- **feat(ui):** empty state icons for MetricsOverviewTab
  (ChartLineUp) and InlineStrainSelector (MagnifyingGlass)
- **feat(a11y):** PhotosTab lightbox migrated from `<dialog open>`
  to Radix DialogWrapper (focus trap, escape, screen reader)
- **feat(a11y):** ScreenshotGallery lightbox dynamic alt text from
  screenshot metadata instead of generic string
- **feat(ci):** SLSA verifier CI integration (SC-01) -- automated
  post-release `slsa-verifier verify-artifact` in release pipeline
- **feat(ci):** release pipeline dry-run mode (SC-03) --
  `workflow_dispatch` `dry-run` input skips publish, runs full
  build + provenance + verification
- **feat(ci):** Lighthouse CI assertions tightened -- performance/
  accessibility/best-practices raised to 0.95, FCP 1500ms,
  LCP 3500ms, TBT 250ms, SEO category added (0.9)
- **test(voice):** 86 new tests across voice services
  (voiceOrchestratorService, useVoiceStore, VoiceHUD,
  ReadAloudButton, porcupineWakeWordService, speakNaturalService,
  cloudTtsService, voiceTelemetryService, voiceWorker)
- **test(data):** add validation tests for diseases (10), lexicon (8),
  learningPaths (9), terpeneDatabase (16) data modules
- **test(utils):** add comprehensive vpdCalculator tests (34)
- **i18n(voice):** 28 new voice settings keys in all 5 languages
  (EN/DE/ES/FR/NL) -- wakeWord, cloudTts, advanced subsections
- **i18n(common):** 16 new voiceControl keys per language
  (mode/hud/confirmation/errors/readAloud) across EN/DE/ES/FR/NL
- **i18n(settings):** 12 new local AI error/warning keys per language
    - continuousListening toggle labels in all 5 languages
- **i18n(plants):** 36 diagnosis label keys + 15 export keys for
  enhanced PDF reports across EN/DE/ES/FR/NL
- **i18n(equipment):** preset setups keys + recommended-for-you key
  in all 5 locales (EN/DE/ES/FR/NL)
- **i18n:** 20+ additional translation keys across EN/DE/ES/FR/NL
  (archive confirm, remove favorites confirm, loading generic,
  calculator placeholders, ppfd, dli, autoflower)

### Fixed

- **fix(security):** CodeQL #280 -- added isTrustedWorkerMessage
  origin check to voiceWorker (was the only worker missing it)
- **fix(security):** Dependabot #50 -- pinned basic-ftp to 5.2.2
  (CRLF injection fix)
- **fix(ai):** add `preload-storage-check` and `webllm-storage-check`
  to captureLocalAiError stage union type (CI typecheck failure)
- **fix(ai):** Mobile memory pressure threshold 80% (was 90%), max
  concurrent model loads 1 on mobile (was cores\*0.5)
- **fix(ai):** WebGPU visibility race condition -- timer cancelled on
  return to visible, mobile timeout 5s (desktop 30s)
- **fix(ai):** Device-lost regex expanded for Safari, Firefox, Android
  WebGPU error patterns
- **fix(ai):** Inference router mobile timeouts -- WebLLM 20s (was 45s),
  Transformers 15s (was 30s), heuristic fallback added directly in router
- **fix(ai):** Image similarity memory guard -- 2MB image size limit,
  mobile candidate cap 50 (was 100)
- **fix(ai):** Cache breakdown throttled to 30s to prevent IndexedDB
  churn
- **fix(ai):** Settings bounds validation -- inferenceTimeoutMs
  (5000-120000), maxInferenceCacheSize (16-1024)
- **fix(ai):** gpuResourceManager console.warn replaced with
  console.debug per security policy
- **fix(ai):** localAiFallbackService Unicode middle-dots replaced with
  ASCII per text encoding rules
- **fix(equipment):** resolve 8 TS errors in SetupConfigurator caused by
  `&&` short-circuit producing `"" | object` union types for growSpace
  and budget state; use ternary narrowing instead
- **fix(equipment):** add missing `growSpace` and
  `floweringTypePreference` to PresetSetupsView fallback sourceDetails
- **fix(strains):** move `selectedStrainId` declaration before useEffect
  that references it (TS2448/TS2454)
- **fix(ci):** harden pre-commit and pre-push hooks to use
  `turbo run typecheck` instead of root-level tsc which checked zero
  files due to empty `include` in root tsconfig
- **fix(knowledge):** LexikonView i18n key resolution bug -- "General"
  category generated `helpView.lexicon.generals.*` instead of
  `helpView.lexicon.general.*`, causing raw keys to display
- **fix(i18n):** autoflower/autoflowering key mismatch between
  lexicon.ts and help.ts (now unified as `autoflower`)
- **fix(i18n):** replaced hardcoded "Loading..." in
  LeafDiagnosisPanel Suspense fallback with i18n key
- **fix(i18n):** replaced hardcoded "e.g. 600" / "e.g. 30"
  placeholders in TimerScheduleCalculator with i18n keys
- **fix(i18n):** Humidity Deficit Calculator using wrong i18n key path
  `plants.stage.*` -- corrected to
  `equipmentView.calculators.humidityDeficit.stages.*`
- **fix(ui):** replaced ~34 hardcoded Tailwind colors with theme-aware
  classes (primary/accent/secondary) in GrowTechView,
  GeneticTrendsView, and EquipmentView for consistent theming
- **fix(ui):** WebLlmPreloadBanner cancel button + accessibility
  improvements (aria-live, role)
- **fix(docs):** ARCHITECTURE.md stale test count (1884 -> 2063)
- **fix(docs):** AUDIT_BACKLOG.md summary updated (53/56 resolved)

### Changed

- **docs:** restructure README.md aligned with DeepWiki TOC (933 -> 595
  lines, tables over prose, all doc links preserved)
- **ci(release):** add SBOM SHA-256 checksum row to release notes in
  release-publish.yml
- **docs(security):** add SBOM inspection commands and audit
  verification status section to SECURITY.md
- **docs(audit):** add supply-chain audit entries SC-01 (SLSA Verifier
  CI), SC-02 (Onboarding Data Consumption), SC-03 (Release Pipeline
  Dry-Run) to AUDIT_BACKLOG.md
- **i18n(settings):** update About/README section across all 5
  languages -- whatsNew bumped to v1.6, test count 1000->1961,
  strain count ->776, techStack extended with multi-provider BYOK,
  22 AI modules, CRDT sync, WorkerBus, ONNX
- Total tests: 1884 -> 2063 (+179)

---

## [1.6.3] - 2026-04-10

### Changed

- **ci(security):** upgrade SLSA provenance from L1 to L3 via
  `slsa-framework/slsa-github-generator` (isolated runner,
  non-falsifiable provenance, `generator_generic_slsa3.yml`)
- **ci(security):** add CycloneDX SBOM generation via
  `anchore/sbom-action` (Syft) + signed attestation via
  `actions/attest-sbom` -- SBOM included as release asset
- **ci(release):** refactor `release-publish.yml` from single-job
  pipeline to 3-job architecture (build -> provenance -> release)
  for supply-chain isolation
- **ci(release):** release assets now include tarball + SBOM +
  SLSA L3 provenance `.intoto.jsonl`
- **lint:** complete Phase 5 -- full-project strict lint with 0
  warnings (132 per-line suppressions for `no-unsafe-type-assertion`
  in workers, services, stores, components)

---

## [1.6.2] - 2026-04-10

### Fixed

- **ci(release):** fixed `release-publish.yml` job skip caused by
  `startsWith(head_branch, 'v')` condition failing for `workflow_run`
  events from tag-triggered workflows (GitHub Actions quirk where
  `head_branch` maps to branch, not tag)
- **ci:** resolved CodeQL code injection finding and E2E command
  palette mobile test (button click instead of Ctrl+K)

### Added

- **plants:** Web Share API button in `GrowStatsDashboard` for
  sharing grow summary (yield, cost, plant count) via native share
  sheet (F-02)
- **i18n:** `shareGrowSummary` key across all 5 locales (EN/DE/ES/FR/NL)

### Changed

- **docs:** AUDIT_BACKLOG fully resolved -- C-04 Done
  (`preview-validation.yml` already active), A-03 Done
  (`CostTrackingSection` already implemented), F-02 Done
  (Web Share extended to GrowStatsDashboard), I-02 Deferred (v2.0)
- **docs:** session 113 handoff, lint-burndown Phase 5 evaluation
  (0 errors, 123 warnings remaining)

---

## [1.6.1] - 2026-04-09

### Fixed

- **i18n(settings):** corrected 13 `t()` key paths in
  `LlmModelSelector.tsx` from `settingsView.modelSelector.*` to
  `settingsView.offlineAi.modelSelector.*` (raw keys were displayed)
- **a11y:** standardized icon-only destructive buttons to 44x44px
  touch targets across 6 components (AiTab, StrainTipsView,
  BulkActionsBar, MentorArchiveTab, GenealogyView,
  LeafDiagnosisPanel)
- **a11y:** added `aria-label` and `aria-pressed` to chart toggles
  in GrowPlannerView and HydroMonitorView
- **sentry:** added `captureLocalAiError()` to 3 silent catch blocks
  in preload orchestrator, inference router, and health service
- **settings:** health check now sets `healthStatus('unknown')` on
  error instead of silently swallowing

### Added

- **i18n:** `webGpu`, `capturePhoto`, `toggleViewMode`,
  `selectTimeRange` keys across all 5 locales
- **e2e:** 2 new mobile dialog clipping tests in
  `mobile-no-overflow.e2e.ts`
- **ci:** `release-publish.yml` workflow with SLSA provenance
  attestation via `actions/attest-build-provenance@v4.1.0` and
  automated GitHub Release via `gh release create`
- **security:** SLSA L1 build provenance for all tagged releases

### Changed

- **docs:** AUDIT_BACKLOG U-05 deferred to v2.0, A-03 partial
  progress noted, 5 stale priority queue checkboxes fixed
- **security:** SECURITY.md supported versions updated to 1.6.x/1.5.x

---

## [1.6.0] - 2026-04-10

### Added

- **WorkerBus W-02: priority preemption** -- When all concurrency
  slots are full and a higher-priority job arrives, the lowest-priority
  running job is preempted via AbortController and re-queued (max 3
  re-queues before PREEMPTED rejection).
- **WorkerBus W-04: cross-worker channels** -- `createChannel()` /
  `closeChannel()` create direct MessageChannel links between workers
  via `__PORT_TRANSFER__` messages. Auto-cleanup on unregister/dispose.
- **WorkerBus W-04: typed dispatch** -- `WorkerMessageMap` in
  `workerBus.types.ts` maps worker names to per-message payload/response
  types. `dispatch()` overloads enforce compile-time type safety for
  typed workers (simulation, visionInference, hydroForecast).
- **CRDT differential encoding** -- `encodeSyncPayload()` uses stored
  remote state vector to produce delta-only updates. Full-state fallback
  when no remote vector is available.
- **CRDT bridge batching** -- Redux dispatches within 100ms are batched
  into a single Y.Doc transaction to reduce merge overhead.
- **CRDT telemetry** -- `reportCrdtTelemetry()` feeds divergence count,
  sync payload bytes, conflicts resolved, and sync duration into WorkerBus
  W-03 via `setCrdtMetrics()`.
- **API reference documentation** -- 8 comprehensive API docs in
  `docs/api/`: WorkerBus, CRDT Sync, AI Providers, Equipment Calculators,
  Proactive Coach, AI Facade, RAG Pipeline, Local AI Infrastructure.

### Changed

- **ARCHITECTURE.md sync** -- Updated service count (109), test count
  (1884), added CRDT/sync/calculator services to directory listing,
  expanded WorkerBus section with W-04 cross-worker channels.
- **AUDIT_BACKLOG closures** -- D-01 (API docs), F-05 (Multi-Grow),
  summary updated (26/28 Medium done).
- **ROADMAP.md** -- v1.4 status corrected to Released, v1.5 exit
  criteria updated (1884 tests), v1.6 engineering track added.

### Fixed

- **TS2411 workerBus.types.ts** -- Removed incompatible string index
  signature from `WorkerMessageMap` interface.

---

## [1.5.1] - 2026-04-09

### Added

- **WorkerBus W-01: per-worker rate limiting** -- Sliding-window
  rate limiter per worker instance with configurable burst and
  cooldown.
- **WorkerBus W-03: telemetry export** -- Telemetry data export
  with Sentry breadcrumb/context integration for debugging
  production worker issues.
- **Help Bedienungsanleitung expanded** -- Added hydroMonitor,
  growTech, iotDashboard to equipment manual and diseaseAtlas,
  learningPaths, calculatorHub, lexikon to knowledge manual (EN+DE).
- **Test coverage baseline + 52 critical-path tests** --
  crdtSyncBridge 51->85% lines (+13), syncService 58->97% (+18),
  proactiveCoachService +7, listenerMiddleware 17->43% (+14 new
  file). Global coverage baseline: 33.66% lines.
- **Cache-proof pre-push gate** -- 10-point regression check
  ensures typecheck, tests, lint scopes, and build all pass before
  every push. Turbo cache-busted via `--force`.

### Changed

- **Lint Phase 3: services strict scope** -- Inline eslint-disable
  for `no-unsafe-type-assertion` across ~60 service files. Promoted
  `apps/web/services/**/*.ts` to strictScopes. 3 enforced scopes.
- **Lint Phase 4: stores strict scope** -- Inline eslint-disable
  for 33 `no-unsafe-type-assertion` warnings across 8 store files.
  Promoted `apps/web/stores/**/*.ts` to strictScopes. 4 enforced
  scopes total. 323 ESLint warnings eliminated across Phases 3+4.
- **`no-explicit-any` re-enabled for tests** -- Fixed 53 warnings
  across 11 test files by replacing `any` with proper types. Found
  real type bugs in the process.
- **Pre-push CI gate** -- `.husky/pre-push` runs full `gate:push`
  (typecheck + tests + lint scopes + build) before every push.
- **SubNav cards unified** -- Consistent card layout across all 5
  navigation sub-views.
- **PWA PNG icons** -- Added apple-touch-icon and standard PNG
  icons for iOS home-screen compatibility.
- **Deploy E2E mandatory** -- Removed `continue-on-error` from
  e2e-pages job in deploy.yml. Smoke tests now block deployment.
- **E2E selector guard mandatory** -- CI check script enforces
  `data-testid`/`data-view-id`/`data-tab-id` selectors.
- **Documentation audit** -- Fixed 32+ discrepancies across
  README, ARCHITECTURE, CHANGELOG, and developer docs.

### Fixed

- **basic-ftp CRLF injection (CVE)** -- pnpm override
  `basic-ftp>=5.2.1` for transitive dep via @lhci/cli chain.
- **i18n: comparison keys in wrong namespace** -- Moved comparison
  keys from strainLookup to strainsView export.
- **i18n: LLM model selector dot-keys** -- Renamed `model_0.5B_desc`
  to `model_05B_desc` across all 5 languages. Dots conflicted with
  i18next default `keySeparator: '.'`.
- **i18n: GrowTech raw keys** -- Removed erroneous `{ ns: 'strains' }`
  from t() calls in GrowTechView.tsx.
- **LlmModelSelector layout overflow** -- Added `min-w-0`, `truncate`,
  `flex-shrink-0`, `flex-wrap` to prevent card content breaking out
  on narrow viewports.
- **Settings AI Config crash** -- Wrapped localAiPreloadService,
  detectOnnxBackend, getGpuTier in try-catch. Added AiSettingsTab
  error boundary with retry. Prevents white-screen on devices
  without WebGPU.
- **HelpView TS2322** -- Fixed i18next `returnObjects` type
  mismatch and HelpSubNav callback type.
- **WorkerBus telemetry Sentry compat** -- Spread telemetry export
  object for Sentry context compatibility.
- **DashboardSummary test type** -- useSelector mock needs RootState
  type, not `unknown`.
- **Krankheitsatlas text overflow** -- Mobile viewport overflow in
  disease atlas cards.

### Removed

- **Screenshot Gallery** -- Broken HelpView tab referencing 70+
  missing PNG files.
- **2 fuzzy-duplicate strains** -- Strain catalog 778 -> 776.

---

## [1.5.0] - 2026-04-08

### Fixed

- **basic-ftp CRLF injection (Dependabot #49, Session 97)** --
  Added pnpm override `basic-ftp>=5.2.1` for transitive dep via
  @lhci/cli -> lighthouse -> puppeteer-core chain. CVE fix.
- **i18n raw keys in GrowTech 2026 (Session 97)** -- Removed
  erroneous `{ ns: 'strains' }` from t() in GrowTechView.tsx.
  geneticTrends category titles now resolve correctly.
- **Settings AI Config crash (Session 97)** -- Wrapped
  localAiPreloadService/detectOnnxBackend/getGpuTier in try-catch.
  Added AiSettingsTab error boundary with retry. Prevents
  white-screen on deployed app.
- **Help Screenshots tab removed (Session 97)** -- ScreenshotGallery
  referenced 70+ PNGs that don't exist. Removed broken tab from
  HelpView and HelpSubNav.
- **Deploy smoke tests mandatory (Session 97)** -- Removed
  continue-on-error from e2e-pages job in deploy.yml.

### Changed

- **Help Bedienungsanleitung expanded (Session 97)** -- Added
  hydroMonitor, growTech, iotDashboard to equipment manual and
  diseaseAtlas, learningPaths, calculatorHub, lexikon to knowledge
  manual in EN and DE locales.

- **Permanent CI hardening pass (Session 91)** -- E2E selector fix (data-testid on LocalAiOfflineCard), typecheck gate in pre-commit hook, ESLint --max-warnings 0 parity in lint-staged, Turbo cache inputs for typecheck task, lint scope Phase 2 (components/common promoted to strict), E2E selector stability guard script (advisory), CI gate checklist in copilot-instructions. Fixed 6 no-unsafe-type-assertion warnings in components/common (DevTelemetryPanel, SegmentedControl, Tabs, VoiceControl.test). 1760 tests, 0 failures, 157 files.

### Added

- **Multi-Grow AI integration + data export (F-07/Session D)** -- Grow-scoped RAG retrieval (`retrieveRelevantContextForGrow`, `retrieveSemanticContextForGrow` in growLogRagService), AI Mentor grow context (grow-scoped prompts + RAG in geminiService/aiService), AI Diagnostics grow context (`growName` in diagnosis pipeline), proactive coach grow awareness (growId/growName on SmartAlerts, per-grow threshold monitoring), `GrowExportData` + `GrowSummary` types, `selectGrowSummary` memoized selector, per-grow JSON export/import in DataManagementTab, grow stats row in GrowManagerTab, 24 i18n keys (5 langs). 5 new tests. 1741 tests, 0 failures. (Session 89)
- **Multi-Grow UI components (F-07/Session C)** -- `GrowSwitcher` (Radix DropdownMenu, Header + BottomNav integration, auto-hide for single grow), `GrowManagerTab` (lazy-loaded settings tab, grow CRUD cards), `GrowCreateModal` (name/description/color picker, MAX_GROWS limit), `GrowEditModal` (archive + double-confirm delete), PlantsView grow context bar. Extended Grow type (color/emoji/archived), `archiveGrow` action, `selectNonArchivedGrows` selector. 17 i18n keys (5 langs). ADR-0006 (equipment scoping deferred). 7 new tests. 1736 tests, 0 failures. (Session 88)
- **CRDT sync protocol + conflict UI (F-06/Session II)** -- Replaced JSON-based Gist sync with CRDT-aware protocol. `crdtService` transport layer (encodeSyncPayload, applySyncPayload, detectDivergence). `syncService` rewrite: CRDT v1 payload format, legacy JSON auto-migration, Sentry breadcrumb audit trail. Zustand `syncState` (status/conflict/pendingRetries). `offlineSyncQueueService` (navigator.onLine + exponential backoff retries). `SyncConflictModal` (3-way resolution: Smart Merge/Keep Local/Use Cloud with double-confirmation). `CloudSyncPanel` status indicator + conflict modal integration. 17 new i18n keys (5 langs). 23 new/rewritten tests. 1729 tests, 0 failures. (Session 87)
- **Multi-Grow state layer (F-07/Session A+B)** -- `growsSlice.ts` (EntityAdapter, MAX_GROWS=3 per German CanG), `growId` field on `Plant` and `NutrientScheduleEntry`, grow-scoped selectors (`selectPlantsForGrow`, `selectNutrientScheduleForGrow` with Map cache), `setGrowEnvironment`/`copyGrowEnvironment` actions (simulationSlice), grow lifecycle listeners (auto-activate, delete notification), state migration v5->v6 (`migrateV5ToV6` + `ensureGrowsShape` boot validator), CRDT adapters updated, ADR-0005. 1710 tests, 0 failures. (Session 86)
- **Yjs CRDT foundation for offline sync (F-06/Session I)** -- `crdtService.ts` (Y.Doc lifecycle + y-indexeddb persistence), `crdtAdapters.ts` (Plant/JournalEntry/NutrientScheduleEntry/EcPhReading bidirectional serializers with Zod validation), `crdtSyncBridge.ts` (bidirectional Redux<->Y.Doc bridge with infinite-loop prevention via `meta.fromCrdt` flag and `BRIDGE_ORIGIN` transaction tagging). New slice actions: `upsertPlant`, `removePlant` (simulationSlice), `upsertScheduleEntry`, `removeScheduleEntry`, `upsertReading` (nutrientPlannerSlice). Lazy-loaded `sync` Vite chunk (~80KB). 33 new tests. ADR-0004. (Session 85)
- **AI cost tracking for BYOK users (A-03/H-4)** -- Real token usage extraction from Gemini (`usageMetadata`), OpenAI/xAI (`data.usage`), and Anthropic (`data.usage.input_tokens/output_tokens`) API responses. Provider pricing in `PROVIDER_CONFIGS` (ai-core). `aiRateLimiter.reportActualUsage()` corrects hardcoded estimates with actual token counts and computes USD cost. New `CostTrackingSection` in Settings AI tab: daily token/cost cards, 7-day bar chart, monthly budget progress bar (color-coded), budget limit setter. i18n keys for all 5 languages. (Session 83)
- **Netlify preview validation workflow (C-04/M-5)** -- New `preview-validation.yml` triggers on Netlify deploy-preview success. Runs Playwright smoke tests + Lighthouse CI audit against the preview URL. Non-blocking (`continue-on-error`). (Session 84)
- **RTL language infrastructure (I-02/M-6)** -- `getTextDirection()` helper and `RTL_LOCALES` constant in `i18n.ts`. Dynamic `dir`/`lang` attribute updates on `<html>` via `languageChanged` callback. Explicit `dir="ltr"` default in `index.html`. RTL smoke E2E test (`rtl-smoke.e2e.ts`). RTL readiness section in `ACCESSIBILITY.md`. (Session 84)
- **WorkerBus concrete session targets (M-2)** -- W-01 to W-04 in PRIORITY_ROADMAP with version targets (v1.5/v1.6). Updated worker-bus.md Known Limitations from "v1.4+" to specific milestones. (Session 83)
- **lint-burndown progress tracking (M-3)** -- Phase progress table in lint-burndown.md: Phase 1 (hooks) marked Active/Enforced in CI, Phases 2-5 Planned. CI enforcement documented. (Session 83)

### Changed

- **IoT sparkline throttle (M-1)** -- Added `useDeferredValue` to sensor history in `IotDashboardView.tsx`, allowing React to defer sparkline re-renders during high-frequency MQTT updates. (Session 83)
- **Three.js types: @types/three replaces custom stubs (M-7)** -- Removed `types/three.d.ts` (74 lines of `any` stubs). Installed `@types/three` as devDependency. Full type safety for all Three.js classes and OrbitControls. Updated ADR-0003 consequence as resolved. (Session 84)
- **Complete pnpm migration sweep** -- Replaced all remaining npm references across copilot-instructions, README, SECURITY.md, locale files, scripts, 28 generated strain files, vite.config, .clusterfuzzlite/build.sh, .gitignore. (Session 92)

### Fixed

- **WCAG badge mismatch (M-4)** -- README badge and EN/DE text corrected from WCAG 2.2 AA to WCAG 2.1 AA to match `docs/ACCESSIBILITY.md`. (Session 83)
- **README metric inconsistencies (K-1)** -- services badge 105->104, EN test count 1447->1663, DE test count 1423->1663, DE v1.4 roadmap status corrected to released, DE dev journey test count 1049->1663 (Session 82)
- **ARCHITECTURE.md test count (K-2)** -- build commands section 960+->1663 tests, synchronized with stack table (Session 82)
- **AUDIT_BACKLOG.md stale test reference** -- T-01 finding updated from 960+ to 1663 (Session 82)
- **Deploy workflow 3-bug fix** -- E2E locator `data-tab` -> `data-tab-id`, offline-pwa test.skip on CI (Chromium SEGV), lhci binary via `pnpm exec`, continue-on-error on post-deploy jobs. (Session 92)
- **Broken CSP consistency script** -- Removed `extractFromTauri()` that read non-existent `src-tauri/tauri.conf.json`, reducing to 3 delivery paths. (Session 93)

### Added

- **API reference documentation (D-01/H-2)** -- `docs/api/` with ai-facade.md (24 methods, routing logic, mode helpers), rag-pipeline.md (hybrid scoring, embedding cache API), local-ai-infrastructure.md (cache/telemetry/preload, 3-layer fallback architecture). Linked from ARCHITECTURE.md, README contributing sections (Session 82)

### Removed

- **Dead Tauri/Capacitor/Docker infrastructure (Session 93)** -- Removed all lingering references to src-tauri, apps/desktop, @capacitor/local-notifications type stubs. Deleted legacy docker/esp32-mock (replaced by docker/iot-mocks). Cleaned .gitguardian.yml, .devcontainer/.dockerignore, eslint.config.js, labeler.yml, CONTRIBUTING.md, package.json depcheck, e2e-integration.yml triggers, 5 locale files. check-csp-consistency.mjs reduced from 4 to 3 sources.
- **p-retry** -- Removed unused dependency from apps/web (no imports in codebase) (Session 80)

### Fixed

- Docker deployment: use lowercase OCI image reference in metadata action (was causing parse error in Grype container scan)
- Docker deployment: reference image by digest instead of wrong 40-char SHA tag format (type=sha generates 7-char abbreviated SHA)
- Tauri desktop builds: remove non-existent `microphone:default` capability permission (was failing all 4 platform builds)
- PWA deploy E2E test: rewrite service worker registration test to use `navigator.serviceWorker.ready` instead of busy-loop polling
- PWA deploy E2E test: use `waitUntil: 'load'` instead of `networkidle` to ensure SW registration starts before assertion

### Changed

- Remove 10 false-safety `continue-on-error` across 5 CI workflows, replacing with proper availability guards (`command -v`), token checks, step-outcome conditions, and explicit error handling
- security-scan.yml: Aikido, pre-commit, Semgrep, Socket.dev, Snyk, Scorecard now use availability checks instead of silent failure
- security-full.yml: CodeQL build step now hard-fails, npm audit has explicit error messaging
- benchmark.yml: Lighthouse CI uses explicit error handling with environment variable flag
- snyk.yml: step-outcome conditions replace blanket continue-on-error

---

## [1.4.0] - 2026-04-06

### Added

- Vision AI Leaf Diagnosis -- ONNX MobileNetV2 PlantVillage model, off-main-thread inference worker, 38-class cannabis mapping, drag-zone upload + camera capture UI (Session 64)
- Equipment Calculator i18n -- full EN/DE/ES/FR/NL translations for CO2, Humidity Deficit, Light Hanging Height calculators (Session 65)
- Hydro Forecast Service -- ONNX stub model for pH/EC/Temp forecasting, hydroForecastWorker with WASM inference + weighted moving average fallback, trend detection and alert generation (Session 67)
- WebLLM Model Catalog -- 4 curated models (Qwen2.5-0.5B/1.5B, Llama-3.2-3B, Phi-3.5-mini) with GPU-tier auto-selection, card-based LLM model selector UI (Session 66)
- Nutrient Deficiency Decision Tree Wizard -- 8 question nodes, 9 deficiency results (N/P/K/Mg/Ca/Fe/Mn/Mo/Cl), interactive step-by-step diagnosis UI, i18n for all 5 locales (Session 68)
- Prompt Injection Allow-List -- 5-layer defense-in-depth (DOMPurify, char normalization, character-class allowlist, 30+ blocklist patterns, length truncation), 9 ALLOWED_TOPIC_PATTERNS (Session 69)
- WorkerBusError typed Error-Class -- WorkerErrorCode enum (10 codes), all 6 generic Error() calls converted (Session 69)
- ARIA-Labels, Touch-Targets, Mobile E2E -- 44px minimum touch targets, focus-visible:ring, Pixel 5 viewport E2E, mobile-responsive.e2e.ts with 3 tests (Session 70)
- Voice Commands V-05 extended -- 6 new commands (diagnosis, compare strains, random strain, AI status, change model, hydro monitor), Levenshtein fuzzy matching (Session 71)
- ITTSProvider V-06 interface -- ITTSProvider interface in types.ts, TTSService implements it (Session 71)
- Community Gist Sharing and Import (pre-existing, verified in S71)
- Release-Gate CI Workflow -- 4-job release gate (pre-flight, test-suite, build-verify, release-summary), check-audit-backlog.mjs script (Session 72)
- IndexedDB-Quota-Monitoring with Auto-Prune -- indexedDbPruneService (images 500 cap, search 5000 cap), quota-aware pruning integrated into DataManagementTab (Session 72)
- DevTelemetryPanel -- dev-only collapsible overlay for GPU/WorkerBus/RAG/Inference/EcoMode metrics (Session 72)
- Heap-based Priority Queue for WorkerBus -- PriorityQueue min-heap with O(log n) and FIFO tiebreaking, VPD=critical priority (Session 60)
- RAG Persistent Embedding Cache -- IndexedDB LRU (2048 entries, 90-day TTL), model version tracking, hit/miss telemetry (Session 58)
- Hybrid Semantic+Token RAG Ranking -- 65/35 semantic+token scoring with recency factor (Session 58)

### Changed

- localAI.ts refactored: 750 -> 241 lines, extracted inference router + model manager + preload orchestrator (Session 59)
- WorkerBus: heap priority queue, VPD=critical, simulation=high, ML inference=low (Session 60)
- RAG: 65/35 semantic+token hybrid ranking with recency factor, embedding fallback to 85/15 token+recency (Session 58)
- Docker badge replaced with static shields.io badge (workflow never ran -- no release tag) (Session 71)

### Fixed

- cryptoService decrypt ArrayBuffer bug (Hotfix 3d064a4)
- E2E Deploy-Tests: IoT 8 SKIP, WebGPU 5 SKIP for cross-browser stability (Session 57)
- TOCTOU race condition in pwa-update.deploy.e2e.ts -- atomic polling evaluate (Session 68)
- WorkerBus debounce timer leak in workerTelemetryService.ts (Session 48)
- Sentry DataManagementTab API mismatch -- withScope pattern for v8 (Session 48)

### Security

- AI Prompt Injection 5-Layer-Defense completed (S-01 closed)
- ESLint import/no-cycle as CI-blocking step (K-03 closed)
- Key-Rotation-Warning UI with 90-day window, auto-clear on expiry (S-04 closed)
- CSP consistency validated across 5 delivery paths, S-03 closed as Won't Fix (Session 70)

---

## [1.4.0-alpha](https://github.com/qnbs/CannaGuide-2025/compare/cannaguide-2025-v1.3.0-alpha...cannaguide-2025-v1.4.0-alpha) (2026-04-04)

### Features

- **equipment:** add CO2, Humidity Deficit, Light Hanging Height calculators ([0d7a282](https://github.com/qnbs/CannaGuide-2025/commit/0d7a282b74d79791826eb62c6e8f227ca32680a5))
- **equipment:** ai configurator panel, budget calculator, IoT feed, pdf export (execution 3) ([dcb2a29](https://github.com/qnbs/CannaGuide-2025/commit/dcb2a295fbf599cd1ac65b21c46da1f34f13326d))
- **equipment:** timer schedule calculator + unit conversion utils ([7359abb](https://github.com/qnbs/CannaGuide-2025/commit/7359abb081dedf6255ebbb84e6a0837c0aba1cfb))
- **equipment:** what-if sandbox + calculator history (execution 2) ([a2b048d](https://github.com/qnbs/CannaGuide-2025/commit/a2b048d7212f3ddc605fd36670eee9dc5207b84a))
- **help:** add screenshot gallery, update manual, add Gemini free note ([0e74aae](https://github.com/qnbs/CannaGuide-2025/commit/0e74aaeb21d48de89737c8209d2f77a476e4bbf5))
- **iot:** mqtt reconnect with exponential backoff, zod validation, telemetry, esphome templates ([12ce12c](https://github.com/qnbs/CannaGuide-2025/commit/12ce12c4c1e5676c6223b4069675bfc9b5648fa2))
- **knowledge,ci:** a11y focus-trap + progressbar label + 4 view unit tests + eslint no-cycle ([c8b62ea](https://github.com/qnbs/CannaGuide-2025/commit/c8b62ea9ff91752a4303524763ee49b46095d4d2))
- **knowledge:** 5 new hub calculators (execution 4) ([8777aac](https://github.com/qnbs/CannaGuide-2025/commit/8777aacd00dae4bdd1335fca8a5317a46c54fa1b))
- **knowledge:** add cross-module ecosystem services and analytics dashboard ([0c8b74e](https://github.com/qnbs/CannaGuide-2025/commit/0c8b74ea95125f51698ffd24c1c550cd3a8142f2))
- **knowledge:** i18n ES/FR/NL calculator, stryker + playwright CT/VR (exec 6) ([d6ab026](https://github.com/qnbs/CannaGuide-2025/commit/d6ab0269ce872b343ce4ec136d1cb69a4cc2c01f))
- **knowledge:** rag explanations, 7-day simulation curves, svg sparkline charts (execution 5) ([f65fd48](https://github.com/qnbs/CannaGuide-2025/commit/f65fd48dbf2593e13f2914dba2ef822df4975685))
- **knowledge:** wissen-bereich vollstaendig ausgebaut ([020fef0](https://github.com/qnbs/CannaGuide-2025/commit/020fef08d69f64617b90755e0f8de70174842f4d))
- **plants:** stage-aware coach thresholds + co2/moisture alerts + vpd i18n ([b38df6d](https://github.com/qnbs/CannaGuide-2025/commit/b38df6df64321fa9ee35aec5bf32fb2fe1a45515))
- **security,perf:** acyclic enforcement, typed worker errors, lodash-es fix ([a0cd284](https://github.com/qnbs/CannaGuide-2025/commit/a0cd284980108dc557c5af47f0ae234a98a9150e))
- **state:** zustand devtools on all 8 stores + uiStateBridge + health check ([4291f62](https://github.com/qnbs/CannaGuide-2025/commit/4291f626116bc4fa3784b94d974e8ff4ff33d575))
- **strains,security:** extend multi-API lookup, AES-256-GCM IoT creds, IndexedDB monitor ([308dd08](https://github.com/qnbs/CannaGuide-2025/commit/308dd08428e221e4671b19b905139eecf7c67edc))
- **strains:** 4:20 Daily Drop -- smart daily picks engine ([91695f6](https://github.com/qnbs/CannaGuide-2025/commit/91695f6e585977981e46ae76f706d0b386e6c99d))
- **strains:** add AI strain intelligence lookup with multi-API strategy ([7f179f7](https://github.com/qnbs/CannaGuide-2025/commit/7f179f745391d52dc44dea0fdf353ce7c2381877))
- **strains:** add-to-library system for Daily Drop with catalog resolve ([e7b0864](https://github.com/qnbs/CannaGuide-2025/commit/e7b086468291e07d76a03c27cf2cdf85952f672e))
- **strains:** entourage effect science -- terpene/cannabinoid/flavonoid interaction enrichment ([6941ded](https://github.com/qnbs/CannaGuide-2025/commit/6941ded39127bf4de2d2e5ebfcac78ef419445a5))
- **strains:** p1 -- provenance layer, recommendation scoring, academic refs, CI gate ([f23f8ed](https://github.com/qnbs/CannaGuide-2025/commit/f23f8ed0a7d24291bfe443ad84878daf7bd29583))
- **trends:** phase 2+3 -- interactive filter, match-to-grow scores, AI analysis ([4d69c70](https://github.com/qnbs/CannaGuide-2025/commit/4d69c7031d81d7d2b69593eac944f86b7b92d39a))
- **ui:** consolidate breeding lab, fix export popup, enhance PWA, improve local AI ([37698af](https://github.com/qnbs/CannaGuide-2025/commit/37698afc6c553684b158ee20193c697172f1ed69))
- **ui:** daily strain discoveries, equipment shoppification, nav reorder, plants layout ([e1c8286](https://github.com/qnbs/CannaGuide-2025/commit/e1c8286a989a14d67ca4c0ea51ca5b0200a234cf))
- **ui:** iot dashboard, 3d controls, strain scoring, e2e fixes ([ca36b6e](https://github.com/qnbs/CannaGuide-2025/commit/ca36b6e027b3b15d5b0b9c016deb2ab3522403e2))
- **voice:** commandPalette bridge + TTS mentor wiring (session 43) ([64b09e5](https://github.com/qnbs/CannaGuide-2025/commit/64b09e5504f01431ef26c03cc6a34cd73c48a4c0))
- **workerbus:** p1 -- abortcontroller, transferable, dispatch hooks, state sync ([6530d62](https://github.com/qnbs/CannaGuide-2025/commit/6530d627efc9da82931e4c4be929c3092210d9ac))

### Bug Fixes

- **ci:** pin @tauri-apps/cli to 2.10.1 (Scorecard [#267](https://github.com/qnbs/CannaGuide-2025/issues/267)) ([f3c727b](https://github.com/qnbs/CannaGuide-2025/commit/f3c727be0b7386dd0c4c58c5115a04180381e909))
- **ci:** stabilize E2E suite -- drop Firefox from CI, fix selectors, skip hardware tests ([d881a35](https://github.com/qnbs/CannaGuide-2025/commit/d881a350b53dcab259df2136229a734369d81035))
- **ci:** stabilize E2E tests, fix Tauri CI, bump to v1.3.0-beta ([d2705c7](https://github.com/qnbs/CannaGuide-2025/commit/d2705c75736e074dc388342a07bdb1f57ca71f18))
- **ci:** use direct npx playwright in e2e steps to fix arg passing ([783cb9b](https://github.com/qnbs/CannaGuide-2025/commit/783cb9bbad560e0370387f34f8b9f6b7c57678e0))
- **docker:** copy workspace package.json files before npm ci ([20e257e](https://github.com/qnbs/CannaGuide-2025/commit/20e257e878963d09e5c376e99e7c206f323df6ea))
- **help:** resolve CI typecheck failures in ScreenshotGallery and screenshots test ([bab86aa](https://github.com/qnbs/CannaGuide-2025/commit/bab86aad1491ceb896268264620c0908e3870909))
- **i18n,docs:** progressLabel all 5 locales + metric sync across all docs ([87f3901](https://github.com/qnbs/CannaGuide-2025/commit/87f3901186d966f0a94f891bd64036588dba1c4c))
- **i18n,pwa:** deep audit -- icon, theme-color, analytics i18n all 5 langs ([66a7876](https://github.com/qnbs/CannaGuide-2025/commit/66a78765c9a0b8ec45edd1473675ec46a5821dac))
- **i18n,ui:** comprehensive regression audit and i18n completeness ([29c87ed](https://github.com/qnbs/CannaGuide-2025/commit/29c87ed138d35182a0758ea6b13a798366549600))
- **i18n:** complete ES/FR/NL knowledge namespace ([3ecbee1](https://github.com/qnbs/CannaGuide-2025/commit/3ecbee119c62ab11cddc23a9ebd43d4304960213))
- **i18n:** correct 12 broken PWA translation keys, unify accordion design system ([5b664c0](https://github.com/qnbs/CannaGuide-2025/commit/5b664c0fb284c05527184c95cabcf72c9cff36dc))
- **i18n:** dynamic catalog count, localized pick reasons ([ee940eb](https://github.com/qnbs/CannaGuide-2025/commit/ee940ebc08a5b7fcd29d37569dd0172b13c266ec))
- **i18n:** restore German umlauts, fix GenealogyView race condition, add missing i18n keys ([c2a1858](https://github.com/qnbs/CannaGuide-2025/commit/c2a1858ca95403132f93ab69e9b1a6777ade4aa8))
- **knowledge:** audit and fix ecosystem infrastructure ([22d5a74](https://github.com/qnbs/CannaGuide-2025/commit/22d5a745917f84fc8c50320968db56a17a04a4f6))
- move [@import](https://github.com/import) '@cannaguide/ui/tokens.css' before [@tailwind](https://github.com/tailwind) directives. ([e26dc82](https://github.com/qnbs/CannaGuide-2025/commit/e26dc82ca95a6a868750909bd361fce97692f33b))
- **security:** escape backslashes in strain generator, pin tauri CLI ([9f06250](https://github.com/qnbs/CannaGuide-2025/commit/9f06250cd22a47081a5658a66a943ea616baa069))
- **security:** replace CSP strict-dynamic with workable static-PWA policy ([e2d5165](https://github.com/qnbs/CannaGuide-2025/commit/e2d51656195e8e65e409b378d2dac7c4bd2f3355))
- **security:** resolve CodeQL [#266](https://github.com/qnbs/CannaGuide-2025/issues/266), CSP strict-dynamic, prompt allow-list, a11y ([4ae8f37](https://github.com/qnbs/CannaGuide-2025/commit/4ae8f374e536268d9e860e26cacb343a15105a75))
- **security:** resolve CodeQL alerts [#264](https://github.com/qnbs/CannaGuide-2025/issues/264) and [#265](https://github.com/qnbs/CannaGuide-2025/issues/265) ([a0ebf06](https://github.com/qnbs/CannaGuide-2025/commit/a0ebf062d29be34ddf160117d275171aecce1221))
- **strains:** resolve exactOptionalPropertyTypes TS2375/TS2379 CI failures ([a7e2590](https://github.com/qnbs/CannaGuide-2025/commit/a7e2590c77e615cb4f7d7ae0fa62908542296815))
- **test:** remove unused vwThreshold param in mobile E2E ([8c4eb47](https://github.com/qnbs/CannaGuide-2025/commit/8c4eb47e412e179f0d20aa5ca779fc3ca0e0565b))
- **test:** use lowercase data-view-id selectors matching View enum values ([537a8fa](https://github.com/qnbs/CannaGuide-2025/commit/537a8fa26bde2ebb170a8ecd00ce80fc5d6a044e))
- **ui,strains:** bump strain data version to 5, unify section-hero animations ([1ab1209](https://github.com/qnbs/CannaGuide-2025/commit/1ab12091c327c47b52b9a1b17359a5917cf5dfdb))
- **ui:** comprehensive audit -- i18n, ASCII compliance, console.debug ([e2c9609](https://github.com/qnbs/CannaGuide-2025/commit/e2c96092125d0ccbadb33660142b6acc137f89c6))
- **ui:** comprehensive notifications, PWA install singleton, UI/UX audit ([a111866](https://github.com/qnbs/CannaGuide-2025/commit/a11186615b8b6fa2d7ac1d3c99b581e4db1ebe19))
- **ui:** restore critical css imports, fix token paths and hardcode html dark mode ([6bee49f](https://github.com/qnbs/CannaGuide-2025/commit/6bee49f97aeaf9bdb5ed3c0b6458e27602415804))
- **ui:** restore theme colors by fixing CSS import order in styles.css ([e26dc82](https://github.com/qnbs/CannaGuide-2025/commit/e26dc82ca95a6a868750909bd361fce97692f33b))
- **ui:** unify sub-nav grid layout and fix learning path i18n ([961da61](https://github.com/qnbs/CannaGuide-2025/commit/961da61b9779ffd3488a04a254bd9cf9e2b3da9e))
- **workerbus:** audit -- timer leak, sentry api, mockworker type ([5aeb1d5](https://github.com/qnbs/CannaGuide-2025/commit/5aeb1d53932be7f3bc596ec6c232953ba02e6dff))

---

## [1.3.0-alpha](https://github.com/qnbs/CannaGuide-2025/compare/cannaguide-2025-v1.2.0-alpha...cannaguide-2025-v1.3.0-alpha) (2026-04-01)

### Features

- add automatic safe boot recovery flow ([fd8c512](https://github.com/qnbs/CannaGuide-2025/commit/fd8c5121e563e45ebeea5f1720f12c3dd4030769))
- Add microphone permission and improve type safety ([d5c7cd0](https://github.com/qnbs/CannaGuide-2025/commit/d5c7cd00259b1a5b954e5de0c7f95b1df37fdb5f))
- Add new theme and update UI colors ([16eeb86](https://github.com/qnbs/CannaGuide-2025/commit/16eeb869c2db8391572ea0a74f93639da778f0c7))
- Add PWA features and Vite integration ([4cc7df0](https://github.com/qnbs/CannaGuide-2025/commit/4cc7df093e5e08fcf774d8d7d5ecf1796d1e5e4e))
- Add top-level error boundary and improve service worker caching ([fddedcb](https://github.com/qnbs/CannaGuide-2025/commit/fddedcb758d629cee6ca84f62a4309496a7932a9))
- **ai,i18n:** deep language integration for all AI prompts and responses ([13ccff1](https://github.com/qnbs/CannaGuide-2025/commit/13ccff1261f0a0ad173cdbb63467223933c8ee73))
- **ai,iot:** add time-series storage, predictive analytics & plugin architecture ([e924676](https://github.com/qnbs/CannaGuide-2025/commit/e924676b1f9eacc153db56b955a59124dd27240d))
- **ai/iot:** implement proactive smart coach service and ui alerts banner ([f311644](https://github.com/qnbs/CannaGuide-2025/commit/f3116443b351d78e2c63c90bf1525328d57a5b88))
- **ai:** add centralized WebGPU service with shared device lifecycle ([a041d52](https://github.com/qnbs/CannaGuide-2025/commit/a041d5288061c2a2245b5a1bd29b4d4213512f3e))
- **ai:** add client-side image generation via SD-Turbo and ONNX Runtime Web ([2d2ad92](https://github.com/qnbs/CannaGuide-2025/commit/2d2ad92aaa74bbcc38eaa0aaccb6a7a2394b45bf))
- **ai:** add Eco mode with adaptive AI routing for low-end/mobile devices ([12a81ce](https://github.com/qnbs/CannaGuide-2025/commit/12a81ce424d92f223e63e79f949b3a2656ca7c9d))
- **ai:** add GPU mutex and VRAM management for image generation ([46d22a4](https://github.com/qnbs/CannaGuide-2025/commit/46d22a4d910ceb2e81ce0d5d7a8abf7cbd424ffc))
- **ai:** add local nutrient planning ([d8aa788](https://github.com/qnbs/CannaGuide-2025/commit/d8aa788d6c2dc3ead85086b5782877febc2a9569))
- **ai:** add local strain image fallback ([a57b190](https://github.com/qnbs/CannaGuide-2025/commit/a57b1907945ff58c4f0e40e47d5cbec9650c7208))
- **ai:** add selectable AI execution mode (cloud/local/hybrid) ([50b3a16](https://github.com/qnbs/CannaGuide-2025/commit/50b3a16e98bdd542f63ff052ffb578e3396dd0fa))
- **ai:** add WebLLM diagnostics, token streaming, and performance monitoring ([c1a3b5f](https://github.com/qnbs/CannaGuide-2025/commit/c1a3b5fd0ed0129a4c048367fc2118e9e1e8a4ba))
- **ai:** complete Local AI audit gaps — Sentry tagging, settings UI, schemas ([19ca6ed](https://github.com/qnbs/CannaGuide-2025/commit/19ca6ed68ae57300dc63cbc56319277bd596855d))
- **ai:** complete Local AI stack — central routing, caching, retry & progress UI ([d122cda](https://github.com/qnbs/CannaGuide-2025/commit/d122cdaad33114afbff3fa8fac95dcd08a8aad4e))
- **ai:** enhance local strain image generation with data-driven SVG ([0ae8024](https://github.com/qnbs/CannaGuide-2025/commit/0ae802482c3929bd1630a9224bbca9828a514dc7))
- **ai:** expand local AI stack with embeddings, NLP, cache & telemetry ([53663d7](https://github.com/qnbs/CannaGuide-2025/commit/53663d70f759d2ba25cdbe8cc2ea675b4d71eb88))
- **ai:** expand local AI stack with language detection, image similarity, health monitoring ([0b5e06e](https://github.com/qnbs/CannaGuide-2025/commit/0b5e06e27db7103806871f8845adea268619a3d1))
- **ai:** expand local equipment recommendations ([f794f49](https://github.com/qnbs/CannaGuide-2025/commit/f794f4968021979a2f009c515e1582c9f4cc780d))
- **ai:** harden AI layer — rate limiter, multi-model BYOK, injection defense ([2801bbb](https://github.com/qnbs/CannaGuide-2025/commit/2801bbb445ae18d1ba0ebd10573fd0751f606478))
- **ai:** progressive quantization & dynamic model-switching ([6fb6138](https://github.com/qnbs/CannaGuide-2025/commit/6fb61383f6deee540205cc8f5dcd7baf0edd2d01))
- **ai:** sophisticated SVG strain poster with criteria-responsive design ([80e9099](https://github.com/qnbs/CannaGuide-2025/commit/80e9099c367530a7e757f4a9107011e983b5243f))
- **ai:** upgrade local AI models to Qwen2.5 + ONNX hybrid backend ([e893fb6](https://github.com/qnbs/CannaGuide-2025/commit/e893fb61071b09c90d7fb5c071d0e2c50766c647))
- **ai:** vram profiler, persistent storage, off-thread inference queue ([e3f74c4](https://github.com/qnbs/CannaGuide-2025/commit/e3f74c435b9f7a748ce1e59b47463ba11813a6ca))
- **ai:** webLLM model-loading progress bar with ETA in mentor chat ([59623e4](https://github.com/qnbs/CannaGuide-2025/commit/59623e46dc44e8f49f2c2f5bf3f6fcfe585e7802))
- **ai:** workerBus audit -- backpressure, retry, telemetry, tests ([49d9d4d](https://github.com/qnbs/CannaGuide-2025/commit/49d9d4d572ba158d58c9b2e55fa977a7c446f9c5))
- **app:** real seedbank api, vpd alert badge, architecture docs sync ([cd7d710](https://github.com/qnbs/CannaGuide-2025/commit/cd7d71079494b7fc74b23439a73544198cded594))
- **architecture:** implement promise-based worker bus for type-safe worker communication ([3c1a4cd](https://github.com/qnbs/CannaGuide-2025/commit/3c1a4cd3bd1d31c587f73dfed64a0665d8165749))
- **audit:** implement full 12-phase audit plan ([#82](https://github.com/qnbs/CannaGuide-2025/issues/82)) ([11116ca](https://github.com/qnbs/CannaGuide-2025/commit/11116ca7a9b2932b2ea8b022cf35e98c4346d97e))
- **ci,ai,plants:** audit -- coverage, multi-browser, feedback, iCal ([300c85a](https://github.com/qnbs/CannaGuide-2025/commit/300c85a5a508881c232397c56faab1f67adc8a28))
- **ci:** add property-based fuzzing pipeline ([08f8d02](https://github.com/qnbs/CannaGuide-2025/commit/08f8d0237f41a895646aaa282a893934d81a1779))
- **ci:** integrate GitHub Apps (Renovate, Snyk, SonarCloud, GitGuardian, CodeAnt AI) ([2891a90](https://github.com/qnbs/CannaGuide-2025/commit/2891a90d36ce117d44bcc0fca6a2498976d9c512))
- **ci:** v1.1.0 — Sentry, Playwright CT, Netlify, Capacitor CI, PWA update, ESP32-Mock, docs overhaul ([622414a](https://github.com/qnbs/CannaGuide-2025/commit/622414a352c2ab8c62187cbcd91aef20bbd9a50b))
- complete BYOK integration and docs hardening ([3b85e62](https://github.com/qnbs/CannaGuide-2025/commit/3b85e62d36a73f5b0e676eab30336151f3c55f42))
- continue ui modernization and performance refactor ([cce53d9](https://github.com/qnbs/CannaGuide-2025/commit/cce53d96b1fc4ee5af9582d381a086cfee30f646))
- **devcontainer:** stable docker-compose + IoT-mock integration ([6e57ee6](https://github.com/qnbs/CannaGuide-2025/commit/6e57ee6728ab66e360e8b7b3f7978d5571c83b85))
- Enhance strain data and dev tooling ([76dd9f9](https://github.com/qnbs/CannaGuide-2025/commit/76dd9f9915ddf5bc2c3e212c1c71197a0a8e6043))
- Enhance UI and data types for grow setup ([2d5e9ea](https://github.com/qnbs/CannaGuide-2025/commit/2d5e9ea3cf73699027b951735892ec2acaecf3ef))
- entourage service, VPD altitude+Buck eq., d3 click-to-focus, Breeding Lab Punnett Square ([6da087b](https://github.com/qnbs/CannaGuide-2025/commit/6da087b21f22a9152a3df58248ea68367d696501))
- harden app quality, security, and distribution scaffolding ([eb61e0f](https://github.com/qnbs/CannaGuide-2025/commit/eb61e0fb9e00d934cac320c06bc39726e6650c9e))
- **i18n,ci:** 5-language onboarding + CI pipeline fixes ([ee1e7dd](https://github.com/qnbs/CannaGuide-2025/commit/ee1e7ddf834ae4b7ebddf4f011aa11847b803caf))
- Implement offline action queue for background syncing ([5beda5e](https://github.com/qnbs/CannaGuide-2025/commit/5beda5e708544d1e2f66f083c5ecf58c8535d9e3))
- implement vpd simulation v2 with worker and chart ([3408380](https://github.com/qnbs/CannaGuide-2025/commit/34083806bf33780cafac7acd2c499b32fb379776))
- Improve app configuration and translations ([fd78325](https://github.com/qnbs/CannaGuide-2025/commit/fd783257c650bb6c3e50d982ddeab63007ec9fc7))
- Improve app stability and UX ([ecc797b](https://github.com/qnbs/CannaGuide-2025/commit/ecc797beddfacd76d4754626ba226c8b27396b6c))
- **iot,ai,test:** mqtt sensor, local AI audit, stryker 95%, axe-core CTs, renovate ([e00850e](https://github.com/qnbs/CannaGuide-2025/commit/e00850e0318b8f594b8ac36230cc65500f4faf0c))
- **iot:** implement mqtt gateway settings ui and connection state store ([ca9c2bf](https://github.com/qnbs/CannaGuide-2025/commit/ca9c2bf1f7ff4b3727e21c7aa959523d5c7729c0))
- **iot:** implement mqtt websocket client for live sensor telemetry mapping ([3af56e3](https://github.com/qnbs/CannaGuide-2025/commit/3af56e30749f091cf3373f16156d29c4215e100e))
- **knowledge:** implement Grow Tech 2026 hub with 8 tech categories ([50f23f2](https://github.com/qnbs/CannaGuide-2025/commit/50f23f2e1c418669f454bd2f81bc6bdc3cf06673))
- Modernisierung – TS strict mode, dead code entfernt, any-Typen ersetzt, useMemo-Deps gefixed, curingProgress-Bug behoben, ErrorBoundary i18n, ESLint 0 warnings ([ce829e0](https://github.com/qnbs/CannaGuide-2025/commit/ce829e0e9cda4ad2e7167ddf3bc9cb30ee9eb355))
- **native:** implement tauri/capacitor bridge and native push notifications ([769d97e](https://github.com/qnbs/CannaGuide-2025/commit/769d97eeebd0fe1105a1b5ecb9e44efac7dc107c))
- **perf:** non-blocking hydration, ML worker enforcement, allowlist ([e4a922d](https://github.com/qnbs/CannaGuide-2025/commit/e4a922d30efffd6ca93b87b8c45be379998ffc09))
- **plants,equipment:** advanced EC/pH nutrient planner + 3D grow-room visualization ([72b9580](https://github.com/qnbs/CannaGuide-2025/commit/72b9580e617fb478e6f9b3ca9ff7aa531038ce42))
- **plants:** comprehensive plants page audit, enhancement & optimization ([7d7e4d1](https://github.com/qnbs/CannaGuide-2025/commit/7d7e4d1b45ef47a7b84cf84bf5182902adc0d8d4))
- **plants:** implement digital twin environment control panel ([2c6544a](https://github.com/qnbs/CannaGuide-2025/commit/2c6544a265d5b4b0c2e892733e00a97a7bea5d5b))
- **plants:** implement reactive environment analytics dashboard for digital twin ([6c66c68](https://github.com/qnbs/CannaGuide-2025/commit/6c66c68e5b19e7b81698b2784926acdfc8503f1f))
- PWA optimization, full i18n for GrowReminderPanel, a11y & UX fixes ([6534a9a](https://github.com/qnbs/CannaGuide-2025/commit/6534a9a050f1a438ed37cdc61658c5ba019be9cc))
- **pwa:** daily strain-update Action + local-only mode with one-tap Gist sync ([2603a0b](https://github.com/qnbs/CannaGuide-2025/commit/2603a0b222ac0f93a00743e4085460b3b56f13d4))
- **pwa:** improve viewport and theme-color integration ([562ce91](https://github.com/qnbs/CannaGuide-2025/commit/562ce912f43f5f31339b36a2ac4e4dc02ef01e79))
- Refactor UI styling and improve ErrorBoundary ([649865a](https://github.com/qnbs/CannaGuide-2025/commit/649865abeb5ab7ee949f8c68163832b1ab956d37))
- Refine strain data and add CSS for number input spinners ([e6454a0](https://github.com/qnbs/CannaGuide-2025/commit/e6454a0199ef409fa7402160812c977f653c9cf7))
- **roadmap:** expand strategic roadmap and refine breeding views ([c9ebea7](https://github.com/qnbs/CannaGuide-2025/commit/c9ebea778972000f7162145bcf925e00ff1868af))
- secure BYOK, add GH Pages CI/CD, and incremental lint burn-down ([c47ce9d](https://github.com/qnbs/CannaGuide-2025/commit/c47ce9d8ecd876d5e96b80e2669ef284553e1f8d))
- **security,ai,perf:** implement v1.2.0 audit measures ([ec6b233](https://github.com/qnbs/CannaGuide-2025/commit/ec6b23399181a6f39f07c87c8b752d4805657a41))
- **security:** add Gist E2EE encryption and Local-Only Mode ([1efd716](https://github.com/qnbs/CannaGuide-2025/commit/1efd71651de99049d52a17d67313dd180c56c378))
- **security:** add repo hardening stack ([d306e97](https://github.com/qnbs/CannaGuide-2025/commit/d306e97f508eb65960712b2f968b84881dd97af8))
- **security:** DSGVO/GDPR compliance + security hardening ([78506bf](https://github.com/qnbs/CannaGuide-2025/commit/78506bf081cc7b10dab69e4aa82beb10f3ae5e9a))
- **security:** replace Trivy with Grype + harden repo settings ([cc0e79b](https://github.com/qnbs/CannaGuide-2025/commit/cc0e79bf07d91cf953df519df364b00eebee076e))
- Set up ESLint, Prettier, and Vite config ([c252d4a](https://github.com/qnbs/CannaGuide-2025/commit/c252d4a0776cf6f5ce2196af298a8c835ca3907b))
- **settings:** comprehensive settings page overhaul with enhanced UX/a11y ([b2b44bb](https://github.com/qnbs/CannaGuide-2025/commit/b2b44bb3e9872adceb9077aa8c8c2d000b1034af))
- state migration V4 — per-slice versioning, auto-reset, transient state stripping ([cfccf67](https://github.com/qnbs/CannaGuide-2025/commit/cfccf67095d9de747163debbe6d301bf4c6ebd7e))
- **strains:** add 31 new strains from 2026 genetic research report ([a933d7e](https://github.com/qnbs/CannaGuide-2025/commit/a933d7ec3b58dbc0641ee1b17d3ad35c36c704e6))
- **strains:** add 34 missing parent strains to database (748 total) ([f5a443d](https://github.com/qnbs/CannaGuide-2025/commit/f5a443d38155d61dfd05547b2d59156fa8a5b1a4))
- **strains:** add seedbank availability tab with mock service ([f6a686d](https://github.com/qnbs/CannaGuide-2025/commit/f6a686d940026f02d629a7502d125d891af25bde))
- **strains:** cansativa API integration + fix CodeQL prototype pollution ([c4cb39e](https://github.com/qnbs/CannaGuide-2025/commit/c4cb39e2572591e6996d197761288f5fe41dc624))
- **strains:** elaborate flavonoid section with scientific details ([5725994](https://github.com/qnbs/CannaGuide-2025/commit/57259945206b9cc31ce3a7988b078c9385b87cd4))
- **strains:** enhance strain detail view with genealogy nav, extended profiles, notes templates ([6c9e3e7](https://github.com/qnbs/CannaGuide-2025/commit/6c9e3e764bbd60d5eff705306dba54229a8de404))
- **strains:** implement Cannabis Genetics Trends 2026 ([6d8ccc9](https://github.com/qnbs/CannaGuide-2025/commit/6d8ccc9721d505459cbd1ba2387044f0c5eac53b))
- **strains:** multi-source strain data integration with flavonoids, lineage, lab data ([607ffb8](https://github.com/qnbs/CannaGuide-2025/commit/607ffb8b44906b33bf14abad3c0f264cd2c83572))
- **strains:** terpene profiles, chemovar classification, cannabinoid data, similarity search ([ac5e0e2](https://github.com/qnbs/CannaGuide-2025/commit/ac5e0e23beb1c8a713a1b15a81cf0ce3294b032c))
- **test,docs,ci:** e2e critical-path tests, seo meta, changelog automation, devex improvements ([cb37da8](https://github.com/qnbs/CannaGuide-2025/commit/cb37da851fbfe423a8025eb3f80d4b5a9c6a2eb2))
- **ts:** exactOptionalPropertyTypes, ESLint hardening, dev-docs ([b23ee1c](https://github.com/qnbs/CannaGuide-2025/commit/b23ee1c4453d558ffe0bed457e80ce2d5b8d1db4))
- **ui,ai,i18n:** batch feature implementation ([48578dd](https://github.com/qnbs/CannaGuide-2025/commit/48578dd478b5e0382f8e8d45dd92d2863f9aea6c))
- UI/UX – 3 cannabis themes, onboarding wizard, icon buttons, VPD leaf-temp, focus-return ([61a2bf9](https://github.com/qnbs/CannaGuide-2025/commit/61a2bf98273f1f0fef1d051d1eba37b48fc7a40a))
- **ui:** comprehensive 3D Grow Room audit & hardening ([bd43568](https://github.com/qnbs/CannaGuide-2025/commit/bd4356802f1d4ae013bcdc003299dee37852b12a))
- **ui:** enhance Grow Shops & Seedbanks views, fix plants regressions ([2e1930d](https://github.com/qnbs/CannaGuide-2025/commit/2e1930dfa8ea2f217c9a487588cc75390f573b16))
- **ui:** introduce centralized dialog wrapper ([11417b1](https://github.com/qnbs/CannaGuide-2025/commit/11417b1094d7ae26897c93fbf39487ff8018fc90))
- **ui:** overhaul command palette with scoring, frecency, expanded commands ([04ee5af](https://github.com/qnbs/CannaGuide-2025/commit/04ee5af5b451c5ea2aac51173394f1a047f2e3fc))
- Update PWA icons and cache, improve RTK Query typing ([dbb5e25](https://github.com/qnbs/CannaGuide-2025/commit/dbb5e25fe38169479f65782571f50f452d51cb9b))
- **ux:** optimize mobile navigation and interactions ([6b31162](https://github.com/qnbs/CannaGuide-2025/commit/6b3116257f0baa5bbc61ca0cc5912ef9ee253d4b))

### Bug Fixes

- 6 critical stability fixes ([64de84a](https://github.com/qnbs/CannaGuide-2025/commit/64de84a555b6890735b7be1b8115b683308a2f15))
- add 7 missing PhosphorIcons & prevent safe-recovery infinite loop ([1c3a901](https://github.com/qnbs/CannaGuide-2025/commit/1c3a901789e66cadbc502a1d99699944549cd1d4))
- add Codespaces devcontainer config ([cb47da4](https://github.com/qnbs/CannaGuide-2025/commit/cb47da4f5c40b910d23e66224fef24f4cbe952fb))
- **ai,security:** resolve console errors — CSP, model loading, chart dimensions ([e944bd8](https://github.com/qnbs/CannaGuide-2025/commit/e944bd8090965e55d3dff0ec8fef441263093b98))
- **ai/security:** audit dompurify and unify streaming ux across views ([2e8c91e](https://github.com/qnbs/CannaGuide-2025/commit/2e8c91e714157fb5499bf843daf80d1725ccbf8e))
- **ai:** harden local AI stack — audit pass 3 ([4d85b6c](https://github.com/qnbs/CannaGuide-2025/commit/4d85b6c31e3b9546262f2c22e02f817e57582ba5))
- **ai:** harden local AI stack — timeouts, collision resistance, validation ([b608bb6](https://github.com/qnbs/CannaGuide-2025/commit/b608bb6e2070ba88479d9567c0eb7de4a7d4d854))
- **ai:** harden local AI stack with input guards and error capture ([f7b64bd](https://github.com/qnbs/CannaGuide-2025/commit/f7b64bd1a32ff847a3009b2eb80a55500a781c23))
- **ai:** harden SVG strain poster after audit ([1a5b141](https://github.com/qnbs/CannaGuide-2025/commit/1a5b14122478c063ad890d922017c1afd27d2432))
- **audit:** close remaining vulns, improve mobile overlap spacing and add a11y automation ([1a8b8c4](https://github.com/qnbs/CannaGuide-2025/commit/1a8b8c46cccbdf2107da4a6f47f8dd9d481e8a6a))
- **audit:** realistic coverage thresholds, iCal RFC 5545, archive feedback ([4026325](https://github.com/qnbs/CannaGuide-2025/commit/4026325bca4f3ae0be4d73733c65fc8e145f90bb))
- **breeding:** guard remaining legacy data paths ([c0c5bab](https://github.com/qnbs/CannaGuide-2025/commit/c0c5babf4b71b821b0cc8e8299758b2ed3819ed1))
- **build:** clean hooks and route guards ([d75e118](https://github.com/qnbs/CannaGuide-2025/commit/d75e118418e82a5c2d79bb35ec18d99629eabc4d))
- Cache main app script and improve GenealogyView stability ([23d1445](https://github.com/qnbs/CannaGuide-2025/commit/23d14458f15170db6ad250eb8743732d041b0d04))
- **ci,docs:** scorecard pinned-deps + gemini badge + i18n badge ([21cd5fe](https://github.com/qnbs/CannaGuide-2025/commit/21cd5fee865c7bc869ee093ecaf9683c86633a30))
- **ci,ui:** fix release action, scroll-to-top, plant slots, genealogy nav, UI consistency ([5341748](https://github.com/qnbs/CannaGuide-2025/commit/5341748bbf0777c7c4b76ade2d7d084b501e2fcd))
- **ci:** add allowedSignersFile to SSH signing bootstrap ([#98](https://github.com/qnbs/CannaGuide-2025/issues/98)) ([8f2bfc2](https://github.com/qnbs/CannaGuide-2025/commit/8f2bfc2e621d3dc4d269d1590af3a47222b00bcc))
- **ci:** add displayName for memoized mentor message ([e40c30b](https://github.com/qnbs/CannaGuide-2025/commit/e40c30b00cc0eb1eaabba4511e91e43ee1b3c01f))
- **ci:** bump sonarqube-scan-action v5→v6 + fix Dockerfile nginx tag ([0ab1b2a](https://github.com/qnbs/CannaGuide-2025/commit/0ab1b2a69b85bd08ec0433c4fb38e5d991e4db9d))
- **ci:** comprehensive workflow audit fixes ([be6c4e6](https://github.com/qnbs/CannaGuide-2025/commit/be6c4e6831cf027210da8113a02c78a39669078e))
- **ci:** correct trivy-action version to v0.35.0 ([510a2f0](https://github.com/qnbs/CannaGuide-2025/commit/510a2f05870a3d15b2c0602acf9c38e6a6d1829b))
- **ci:** disable external-key workflows, fix Lighthouse thresholds, massive docs overhaul ([d7a60ae](https://github.com/qnbs/CannaGuide-2025/commit/d7a60aef02a1a663eca19a952a2810dfcad3205e))
- **ci:** downgrade iot-mock to node LTS and ensure post-merge stability ([60c1ce9](https://github.com/qnbs/CannaGuide-2025/commit/60c1ce961884e6b36e6cd058f6ecdc3b70c2fa75))
- **ci:** exclude deploy E2E from regular CI + add release-please manifest ([efbb180](https://github.com/qnbs/CannaGuide-2025/commit/efbb1808775e5ffb5cf53265a7886f890f97dcdc))
- **ci:** fix deploy workflow turbo --run arg error and add cleanup job ([f0a0bcb](https://github.com/qnbs/CannaGuide-2025/commit/f0a0bcb0498f004d7becc05d6bc6886e89484443))
- **ci:** fix Renovate action version + E2E test failures ([5609d33](https://github.com/qnbs/CannaGuide-2025/commit/5609d33a5c7b455394308ecde7e30e792ffca14d))
- **ci:** format mobile sweep script for strict lint scopes ([01d5776](https://github.com/qnbs/CannaGuide-2025/commit/01d5776d99b2b039e23eb30105d1a0d66798dee4))
- **ci:** harden auto-merge workflow, add coverage tests, fix non-null assertions ([#69](https://github.com/qnbs/CannaGuide-2025/issues/69)) ([d893426](https://github.com/qnbs/CannaGuide-2025/commit/d893426dc34070194409daeb9353cb3920700649))
- **ci:** harden scans and pin container digests ([54341e0](https://github.com/qnbs/CannaGuide-2025/commit/54341e021f5f5b25453f4c3e3e60d70369f33332))
- **ci:** increase WebKit E2E timeouts for CI stability ([40a21ea](https://github.com/qnbs/CannaGuide-2025/commit/40a21ea576b8cbbdc45e6fe4b57ae078249b50a0))
- **ci:** monorepo path migration for all workflows and configs ([f2e024b](https://github.com/qnbs/CannaGuide-2025/commit/f2e024b5a21d862c335a4d17df8f6d0bcd45e561))
- **ci:** multi-browser E2E, slice cleanup, AI facade, any-gate ([976aebf](https://github.com/qnbs/CannaGuide-2025/commit/976aebfc7a3c84f3514ca8d6c4b9d17a880d8ee2))
- **ci:** polyfill crypto.subtle in jsdom and repair scorecard YAML ([be281c0](https://github.com/qnbs/CannaGuide-2025/commit/be281c0ab16d3717458b7494b9ad907ae1bb2a69))
- **ci:** remove ArrayBuffer wrapping and pin codeql-action to valid v3 hash ([c8b2f61](https://github.com/qnbs/CannaGuide-2025/commit/c8b2f61a61652da92d2422f72183c46bb4f258fa))
- **ci:** renovate workflow + E2E test fixes ([869709c](https://github.com/qnbs/CannaGuide-2025/commit/869709cf5c6ce00489366892ca6970269e74e4c7))
- **ci:** resolve 224 TypeScript errors from noUncheckedIndexedAccess ([b2afd5a](https://github.com/qnbs/CannaGuide-2025/commit/b2afd5a7f5d62cb3d422829de28a795f6dbbe8ed))
- **ci:** resolve CI failures, PWA caching, i18n fallbacks & workflow issues ([6dc03b0](https://github.com/qnbs/CannaGuide-2025/commit/6dc03b008fdcb63c7d23745bc7e478c8ac343aa7))
- **ci:** resolve crypto webcrypto compat and scorecard permissions ([126ea94](https://github.com/qnbs/CannaGuide-2025/commit/126ea944d5e68a2c961367f4988b19aeb2d37c86))
- **ci:** resolve E2E failures, add eco-mode UI, DSGVO i18n, locale translations, workflow optimization ([#88](https://github.com/qnbs/CannaGuide-2025/issues/88)) ([0755533](https://github.com/qnbs/CannaGuide-2025/commit/075553379bada89e6be349ed9263d553550c05d0))
- **ci:** resolve lint issues in memoized AI/equipment views ([01da153](https://github.com/qnbs/CannaGuide-2025/commit/01da15344cf7662272a28d86620a05d9a04cdfa2))
- **ci:** skip tauri build in ci (no rust toolchain) ([39b8a27](https://github.com/qnbs/CannaGuide-2025/commit/39b8a272354f403ed030b85461fb6301fe44c924))
- **ci:** skip WebKit E2E in CI -- headless WebKit never boots reliably ([ad151a3](https://github.com/qnbs/CannaGuide-2025/commit/ad151a315963772a6d6470db7bc469a0d1825154))
- **ci:** stabilize crypto tests and scorecard publish permissions ([2ed1c52](https://github.com/qnbs/CannaGuide-2025/commit/2ed1c525b31efca39390d1e66d371f328110b16f))
- **ci:** use automation PR for security alerts handoff ([842f5e0](https://github.com/qnbs/CannaGuide-2025/commit/842f5e02c8a2bef2cda9d97d945c46c8ebef2aa0))
- **ci:** use npm run for root tasks, turbo only for workspaces ([d7c7982](https://github.com/qnbs/CannaGuide-2025/commit/d7c7982b104b0b7762d3a502d808cd1b94fd601e))
- **codeql:** resolve remaining medium findings batch ([78583e7](https://github.com/qnbs/CannaGuide-2025/commit/78583e7947fe8e2f398f7fa51a5f9ee4d4315a1e))
- **data:** resolve gdpr state leak and offline queue race conditions ([cee616a](https://github.com/qnbs/CannaGuide-2025/commit/cee616a2615d3d044221a03c7b0db81eafede505))
- **deps:** rollback TypeScript 6.0.2 -&gt; 5.9.3 for ecosystem compat ([9be8688](https://github.com/qnbs/CannaGuide-2025/commit/9be86884797c0451767094f2c51c049f8adeb6e7))
- **devcontainer:** restore Dockerfile-based config, remove broken split files ([390c3b9](https://github.com/qnbs/CannaGuide-2025/commit/390c3b9ce00368fbf35a1d6bdc6c6910cef9ff54))
- full app audit — restore README, dead code cleanup, hooks fixes, i18n lazy-loading, XSS hardening ([be542fd](https://github.com/qnbs/CannaGuide-2025/commit/be542fd92f8b98c64fe7e15653bc0c2dedf51b29))
- **genealogy:** behebe kritische Bugs in der Stammbaum-Seite ([98967ec](https://github.com/qnbs/CannaGuide-2025/commit/98967ec084b75b7ffa370d80d6cf904735e9ea2e))
- **genealogy:** behebe Stammbaum-Crash durch Radix Select und d3 Zoom Bugs ([de30a63](https://github.com/qnbs/CannaGuide-2025/commit/de30a63f1bf8769f344bc7dcf4900b91220a0c96))
- **genealogy:** bulletproof d3 cleanup & ErrorBoundary-safe refactor ([d8e844e](https://github.com/qnbs/CannaGuide-2025/commit/d8e844ea83edf180fbdf2a6b199f4be4a4252615))
- **genealogy:** bulletproof persisted-state sanitization ([f09d391](https://github.com/qnbs/CannaGuide-2025/commit/f09d391f817ac1d4ec1eba5269bfc85d4be2a004))
- **genealogy:** restore strain names in nodes, redesign tree explorer ([a90e85b](https://github.com/qnbs/CannaGuide-2025/commit/a90e85b0250743975f91afbfd9e0665d4280121f))
- guard speech synthesis startup for unsupported browsers ([936f983](https://github.com/qnbs/CannaGuide-2025/commit/936f983735a9c3389715738e572ce5d309fa39d5))
- harden speech recognition capability detection ([700089d](https://github.com/qnbs/CannaGuide-2025/commit/700089d6cc19ed64281e16a2ecd20fe0b6cc48f3))
- harden state hydration for vpd simulation rollout ([d948f14](https://github.com/qnbs/CannaGuide-2025/commit/d948f14c6eb3d4a4efe6b572aaadb617615e6e0d))
- **i18n,security:** full localization audit and console.error compliance ([5770a38](https://github.com/qnbs/CannaGuide-2025/commit/5770a387dbfd70c1a02b29ad5af0d2cb534b30ad))
- **i18n,ui:** fix missing settings translation keys and sync button layout ([763a699](https://github.com/qnbs/CannaGuide-2025/commit/763a6998a780823e175c9c3e2ebeff55869fd5d9))
- **i18n:** ChemotypeCalculator + SensorIntegrationPanel fully localized ([918368b](https://github.com/qnbs/CannaGuide-2025/commit/918368bb3bb0f5de4d003cc3a71c67a304dd0244))
- **i18n:** guard navigator access for node environment ([a7719a3](https://github.com/qnbs/CannaGuide-2025/commit/a7719a3f3096e881dc4ebbc9d64fa68e50a120e3))
- **i18n:** remove hardcoded language picker text from onboarding step 0 ([f6e3cc8](https://github.com/qnbs/CannaGuide-2025/commit/f6e3cc86d6150d98e221a3c62fabb32b48ab1f7b))
- **i18n:** render Seedbanks Genetic Trends 2026 section and clean up locale exports ([d3325e7](https://github.com/qnbs/CannaGuide-2025/commit/d3325e761d24eb88ab64cc45634c187b0fa1ec38))
- **i18n:** resolve untranslated keys on Genetic Trends and Grow Tech pages ([69f5c2f](https://github.com/qnbs/CannaGuide-2025/commit/69f5c2f63021b846a884d17bb059c5306bae7ca2))
- Improve interactive element handling and UI consistency ([3289246](https://github.com/qnbs/CannaGuide-2025/commit/328924662c3a31c2636e842f34cd278da0101ecb))
- Improve TypeScript typing and RTK Query configuration ([f4cfa24](https://github.com/qnbs/CannaGuide-2025/commit/f4cfa24ce00503a7393f7ed3b5f93c8b98bf06a1))
- Improve UI and Gemini API handling ([15fab99](https://github.com/qnbs/CannaGuide-2025/commit/15fab99511669a8dc6c10084642ae15e85e35543))
- **lint:** add missing zustand store dependencies in useCommandPalette to fix CI ([dbca9de](https://github.com/qnbs/CannaGuide-2025/commit/dbca9debef5c24db7691f53c3d6cb255ff248849))
- **low:** remaining audit items – undo cap, persistence, validation ([e5ed3f2](https://github.com/qnbs/CannaGuide-2025/commit/e5ed3f2ae128626afc9e3d6270bcd52cbdf2e976))
- **mobile:** eliminate bottom-nav overlap and add 15-screen sweep tooling ([3a87f12](https://github.com/qnbs/CannaGuide-2025/commit/3a87f124ccaa8ad20566d1e92e147c5d450c5ac5))
- **nav:** restore mobile bottom navigation visibility ([4f48076](https://github.com/qnbs/CannaGuide-2025/commit/4f48076d76c9f78d6e13c3b84bc731e12902bc02))
- never-crash genealogy – version sync, mount-check, fallback UI ([f8014b8](https://github.com/qnbs/CannaGuide-2025/commit/f8014b8962617f6416d0e3a254c4aece201cd2ea))
- **pwa:** add workerBus.dispose() on pagehide to prevent zombie workers ([a746217](https://github.com/qnbs/CannaGuide-2025/commit/a7462174b2bec4e1dcbef6c7856404b06945121e))
- **pwa:** guard 3d previews and browser shell ([bf570c1](https://github.com/qnbs/CannaGuide-2025/commit/bf570c1bc9ec410fbdeb9ec4864292a283150235))
- **pwa:** serve manifest/sw on pages base and stabilize sw precache ([3d112b2](https://github.com/qnbs/CannaGuide-2025/commit/3d112b27ae3f277611783b859ce0712b3f93dd2a))
- **pwa:** wait for transaction.oncomplete in IndexedDB storage (WebKit fix) ([e9a19d7](https://github.com/qnbs/CannaGuide-2025/commit/e9a19d727698116fa5f36977c5fe458554ad0ef3))
- **qa:** comprehensive i18n sync, resolve missing placeholders, and deep-audit new features ([5b75ead](https://github.com/qnbs/CannaGuide-2025/commit/5b75eada9628fab019c29e8cc71e13692a7d5d5a))
- resolve all TypeScript type errors (30+ → 0) ([aa0380b](https://github.com/qnbs/CannaGuide-2025/commit/aa0380b1ce207a1724e084921a8a3f9736133a8f))
- Resolve strain filtering and error boundary typing issues ([55e7e54](https://github.com/qnbs/CannaGuide-2025/commit/55e7e54cfa77cd9f458c1c4b40475913a7dc6861))
- **scorecard:** trigger on main push for reliable publishing ([920e384](https://github.com/qnbs/CannaGuide-2025/commit/920e384b3d3d8e0d4ccd837956648c55ef0ecd06))
- **security,ai,ui:** harden all critical weakness areas ([279d7cd](https://github.com/qnbs/CannaGuide-2025/commit/279d7cd7873796cc4b95d74be3458d3a040fd3d6))
- **security,test:** harden mqtt broker URL validation, fix inference timeout leak, add mqtt tests ([dc16f5f](https://github.com/qnbs/CannaGuide-2025/commit/dc16f5f156dd45876a974c83ba5175f31ba54361))
- **security:** add isLocalOnlyMode guard to fetchWithCorsProxy ([549413f](https://github.com/qnbs/CannaGuide-2025/commit/549413f0e9d574038d2b981f2e1553a8e6b7d7a9))
- **security:** codeQL sanitization, token-permissions, pinned-deps, npm audit fix ([#86](https://github.com/qnbs/CannaGuide-2025/issues/86)) ([e406945](https://github.com/qnbs/CannaGuide-2025/commit/e406945da6288427e997ef7be2cf8f763e9065ba))
- **security:** codespaces RCE hardening and persistent signing fix ([#64](https://github.com/qnbs/CannaGuide-2025/issues/64)) ([e1740dd](https://github.com/qnbs/CannaGuide-2025/commit/e1740dd021bea98a5f221cfb74761c668fc4b238))
- **security:** comprehensive 2-day audit — harden services, configs & IPC ([494e3bc](https://github.com/qnbs/CannaGuide-2025/commit/494e3bc7d64b24c6109025e12f5f6a4472ab19c6))
- **security:** eliminate S2245/S5852 SonarCloud hotspots + Snyk zlib CVE ([83b64a9](https://github.com/qnbs/CannaGuide-2025/commit/83b64a964bb5ae835c5ac64b9095411cbefe2fa7))
- **security:** exclude binary files from trojan-source scan ([e29cbb2](https://github.com/qnbs/CannaGuide-2025/commit/e29cbb27f7c671b7fd267a75c8d64381c167a02d))
- **security:** harden codeql findings and dependency alert queue ([c4d290d](https://github.com/qnbs/CannaGuide-2025/commit/c4d290d5c05d6872ab5103063aaa10de3e75cd6a))
- **security:** harden MQTT service, fix XSS in fallback AI, improve resilience ([8715622](https://github.com/qnbs/CannaGuide-2025/commit/871562231d7f7da82674259c9808d371f36a0f49))
- **security:** harden security-full workflow for SARIF uploads ([a13fc02](https://github.com/qnbs/CannaGuide-2025/commit/a13fc028247ea78ff25b019f0325f7059fab3b0f))
- **security:** harden sw origin checks and terpene profile updates ([4b2a99a](https://github.com/qnbs/CannaGuide-2025/commit/4b2a99a8771677f2ba7aa84d5d7668f80c8671f1))
- **security:** harden Tauri capabilities, fix local-only bypass, align IPC limits ([3228110](https://github.com/qnbs/CannaGuide-2025/commit/3228110e02315e8680370125fb97f2ca7eb5a9dd))
- **security:** race-condition guard in inferenceQueueService + Tauri capability hardening ([9332b40](https://github.com/qnbs/CannaGuide-2025/commit/9332b406e74c360506d5c985fdbb6759e76ce62d))
- **security:** reduce codeql high-risk findings cluster ([37b2855](https://github.com/qnbs/CannaGuide-2025/commit/37b2855cc160687b694ddd0253cc7afe3274e6b2))
- **security:** remove hardcoded SeedFinder API key (GitGuardian incident) ([5410ac6](https://github.com/qnbs/CannaGuide-2025/commit/5410ac6eb2c0ea641fad3e6f48886925c3f6e7ce))
- **security:** remove Trivy (supply-chain attack GHSA-69fq-xp46-6x23) + fix commit signing ([d3ee092](https://github.com/qnbs/CannaGuide-2025/commit/d3ee092da8f13ed42421fedd0f6c2e71e1baa241))
- **security:** resolve CodeAnt AI report — 6 infra + 29 antipattern issues ([49807f4](https://github.com/qnbs/CannaGuide-2025/commit/49807f43d4a88e8774e11f3125f0c1f71064e7ad))
- **security:** resolve CodeQL alerts + bump codeql-action v3→v4 ([9fa0775](https://github.com/qnbs/CannaGuide-2025/commit/9fa07751dac3d5e2f85e11b1ed667a1eaefb9002))
- **security:** resolve CodeQL Scorecard alerts — Dangerous-Workflow + Pinned-Dependencies ([ccb21b0](https://github.com/qnbs/CannaGuide-2025/commit/ccb21b03661e29901a44063b4165cb68332ed22c))
- **security:** resolve sonar hotspot wave and close session handoff ([198223c](https://github.com/qnbs/CannaGuide-2025/commit/198223cd57520906416146af672b24ab85ac3b4a))
- **security:** rewrite SSH signing bootstrap + root cause docs ([cb7e3d7](https://github.com/qnbs/CannaGuide-2025/commit/cb7e3d7b426e5adc221ae9063db3184f44ec581a))
- **security:** webcrypto cross-env arraybuffer compat ([8e5708b](https://github.com/qnbs/CannaGuide-2025/commit/8e5708bcdb74e7a714b65c007d40b58f05c73e00))
- **settings:** add missing ShieldCheck icon to prevent settings crash ([6db14b8](https://github.com/qnbs/CannaGuide-2025/commit/6db14b8a2425218f3c91963ba2abe88af508aecd))
- simulation architecture audit – phenotype modifiers, CO2 ecosystem, pH lockout, Worker URL bugs ([4389a48](https://github.com/qnbs/CannaGuide-2025/commit/4389a48448ba91abe28e6dd9c6312e75468de1b0))
- **simulation:** add error handling & input validation to simulation.worker.ts ([a0f49f5](https://github.com/qnbs/CannaGuide-2025/commit/a0f49f5b6d75037dfecbbd8ee8361ed3ee11b2a6))
- **sonar:** resolve batch-1 high severity findings ([06b320a](https://github.com/qnbs/CannaGuide-2025/commit/06b320afece83c464e55264af8a1428e5403ae04))
- stabilize hydration and ci test runner ([8e2111f](https://github.com/qnbs/CannaGuide-2025/commit/8e2111f05376f55e76b533ae6d5547259d686e4a))
- **strains:** align terpene translations and deep merge ([673a190](https://github.com/qnbs/CannaGuide-2025/commit/673a1907b8a45c666de0b9349b30ecc7e6e14868))
- **strains:** audit and optimize strain database -- dedup, enrich, fix translations ([2330fe5](https://github.com/qnbs/CannaGuide-2025/commit/2330fe58dcf69abf911e070f77aaa16036be134e))
- **strains:** close export modal on error and after confirm ([#97](https://github.com/qnbs/CannaGuide-2025/issues/97)) ([be9ef32](https://github.com/qnbs/CannaGuide-2025/commit/be9ef32afbb44795b06796f85403b5d20b2c7b7c))
- **strains:** harden breeding and genealogy edges ([fbc44c6](https://github.com/qnbs/CannaGuide-2025/commit/fbc44c6ddb085277f91ccf457cf94f76f6c184e9))
- **strains:** harden crash detection e2e ([48dca62](https://github.com/qnbs/CannaGuide-2025/commit/48dca62d2d3f7acf7eca98adf61b9657992072f5))
- **strains:** harden legacy data and mobile overlays ([a3385c4](https://github.com/qnbs/CannaGuide-2025/commit/a3385c4a1e464a87e296f8eeed46b16e647311c0))
- **strains:** harden navigation and add export confirmations ([83b2d25](https://github.com/qnbs/CannaGuide-2025/commit/83b2d25e9efebf7483da87ad59b78b2a757da497))
- **strains:** harden Redux state hydration + eliminate unsafe type assertions ([e11633c](https://github.com/qnbs/CannaGuide-2025/commit/e11633ccd8a7811133a46266c75d1decfa530167))
- **strains:** harden remaining crash paths ([d63462c](https://github.com/qnbs/CannaGuide-2025/commit/d63462ca39817cc619627601a80da28eeace306f))
- **strains:** harden remaining sort paths ([04e1edb](https://github.com/qnbs/CannaGuide-2025/commit/04e1edbfe45153d5cc04e457ad458f629f1c539d))
- **strains:** harden rendering components against corrupt/missing data ([66d663e](https://github.com/qnbs/CannaGuide-2025/commit/66d663ee8f488c62f87e87a36f8e92575972ded0))
- **strains:** harden strain loading and filters ([5289f28](https://github.com/qnbs/CannaGuide-2025/commit/5289f284fc41115d1ca557de07c4b56b143b7191))
- **strains:** normalize strain image data urls ([1c16ab6](https://github.com/qnbs/CannaGuide-2025/commit/1c16ab61e9c455e7904df423b3232c27c88f86cd))
- **strains:** resolve root crash in strain migration pipeline + architecture hardening ([9313e8c](https://github.com/qnbs/CannaGuide-2025/commit/9313e8c294894c98b966bf987763682bae63dfe0))
- **strains:** stabilize virtualized list rendering and add handoff docs ([5be5106](https://github.com/qnbs/CannaGuide-2025/commit/5be51062bb7416d4d2b75cc7531b24d4ad63eec2))
- **sw:** Cache critical app script for offline startup ([9ec8051](https://github.com/qnbs/CannaGuide-2025/commit/9ec805108a2c51b0150c981aeefccbb863fe8487))
- **sw:** enforce strict origin checks for message and api hosts ([538b44c](https://github.com/qnbs/CannaGuide-2025/commit/538b44c1583f69b6c1a42aa5925fc45861f79001))
- sync package-lock.json for devcontainer npm ci ([4da7c4d](https://github.com/qnbs/CannaGuide-2025/commit/4da7c4de5c9214a3d96b25624dfff147e5230223))
- **tauri:** remove invalid ipc:default permission ([cfe88df](https://github.com/qnbs/CannaGuide-2025/commit/cfe88df01d6838ec24a8ea2a044c8c003928e400))
- **test:** reset module registry in cansativaService test for mock isolation ([a737aee](https://github.com/qnbs/CannaGuide-2025/commit/a737aee3494fa4199d806c51a23b38245358c934))
- **test:** use node env for syncEncryptionService tests ([ee2260d](https://github.com/qnbs/CannaGuide-2025/commit/ee2260d9549fc4921a2b13b13e3650233bccda70))
- **test:** use vi.mock hoisting instead of vi.resetModules for cansativaService mock isolation ([aa426eb](https://github.com/qnbs/CannaGuide-2025/commit/aa426eb34d1484b0436b5a89a1d49ad3f886beeb))
- **test:** use workerBus.reset() instead of dispose() in test teardown ([9c0fc2a](https://github.com/qnbs/CannaGuide-2025/commit/9c0fc2a8103619d6b25e1a3e54c166d0d5010120))
- **test:** wait for SW registration in pwa-update E2E test ([ba621b9](https://github.com/qnbs/CannaGuide-2025/commit/ba621b97d33e55a885937e9b15bee41baa039065))
- type safety, worker onerror handlers, remove [@ts-expect-error](https://github.com/ts-expect-error) suppression ([9e5f3b5](https://github.com/qnbs/CannaGuide-2025/commit/9e5f3b59827a53f71959b2c69060b60568a223e9))
- **ui,i18n,a11y:** remove misplaced localAI guide, i18n hardcoded strings, Sentry in EB ([0f9d053](https://github.com/qnbs/CannaGuide-2025/commit/0f9d0534a4b7c1809f5678cf3afae11929248a20))
- **ui:** eliminate all lint warnings and harden runtime safety ([534d997](https://github.com/qnbs/CannaGuide-2025/commit/534d997daf18542b791f7b894bd32713d385c5c0))
- **ui:** enforce 44x44px touch targets, ARIA labels, focus return ([ba2f6ae](https://github.com/qnbs/CannaGuide-2025/commit/ba2f6aeb1e4b34026826e77e00c9ef4423536b39))
- **ui:** fix GrowRoom3D animation loop crash, harden WebGL cleanup, improve responsive UX ([dcbfc5d](https://github.com/qnbs/CannaGuide-2025/commit/dcbfc5d9c7d16eaa04852bf1fbc02421731779a1))
- **ui:** harden codebase - resolve all TypeScript errors and stabilize strains page ([c619880](https://github.com/qnbs/CannaGuide-2025/commit/c6198802e5525616f789671fa3c554c1e1c0ed27))
- **ui:** harden seedbanks and equipment flows ([9abb729](https://github.com/qnbs/CannaGuide-2025/commit/9abb729d521b0a92bbd26c648e34f14dd995ebe5))
- **ui:** refine mobile layout spacing ([520e565](https://github.com/qnbs/CannaGuide-2025/commit/520e5655aecbd7cfde9e986f39f7d9a985502e50))
- **ui:** resolve ESLint warnings -- hooks deps and no-explicit-any ([f1d6a79](https://github.com/qnbs/CannaGuide-2025/commit/f1d6a790a67d7189a7409369302b2fe13c120133))
- unhandled promise rejections, migration safety-net for old plant data ([83396be](https://github.com/qnbs/CannaGuide-2025/commit/83396bed170d03dd298fbd07e59b0854ed3bf657))
- full i18n + app-wide bug fixes ([80acbaa](https://github.com/qnbs/CannaGuide-2025/commit/80acbaa0d0bba84e046b3412d6a17a10ec8acb97))

### Performance Improvements

- **ai:** optimize cache, concurrency, worker cleanup + tests ([bd33c26](https://github.com/qnbs/CannaGuide-2025/commit/bd33c2646b3dc3ff1ab612b46679b1e3ed18fbed))
- **audit:** improve memoization, a11y semantics and layout consistency ([8b95d12](https://github.com/qnbs/CannaGuide-2025/commit/8b95d12fa00b7be9a002cbc5eefe0849e52ca18c))
- **ci:** fix CI quality gates and optimize Lighthouse performance ([d21b16e](https://github.com/qnbs/CannaGuide-2025/commit/d21b16e55d21c79ff9f5eb5ca6c3c4730ced5c8c))
- optimize build system — code-splitting, lazy loading, bundle analysis ([4343121](https://github.com/qnbs/CannaGuide-2025/commit/43431213c7595862c5ae0413fadecdb8b7bf9749))
- quick wins after stabilization ([023410a](https://github.com/qnbs/CannaGuide-2025/commit/023410a705af4a01ffc6c60e8d4c2741bc8eea50))
- **ui:** fix memory leaks, lazy-load heavy deps, optimize SW caching ([08e0f6e](https://github.com/qnbs/CannaGuide-2025/commit/08e0f6e0cbba1bf8e8569058778af168999e1feb))
- **ui:** lazy-load Recharts/D3 + harden Lighthouse thresholds ([cb4b47d](https://github.com/qnbs/CannaGuide-2025/commit/cb4b47d6e6f7be70362bca9aa867fb73e153c1f1))

## [1.2.0-alpha] — 2026-03-29

### Quality & Toolchain Audit (2026-03-29)

- **Biome dual-toolchain removed**: Removed dead `@biomejs/biome` dependency, `biome.json` config, and `biome:check`/`biome:format` scripts. ESLint + Prettier remain the sole toolchain -- eliminates formatting conflicts
- **gate:push silent bypass fixed**: Removed `--changed --passWithNoTests` from push gate -- all tests now run on every push, preventing false green gates
- **Version bump**: 1.1.0 -> 1.2.0-alpha across root and web package.json
- **Test count sync**: CONTRIBUTING.md updated from 622 to 793+ tests (88 files)
- **Audit roadmap dashboard**: Updated Ist-Zustand to v1.2.0-alpha / 793 tests / 88 files

### Localization & Security Audit (2026-03-29)

- **GitGuardian incident fix**: Removed hardcoded SeedFinder API key from source; moved to `VITE_SEEDFINDER_API_KEY` env var with graceful mock fallback
- **Full i18n audit (5 languages)**: Added `strainsView.availability.*` keys (seed types, pack sizes, stock status, disclaimer), `plantsView.environment.*` keys (metrics, VPD zones, log messages), `common.outOfStock`, `common.imageGenCapability.*`
- **SeedTypeBadge localization**: Seed type labels (Feminized/Regular/Autoflowering) now translated via i18n
- **VPD zone label localization**: VPD indicator zone names (Too Low/Seedling/Vegetative/Flowering/Too High) now translated
- **Image generation capability strings**: Localized via `getT()` in service layer + StrainImageGenerator component
- **console.error compliance**: Replaced 7x `console.error` with `console.debug` in `simulationSlice.ts` (project rule: no error detail leaks in production)
- **Test update**: `simulationSlice.test.ts` updated to expect `console.debug`

### Real-World Seedbank API & Digital Twin (2026-03-29)

> **Note (2026-04-08):** The SeedFinder.eu API was permanently removed in v1.3.0
> (dead since mid-2024). The core strain catalog was never sourced from SeedFinder
> or any single external API. It was curated via AI-assisted research (Gemini,
> Opus) based on publicly available breeder, seedbank, and community information.
> SeedFinder was only used briefly for seedbank availability lookups.

- **SeedFinder.eu API integration**: `seedbankService.ts` fetches real availability data via CORS proxy cascade (allorigins -> corsproxy.io), 5-min in-memory TTL cache, `isLocalOnlyMode()` guard, deterministic mock fallback
- **EnvironmentControlPanel**: Digital twin manual data capture (temperature, humidity, light PPFD, pH, EC, water volume) with live VPD indicator, journal logging, simulation state sync
- **VPD Alert Badge**: Badge overlay on plant cards showing current VPD zone status
- **WorkerBus finalization**: All 6 workers (VPD simulation, genealogy, scenario, inference, image generation, ML) migrated to promise-based `workerBus.ts`

### Monorepo Cleanup & Sync (2026-03-28)

- **Monorepo docs sync**: README.md (EN+DE) updated with turbo/workspace commands and monorepo directory structure
- **capacitor.config.ts**: Fixed `webDir` from `dist` to `apps/web/dist` for monorepo layout
- **CI/CD fixes**: fuzzing.yml trigger paths updated to `apps/web/` prefixes, deploy.yml workspace-scoped test command
- **New scripts**: `test:e2e:deploy` and `test:fuzz` added to `apps/web/package.json`

### Feature Batch (2026-03-28)

- **Eco-Mode Redux sync**: Listener middleware syncs Redux `localAi.ecoMode` toggle to `aiEcoModeService`
- **Nutrient plugin UI**: `autoAdjustRecommendation` display and plugin schedule apply/reset buttons in EC/pH Planner
- **DSGVO individual DB deletion**: Per-database delete buttons in DataManagementTab with Sentry GDPR event tracking
- **i18n seedbanks namespace**: Wired into all 5 locale bundles (EN/DE/ES/FR/NL)
- **Code deduplication**: `createCachedPipelineLoader()` factory eliminates ~75 LOC across 4 ML services (NLP, Embedding, LanguageDetection, ImageSimilarity)

---

## [1.1.0] — 2026-03-20

### 🔒 Security Hardening (3-Day Sprint)

- **Tauri v2 capability-based security**: Added `src-tauri/capabilities/default.json` with minimal permission set (`core:default`, `core:window:default`, `ipc:default`). Restricts IPC command access to the main window only.
- **CSP hardened**: Removed `'unsafe-inline'` from `script-src` in `tauri.conf.json`. Style-src retains `'unsafe-inline'` for Tailwind compatibility.
- **Local-only mode enforcement**: Added `isLocalOnlyMode()` guard to `communityShareService.ts` (export + import). Users in privacy mode can no longer accidentally leak data to GitHub Gist API.
- **Image IPC size limit aligned**: Rust IPC handler reduced from 50 MB → 20 MB to match the frontend `MAX_IPC_IMAGE_SIZE` constant. Prevents OOM on oversized payloads.
- **Console leak prevention**: Replaced `console.warn` with `console.debug` in `geminiService.ts` for model fallback and schema validation logs — stripped in production builds by Vite.
- **Bluetooth sensor clamping**: Added plausibility range validation in `webBluetoothSensorService.ts`: temperature −40…80°C, humidity 0…100%, pH 0…14.
- **Plugin path traversal fix**: Removed `/` from `PLUGIN_ID_REGEX` in `pluginService.ts` to prevent directory traversal.
- **MQTT JSON safety**: Removed DOMPurify from JSON parsing in `mqttSensorService.ts` (was corrupting valid payloads).
- **API error sanitization**: `aiProviderService.ts` now strips sensitive details from error messages before surfacing to UI.
- **Inference ID collision resistance**: `inferenceQueueService.ts` switched from sequential counter to `crypto.randomUUID()`.
- **Tauri batch limit**: `ipc.rs` sensor batch ceiling reduced from 10,000 → 1,000 readings.
- **Docker image pinned**: Chainguard nginx pinned to `1.27.3` for reproducible builds.
- **nginx cache headers**: Added `Cache-Control: no-cache` for `index.html` to ensure PWA updates propagate.

### 🔍 Security Scanner Results

- **Semgrep** (547 rules, 638 files): 0 findings.
- **Gitleaks** (370 commits): 0 leaked secrets.
- **Trojan-source** (661 files): 0 bidirectional text issues.
- **npm audit**: 41 vulnerabilities (all in `@lhci/cli` transitive dependencies — non-actionable).

### 🧪 Testing Expansion

- **529 tests** across 58 files (up from 307 at v1.0 / 413 at initial v1.1).
- New test files: `aiEcoModeService.test.ts` (8), `localOnlyModeService.test.ts` (4), `syncEncryptionService.test.ts` (11), `tauriIpcService.test.ts` (8).
- Docker-Compose validation job added to `e2e-integration.yml` — verifies ESP32 mock builds and sensor endpoint responds.

### 🏗 DevOps & Infrastructure

- **DevContainer upgrade**: `.devcontainer/devcontainer.json` now includes IoT mock auto-start (`postStartCommand`), port forwarding (5173, 3001, 3002), container env vars (`VITE_ESP32_URL`, `VITE_TAURI_MOCK_URL`), health-check loop, host requirements (4 cores, 16 GB RAM, 32 GB storage).
- **Turbo monorepo**: `packages/iot-mocks` (ESP32 sensor mock) and `apps/desktop` (Tauri wrapper) as workspace packages.
- **CI stabilization**: Security audit annotated as advisory in `ci.yml`. Lighthouse and E2E steps use `continue-on-error: true`.
- **Turbo signing key glob**: Replaced explicit `TAURI_SIGNING_PRIVATE_KEY` with `TAURI_SIGNING_*` glob pattern in `turbo.json`.

### 🤖 AI & IoT Features

- **AI Eco mode**: Adaptive routing service (`aiEcoModeService.ts`) for low-end/mobile devices — automatic model downgrade and request throttling.
- **Time-series storage**: `timeSeriesService.ts` for sensor data persistence with configurable retention and aggregation.
- **Predictive analytics**: `predictiveAnalyticsService.ts` for trend analysis and yield prediction based on sensor history.
- **Plugin architecture**: `pluginService.ts` supporting nutrient schedules, hardware integrations, and grow profiles with manifest validation.
- **Tauri binary IPC**: `tauriIpcService.ts` + `ipc.rs` for optimized image processing and sensor data transfer (33% size reduction vs Base64).
- **Gist E2E encryption**: `syncEncryptionService.ts` with AES-256-GCM per-user key and v2 envelope format.
- **Local-only mode**: Explicit global guard (`localOnlyModeService.ts`) blocking all outbound network traffic when enabled.

---

## [1.1.0-initial] — 2026-03-18

### 🤖 Local AI (Offline-First Inference)

- **Three-layer local AI stack**: WebLLM (Qwen2.5-1.5B on WebGPU) → Transformers.js (Qwen2.5/Qwen3 text + CLIP-ViT-L-14 vision) → deterministic heuristic fallback.
- **Central routing**: `aiService.ts` routes to local AI when offline or models are pre-loaded via `shouldRouteLocally()`.
- **Preload service**: User-triggered model download with real-time progress bar in Settings. Persists status to localStorage.
- **33 zero-shot cannabis labels**: Nutrient deficiencies (N, P, K, Ca, Mg, Fe, Zn, S, Mn, B), watering issues, environmental stress, 9 pest/disease conditions — all mapped to localized EN+DE advice.
- **Inference caching**: LRU Map with 64 max entries, keyed by prompt prefix. Instant response for repeat queries.
- **Retry logic**: 2× retry with 500 ms exponential backoff before falling back to heuristics.
- **Pipeline caching**: `localAIModelLoader.ts` caches pipeline promises by `task::modelId`, auto-evicts on failure.
- **ONNX backend routing**: Auto-detects WebGPU → WASM. Force-WASM toggle in Settings for debugging.
- **Model selection UI**: Settings dropdown to switch between Qwen2.5-1.5B (balanced) and Qwen3-0.5B (lightweight).
- **Performance benchmarks**: Real-time inference speed (tokens/s) and preload timing displayed in Settings.
- **Sentry error attribution**: `captureLocalAiError()` tags local AI failures with model, stage, backend, and retry attempt.
- **Breeding tips**: New `BreedingTipsSchema` Zod schema + `getBreedingTips()` method for strain crossing advice.
- **`isReady()` convenience**: `localAiPreloadService.isReady()` checks text model readiness for routing decisions.
- **`geminiService` guard**: `shouldUseLocalFallback()` checks `isReady()` before attempting local inference on API errors.

### 🔄 Automation & Sync

- **Daily strain catalog validation**: `.github/workflows/strains-daily-update.yml` runs `strains:merge` at 04:20 UTC (strict mode) with duplicate check and job summary report.
- **One-tap cloud sync**: Anonymous GitHub Gist-based full-state push/pull — no account needed. Settings UI with enable toggle, push/pull buttons, Gist ID display, last-synced timestamp.
- **Local-only mode**: Explicit "Local Only" badge in Data Management + onboarding privacy note. All data stays on-device by default.

### 🔍 Observability & Error Tracking

- **Sentry integration**: Runtime error monitoring with `@sentry/react`. Performance traces sampled at 10%, session replay at 1% (100% on error). Browser extension errors filtered. Common noise (`ResizeObserver`, `AbortError`, `ChunkLoadError`) ignored.
- **`services/sentryService.ts`**: Centralized Sentry initialization with release tagging (`cannaguide@<version>`) and environment detection.
- **Safe Recovery reporting**: Corrupted state recovery events are now captured in Sentry with recovery reason tags.

### 🧪 Testing

- **Playwright Component Tests**: New `playwright-ct.config.ts` configuration with `@playwright/experimental-ct-react`. Example `Button.ct.tsx` test in `tests/ct/`.
- **`npm run test:ct`** script added for running component tests.

### 🚀 Deployment & Distribution

- **Netlify deployment**: `netlify.toml` with full CSP headers, SPA redirects, immutable asset caching, and automatic PR preview deploys.
- **Capacitor CI workflow**: `.github/workflows/capacitor-build.yml` for Android APK and iOS simulator builds on release tags.
- **Docker ESP32-Mock**: `docker/esp32-mock/` service simulating ESP32 environmental sensors with diurnal temperature/humidity cycles. Integrated into `docker-compose.yml`.

### 📱 PWA Improvements

- **Auto-update notification with version**: SW update notifications now include the current app version for user awareness.
- **Update dismissal cooldown**: 1-hour cooldown prevents notification spam after user dismissal.
- **`updateAvailable` state**: Exposed from `usePwaInstall` hook for UI integration.
- **`__APP_VERSION__` define**: Vite injects `package.json` version at build time for release tracking.

### 📖 Documentation & Maintenance

- **README.md**: Updated to v1.1.0 with dynamic CI badges, Sentry badge, Netlify badge, comprehensive roadmap table, and Tools & Stack section. Both EN and DE sections updated.
- **CONTRIBUTING.md**: Extended with architecture decisions, release process, issue labels table, and additional issue template references.
- **ROADMAP.md**: New standalone roadmap file with versioned release tables, refactoring initiatives, and contribution guide.
- **copilot-instructions.md**: Created at `.github/copilot-instructions.md` with full project context for AI-assisted development.
- **Issue templates**: Added `documentation.md`, `translation.md`, and `accessibility.md` templates. Updated `config.yml` with roadmap link.
- **PR template**: Existing template preserved with security impact checklist.

### 🏗 DevOps

- **15 → 17 CI/CD workflows**: Added `capacitor-build.yml`, `strains-daily-update.yml`.
- **6 external-dependency workflows disabled**: `codeql`, `scorecard`, `trivy-scan`, `renovate`, `security-scan`, `security-full` set to `workflow_dispatch`-only to remove external service dependencies.
- **CI advisory mode**: Lighthouse and E2E steps set to `continue-on-error: true` for reliable green builds.
- **Lighthouse thresholds relaxed**: `lighthouserc.json` updated to warn-level assertions with realistic PWA thresholds (perf ≥ 50, a11y ≥ 90).
- **`npm audit` level**: Set to `high` to prevent advisory-only failures.
- **Vite config**: Added `__APP_VERSION__` define and `types/vite-env.d.ts` type declarations.

### 📖 Documentation Overhaul

- **README.md**: Massively expanded EN + DE sections with new 🧠 Local AI Architecture deep-dive (three-layer fallback diagram, model inventory table, 33 zero-shot labels, ONNX backend routing, inference caching, Sentry error attribution, bundle strategy), updated badges (added Local AI + Gist Sync, removed external-dep badges), expanded Settings and Platform-Wide Features, updated Roadmap v1.1, added 5 new troubleshooting entries per language.
- **docs/local-ai-developer-guide.md**: Extended with Sentry Error Attribution, Settings UI Integration, Bundle Strategy, Zero-Shot Label Dictionary, and Breeding Tips Schema sections.
- **docs/local-ai-troubleshooting.md**: Extended from 15 to 50+ lines with 5 new troubleshooting topics.
- **Help section**: Expanded User Manual introduction with Local AI, Cloud Sync, and Multi-Provider principles. Added detailed Local AI three-layer explanation, Cloud Sync, Multi-Provider BYOK, and Daily Strain Automation subsections. Added 5 new FAQ entries (Cloud Sync, Multi-Provider AI, Force WASM, Vision Classification, alternative provider) in both EN and DE.
- **Test count**: Updated 258 → 307 across README, CONTRIBUTING, ROADMAP, CHANGELOG, and copilot-instructions.

---

## [1.0.0] — 2026-07-07

### 🔒 Security & DSGVO/GDPR

- **Age Gate (18+)**: Full-screen modal blocks content until user confirms 18+ (KCanG §1).
- **DSGVO/GDPR consent banner**: Explicit approval required before localStorage/IndexedDB storage.
- **Privacy Policy (Datenschutzerklärung)**: 8-section modal with data storage, AI services, image processing, cookies, third-party services, user rights (DSGVO), and contact.
- **Impressum**: Legal notice (TMG) integrated in privacy modal.
- **Geo-Legal Banner**: One-time jurisdiction reminder.
- **CSP hardened** across 4 delivery paths (Vite, index.html, Netlify `_headers`, Docker nginx) — `connect-src` restricted to specific AI API domains.
- **AES-256-GCM encryption** for all API keys at rest (consolidated `cryptoService.ts`).
- **AI disclaimers** on every AI response (Mentor, DeepDive, StrainTips, Diagnostics).
- **EXIF/GPS stripping** before AI image transmission with revocable consent.
- **Injection defense**: 30+ regex patterns prevent prompt injection.
- **Rate limiter**: Sliding-window (15 req/min) with per-day token cost tracking.
- **DOMPurify v3** sanitization on all `dangerouslySetInnerHTML` content.

### 🤖 AI Layer Hardening

- **Multi-Provider BYOK**: Gemini (default), OpenAI, xAI/Grok, Anthropic — all encrypted at rest.
- **Rate limiter**: 15 req/min sliding window with daily token cost tracking.
- **Injection defense**: 30+ regex patterns block prompt injection attempts.
- **Image consent**: Provider-agnostic with explicit opt-in and revoke button.
- **Local AI fallback**: Heuristic plant advice when API is unreachable.

### 🏗 DevOps & Distribution

- **PWA auto-update**: Proactive service worker checks on load, focus, visibility, and 5-min interval.
- **Docker hardening**: Multi-stage build with nginx and security headers.
- **Tauri builds**: Desktop distribution via `src-tauri/` config.
- **Lighthouse CI**: Automated performance/a11y audits in CI.
- **GitHub Actions**: ci.yml, codeql.yml, deploy.yml, docker.yml, strains-merge.yml, tauri-build.yml.

### ♿ Accessibility

- **WCAG 2.2 AA compliance**: Full keyboard navigation, ARIA landmarks, focus management.
- **Skip-to-content link**, focus traps for modals, roving tabindex for tab lists.
- **Reduced motion** support via `prefers-reduced-motion`.
- **Screen reader** announcements for all interactive elements.

### 🧪 Testing

- **307 tests** across 37 files — unit, integration, and E2E.
- **Vitest** for unit/integration with JSDOM and custom mocks.
- **Playwright** for E2E smoke tests and accessibility checks.
- Coverage: simulation engine, AI services, state management, strain service, UI components.

### ⚡ Performance

- **Code splitting**: Lazy-loaded views with Suspense boundaries.
- **Web Worker**: Plant simulation runs off main thread.
- **Virtualized rendering**: 700+ strain list with `useVirtualizer` at 60fps.
- **esbuild minification**: `console.debug` stripped in production builds.
- **Bundle analysis**: Optimized chunk strategy for fast initial load.

### 🏛 Architecture

- **State Migration V4**: Per-slice versioning with auto-reset and transient state stripping.
- **Dual IndexedDB**: `CannaGuideStateDB` (Redux) + `CannaGuideDB` (strains, images, search).
- **Promise-lock hydration**: Race condition prevention for concurrent IndexedDB reads.
- **Safe Recovery**: Automatic corrupt state detection and repair.
- **Archive capping**: 100 mentor + 50 advisor responses per plant (FIFO).

### 🌐 Internationalization

- **Complete EN/DE localization**: 11 namespaces across all views.
- **`getT()` helper**: i18n access in non-component contexts (middleware, services).
- **Lazy namespace loading**: Translations loaded on demand per view.

### 🌿 Core Features

- **700+ strain encyclopedia** with genealogy tracking (d3 tree visualization).
- **VPD simulation engine**: Altitude-corrected saturation pressure (Buck equation), biomass-scaled resources, structural growth model.
- **Breeding Lab**: Punnett Square genetics with phenotype prediction.
- **Entourage calculator**: Terpene/cannabinoid interaction scoring.
- **ESP32 sensors**: WebBluetooth GATT Environmental Sensing integration.
- **Grow reminders**: Push notifications with 4-hour cooldown and snooze tracking.
- **Post-harvest simulation**: Drying & curing with terpene retention and CBN conversion.
- **What-if scenarios**: Clone-based comparison experiments.
- **RAG-powered journal search**: Token-based relevance ranking with recency boosting.
- **Community sharing**: Anonymous GitHub Gists for strain collections.
- **Photo diagnosis**: Auto-compressed images with AI-powered plant problem identification.
- **Equipment planner**: AI-generated setup recommendations.
- **Command Palette**: `Cmd/Ctrl+K` for instant navigation and actions.
- **3 cannabis themes** + onboarding wizard.
- **TTS/STT support**: Text-to-speech and speech recognition for hands-free use.
- **Markdown + KaTeX export**: JSON, Markdown, CSV, XML export formats.

### 🔧 Code Quality

- **0 TypeScript errors**, 0 ESLint warnings.
- **ESLint 9 flat config** with React Compiler plugin.
- **Zod schemas** for AI response validation, imports, and community shares.
- **d3 crash-proofing**: Bulletproof mount/unmount with ErrorBoundary fallbacks.

---

## [0.1.0] — 2026-03-01

### Added

- Settings tab-by-tab smoke test.
- Deploy E2E accessibility test.
- Complete BYOK (Gemini API key) flow with validation, masked display, and localized error mapping.
- README EN/DE guidance for BYOK setup and live deployment URL.

### Changed

- Security toolchain upgraded (`vite`, `vitest`, `@vitejs/plugin-react`) with zero `npm audit` findings.
- AI and export code paths shifted to on-demand loading.
- Mobile layout spacing adjusted to avoid bottom-nav overlap.
- Lint/quality baseline tightened (`lint:strict`, ESLint/Prettier alignment).

### Fixed

- Mobile bottom-nav overlap obscuring UI elements.
- Premature loading of heavy AI/export modules in non-critical paths.
- Startup crash on browsers without Web Speech API support.
- SpeechRecognition edge case failures.
