---
name: pr-fertig-machen
description: Änderungen prüfen und als Pull Request fertig machen. Verwenden, bevor ein PR geöffnet oder nach main gemergt wird.
---

# PR fertig machen

1. **Checks lokal**, alle grün:
   ```bash
   npx tsc --noEmit
   npx expo lint
   npm test
   npm run deadcode
   cd android && ./gradlew :app:testDebugUnitTest   # wenn Kotlin geändert wurde und ein Android SDK da ist
   ```
2. **Umfang:** ein Thema pro PR. Refactoring und Verhaltensänderung nie zusammen.
   Neue reine Hilfsfunktion (`*Math.ts`, `*Logic.ts`) hat einen Test in `src/__tests__/`.
3. **Doku:** Ändert sich etwas für Nutzer, `docs/` anpassen (wird ins Wiki gespiegelt).
   Neue Grundsatzentscheidung in `docs/Entscheidungen.md` eintragen.
   Merkt man die Änderung in der App, einen Eintrag in `src/whatsNew/notes.ts` anhängen
   (nächste `id`, 1 bis 3 kurze Stichpunkte), sonst fehlt sie in der Neuigkeiten-Notiz nach dem Update.
4. **Release bedenken:** Jeder Merge nach `main` mit Änderungen in `src/`, `android/`, `App.tsx`, `package.json` …
   baut sofort ein öffentliches Release. Nur mergen, wenn die PR-Checks grün sind.
5. **PR-Text** auf Deutsch: was sich für Nutzer ändert, was nur intern ist, was nicht auf dem Gerät getestet wurde.
