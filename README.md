# UniChat

Student platform for the University of Prishtina: official announcements, community feed, chat, academics and campus life.
**Frontend only.** Plain HTML, CSS, JavaScript and jQuery. No frameworks, no build step, no backend (all data is mocked in `localStorage`).

Design: https://www.figma.com/design/zC8Fagh9xL2QpazdMOS1oP (every screen has a yellow developer note under it).

## Run it (WebStorm / IntelliJ IDEA Ultimate / any static server)
1. WebStorm: *File → Open…* and choose the `UniChat` folder.
2. In the Project view right-click `index.html` → *Open in → Browser → Chrome* (or hover over the file in the editor and click the browser icon). WebStorm serves the project from its built-in web server (e.g. `http://localhost:63342/UniChat/index.html`).
   Do **not** open the file by double-clicking in Explorer (`file://`): localStorage and some browser features behave differently there.
3. Alternative for any editor: run `python -m http.server 5500` inside the folder and open `http://localhost:5500`.
4. Log in with a demo account (password **demo1234**), or use the "Demo accounts" box on the login page:

| Role | Email |
|---|---|
| Student | arta.krasniqi@student.uni-pr.edu |
| Professor | v.kastrati@uni-pr.edu |
| Staff | secretariat.fiek@uni-pr.edu |
| Council | council.fiek@student.uni-pr.edu |
| Admin | moderation@uni-pr.edu |

The round button at the bottom-left opens the **developer tools**: "View as" role, language, theme, API latency, forced errors, offline mode, reset data.
Open `pages/system/components.html` for a live **component gallery** with copy-paste usage.

## Team
| Dev | Module | Folders (pages / js / css) |
|---|---|---|
| 1 | Foundation, auth, profile, settings, help, system | `core/`, `auth`, `profile`, `settings`, `help`, `system` |
| 2 | Chat & groups | `chat` |
| 3 | Feed, announcements, admin | `feed`, `announcements`, `admin` |
| 4 | Academics | `academics` |
| 5 | Campus, notifications, search | `campus`, `notifications`, `search` |

Read **docs/CONTRIBUTING.md** (rules) and **docs/architecture.md** (how a page works) before your first PR.

## Folder map
```
index.html                 redirects to login or home
pages/<module>/<screen>.html   one file per screen, ALWAYS two folders deep
assets/css/                tokens, base, components, shell (Dev 1) + pages/<module>.css
assets/js/core/            app, utils, store, i18n, api, auth, icons, ui, shell, devtools, loader (Dev 1 only)
assets/js/i18n/{en,sq}/    translations, one file per module
assets/js/data/            seed (mock) data, one file per entity
assets/js/services/        notify (Dev 5), audit + bookmarks (Dev 3), ics (Dev 4)
assets/js/features/<module>/<screen>.js   page scripts
docs/                      CONTRIBUTING, architecture, data models, i18n keys, page template
```
