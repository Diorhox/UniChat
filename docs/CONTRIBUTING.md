# Contributing

## Stack rules
Only **HTML, CSS, JavaScript and jQuery 3**. No frameworks, TypeScript, npm packages, UI kits, jQuery plugins or build tools. No ES modules (`import/export`).

## Ownership (do not edit files you do not own)
| Area | Owner |
|---|---|
| `assets/css/{tokens,base,components,shell}.css`, everything in `assets/js/core/`, `assets/js/i18n/*/core.js`, `data/users.js`, `data/faculties.js` | **Dev 1**. Need a new shared component or helper? Ask Dev 1 (describe the HTML/behaviour you need). |
| Your module's `pages/<module>/`, `features/<module>/`, `css/pages/<module>.css`, `i18n/{en,sq}/<module>.js`, `data/<your entities>.js` | the module's developer |
| `services/notify.js` | Dev 5 · `services/audit.js`, `services/bookmarks.js` | Dev 3 · `services/ics.js` | Dev 4 |

Never copy a shared component into your module. Never touch `localStorage` directly. Never compare roles inline: use `UC.auth.can()`.

## Coding rules
- **HTML:** semantic elements, one `<h1>` per page, labels on every input, `alt` on images, no inline `style` except dynamic values, no inline `on…=` handlers.
- **CSS:** BEM names prefixed with the module (`.chat-list__item--active`), colors/radii/spacing only from `tokens.css` variables, mobile-first, no `!important`, no ids for styling.
- **JS:** classic scripts in an IIFE with `'use strict'`; code goes inside `UC.ready()`; delegated events on `#page-content`; `js-`/`data-action` hooks; ALWAYS escape data with `UC.util.esc()` when building HTML strings.
- **Text:** no hardcoded user-facing strings. Add keys as `module.screen.element` to `i18n/en/<module>.js` AND `i18n/sq/<module>.js`.
- **State:** tabs, filters and search live in the URL (`UC.util.qs`).
- **Accessibility:** keyboard reachable, visible focus, color never the only signal, `aria-live` for async messages (the toast helper does this).

## Definition of Done (copy into every PR)
- [ ] Matches the Figma frame and its yellow developer note
- [ ] Works at 360 px, 768 px and 1440 px
- [ ] Light and dark theme
- [ ] English and Albanian strings
- [ ] Loading, empty and error states
- [ ] Works for every role in `data-roles` (use the dev panel's "View as")
- [ ] Keyboard accessible
- [ ] No console errors, no unescaped data in HTML strings

## Git
- Branch per screen: `feature/<module>-<screen>` (e.g. `feature/chat-group-thread`). Branch from `main`.
- Small PRs (one screen or one feature), screenshots of light + dark + mobile, one reviewer from another module.
- Commit messages: `chat: add group thread layout`.
- Merge `main` into your branch often, especially when Dev 1 ships core changes.

## Adding a page
1. Copy `docs/page-template.html` to `pages/<module>/<screen>.html`.
2. Fill in the title, `data-page`, `data-nav`, `data-roles`, the module CSS link and the loader attributes.
3. Create `assets/js/features/<module>/<screen>.js` from the pattern in `architecture.md`.
4. If the page replaces a placeholder (`data-stub`), delete the `data-stub*` attributes.
