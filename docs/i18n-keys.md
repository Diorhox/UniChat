# Translation keys
- Pattern: `module.screen.element`, lowercase camelCase segments: `chat.hub.newChat`, `auth.login.submit`, `academics.timetable.empty`.
- Words used everywhere live in `common.*` (core): `common.save`, `common.cancel`, `common.retry`. Reuse them, do not duplicate.
- Register keys in **both** `assets/js/i18n/en/<module>.js` and `assets/js/i18n/sq/<module>.js` with the same structure.
- Variables use `{name}`: `"Hello {name}"` → `UC.i18n.t('x', {name: 'Arta'})`.
- In HTML use `data-i18n`, `data-i18n-placeholder`, `data-i18n-title`, `data-i18n-aria-label`. After injecting HTML from JS call `UC.ui.render(...)` (it applies translations) or `UC.i18n.apply(container)`.
- Missing keys are logged in the console as `[i18n] missing key: …` while `UC.config.devtools` is true. Fix them before opening a PR.
- Albanian: write real Albanian (not machine copy-paste). Ask a teammate to review long texts.
