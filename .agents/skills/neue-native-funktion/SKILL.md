---
name: neue-native-funktion
description: Neue Kotlin-Funktion für die React-Native-App anlegen und typisiert in TypeScript verfügbar machen. Verwenden, wenn JS etwas Natives braucht (Datei, Bild, Pack, System-API).
---

# Neue Native-Funktion

Eine Native-Funktion braucht immer **drei Stellen**. Fehlt eine, merkt man es erst zur Laufzeit auf dem Handy.

1. **Kotlin:** `@ReactMethod` im passenden Modul unter `android/app/src/main/java/com/frieb/wasticker/`
   (`android/…/bridge/WaStickerModule.kt` bzw. das Themen-Modul, falls es eins gibt, z. B. `PackBackupModule.kt`).
   - Lange Arbeit nie auf dem UI-Thread: so wie die Nachbarn im Modul auf den Hintergrund-Executor wechseln.
   - Ergebnis über `Promise` (`resolve` / `reject(code, message)`), Codes in GROSSBUCHSTABEN wie die vorhandenen.
   - Die eigentliche Logik als reine Funktion ohne `Context` in eine eigene Datei, damit sie per JUnit testbar ist
     (`android/app/src/test/java/com/frieb/wasticker/<Name>Test.kt`).
2. **Typen:** gemeinsame Ein- und Ausgabetypen in `src/types.ts` (kein `any`).
3. **Bridge:** Signatur in `src/native/bridge/nativeModule.ts`, Wrapper im passenden `src/native/bridge/*Bridge.ts` (bzw. der Themen-Datei unter
   `src/native/`). Komponenten rufen nur diese Bridge auf, nie `NativeModules` direkt.

Danach:
- Aufrufer in einem `use…`-Hook, nicht direkt in einer präsentationalen Komponente.
- Außerhalb von Android werfen Bridge-Aufrufe: im Hook bewusst abfangen.
- `npx tsc --noEmit`, `npx expo lint`, `npm test` und, wenn möglich, `cd android && ./gradlew :app:testDebugUnitTest`.
