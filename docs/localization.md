# Web and Android localization

Both clients use the German source strings and the same catalog in `frontend/src/api/languages.ts` and `catalog.ts`. Translation columns follow the selector order (en, ru, it, fr, es, pt). Language selection persists locally per browser or Android installation. It is independent of the legacy server language preference. No migration is required.

Keep API codes, form values and user content in their original form. Translate display labels and known messages at render time. Numeric templates use {0} and {1}. Unknown messages remain unchanged. No translation service receives user data. The additional strings were prepared with offline machine translation and manual corrections. Native speaker review and professional exercise review remain open.

Run `npm test` and `npm run build` in frontend. With Microsoft Edge installed run `node tests/languages-ui.mjs` there. It serves the local build and intercepts API calls. It checks four widths on home and progress, plus narrow login, registration and exercise views for each locale. In mobile run `npm run typecheck`, `npm run lint`, `npm test` and `npx expo export --platform android`. Test a new build on a physical Android device before distribution.
