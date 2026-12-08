<div align="center">

<img src="./assets/logo.svg" width="96" height="96" alt="Antigravity RU Logo" />

# Antigravity RU

**Локальный русификатор, живые оптические фоны, темы и Секрет-щит для Google Antigravity 2.0**

Нейро-матрица · Призма-матрица и 5 тем · Токенометр промпта · Шторка приватности (`Alt+Shift+H`) · Щит команд ИИ · Dev-русский · Секрет-щит

[**Быстрый старт**](#-быстрый-старт-в-1-команду) · [**Возможности**](#-все-возможности) · [**Горячие клавиши**](#-горячие-клавиши) · [**Безопасность**](#-принципы-безопасности) · [**Changelog**](./CHANGELOG.md) · [**Релизы**](https://github.com/Lasckuer/antigravity-ru/releases)

[![Mentioned in Awesome Antigravity Plugins](https://img.shields.io/badge/Awesome-Antigravity%20Plugins-6366f1?style=flat-square&logo=google&logoColor=white)](https://github.com/biTQ-m/awesome-antigravity-plugins)
[![Release](https://img.shields.io/github/v/release/Lasckuer/antigravity-ru?style=flat-square&color=1a73e8)](https://github.com/Lasckuer/antigravity-ru/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/Lasckuer/antigravity-ru/ci.yml?style=flat-square&label=tests)](https://github.com/Lasckuer/antigravity-ru/actions/workflows/ci.yml)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-1e293b?style=flat-square)](#-быстрый-старт-в-1-команду)
[![Zero Telemetry](https://img.shields.io/badge/telemetry-0%20%7C%20ports%200-16a34a?style=flat-square)](#-принципы-безопасности)
[![License: MIT](https://img.shields.io/badge/license-MIT-green?style=flat-square)](./LICENSE)

<br />

<img src="./assets/demo-hero.webp" width="100%" alt="Демо Antigravity RU — Призма-матрица, стеклянная панель, Жидкая призма, Светлячки, Созвездия и Секрет-щит" />

<sub><i>Живой ролик записан напрямую из бандла Antigravity RU: <b>Призма-матрица</b> с волнами при клике · темы и <b>Жидкая призма</b> · <b>Светлячки</b> и <b>Созвездия</b> · <b>Призма поля ввода</b> · <b>Секрет-щит</b>.</i></sub>

</div>

---

## 🔥 Почему Antigravity RU

| 🧑‍💻 Пресет «Dev-русский» | 🛡 Секрет-щит (Secret Guard) | 🔒 Параноидальная безопасность |
| :--- | :--- | :--- |
| Переводит интерфейс и меню на живой русский, но **оставляет привычные термины** (`Commit`, `Push`, `Branch`, `Diff`, `Workspace`, `Terminal`, `MCP`, `Prompt`) на английском. | Локально сканирует промпт при вводе и вставке на ключи и пароли (`AIza*`, `ghp_*`, `sk-*`, `AKIA*`, `JWT`, `PEM`, `postgres://user:pass@`) и маскирует в **`[REDACTED]` в 1 клик до отправки в LLM**. | **0 сетевых запросов** внутри IDE, **0 открытых портов** и демонов, **0 `eval`**. Единственная зависимость — `@electron/asar`, проверка `SHA256SUMS.txt` до запуска, валидация `vm.Script` и чистый откат. |

<div align="center">
<img src="./assets/preview-secret-guard.png" width="100%" alt="Секрет-щит Antigravity RU — обнаружение и маскировка API-ключей и паролей до отправки в модель" />
</div>

---

## ⚡ Быстрый старт в 1 команду

> **Требования:** **Node.js 18+** и установленный **Google Antigravity**.  
> Установщик скачивает только иммутабельный **GitHub Release** (никогда не тянет сырую ветку `main`), проверяет контрольные суммы **`SHA256SUMS.txt`** до запуска любого скрипта и ставит `@electron/asar` с `--ignore-scripts`.

**Windows (PowerShell):**
```powershell
irm https://github.com/Lasckuer/antigravity-ru/releases/latest/download/install.ps1 | iex
```

**macOS / Linux:**
```bash
curl -fsSL https://github.com/Lasckuer/antigravity-ru/releases/latest/download/install.sh | bash
```

*(Можно указать конкретную версию: `install.ps1 -Tag v1.7.0` или `install.sh --tag v1.7.0`. На Windows патчер автоматически подключает тихий запуск к существующему ярлыку `Antigravity` в меню Пуск без создания лишних иконок на рабочем столе.)*

---

## ✨ Все возможности

- **Полная локализация UI и нативных меню** — 8 950+ переведённых строк интерфейса и плагинов, динамические regex-правила с русскими склонениями, перевод `plugin://`-фреймов, контекстных меню и диалогов Electron.
- **Закалённый DOM-движок** — встроенный **ping-pong circuit breaker** (`WeakMap`) не даёт переводчику «бороться» с React, а **auto-yield** обеспечивает совместимость со сторонними модами.
- **Удобная 5-вкладочная стеклянная панель настроек** — ЛКМ по капсуле `RU` / `EN` (или **`Alt+Shift+L`**) мгновенно переключает язык, а клик по `⚙` (или ПКМ) открывает панель с вкладками **«Язык» · «Фон» · «Эффекты» · «Вид» · «Чат»**, отображением версии, **экспортом/импортом JSON** и сбросом в 1 клик.
- **Темы, живые обои (Wallpaper Mode) и оптические эффекты (100% локально, 0% CPU в выключенном состоянии):**
  - **5 тем** (`Стандарт`, `Obsidian Glass`, `Midnight Nebula`, `Emerald Dark`, `Warm Night`) + **6 акцентных цветов** в 1 клик;
  - **Живые фоны:** **Нейро-матрица** (оптическая матрица в ритме работы ИИ с цифровым дождём «Матрицы» во время ответа и маской читаемости текста), **Призма-матрица** (интерактивные микро-глифы с волнами при клике), **Жидкая призма**, **Космос 4K**, **Кибер-горизонт** и **свои локальные фото / GIF / MP4** с настройкой яркости и размытия;
  - **Живая атмосфера и микро-эффекты:** **Светлячки**, **Невесомость**, **Созвездия**, **Лепестки**, **Аврора**, бегущая **Призма поля ввода**, **Сияние курсора** и **Искры при печати** (автопауза при сворачивании окна и поддержка `prefers-reduced-motion`).
- **Защита и продуктивность чата (100% локально):**
  - **Токенометр промпта + сжатие логов в 1 клик** — оценивает вес промпта в токенах с учётом кириллицы и кода прямо над полем ввода, а при вставке шумных логов предлагает кнопку **«Сжать −XX%»** (убирает ANSI-коды и схлопывает повторы `[×N]`);
  - **Шторка приватности (`Alt+Shift+H`)** — точечно размывает имена пользователей в путях, email, IP-адреса (кроме `127.0.0.1`), значения `.env` и токены через нативный `CSS.highlights` без изменения DOM React — идеально для созвонов и скриншотов;
  - **Щит опасных команд ИИ** — подсвечивает рискованные команды (`rm -rf /`, `curl | bash`, `DROP TABLE`, `git push --force`, `chmod 777`, Bidi Unicode) в блоках кода агента до их запуска.
- **Workbench UX & Zen UI (чистый DOM/CSS, 0 нагрузки в простое):**
  - **Навигация по промптам (`Alt+↑` / `Alt+↓`)** с плавным переходом и подсветкой сообщения;
  - **Сворачивание длинных блоков кода** (от 48 строк) с липкой кнопкой без автообрезания;
  - **Ширина чата** (`Авто` / `Широкий` / `Во всю`), **масштаб шрифта чата** (`90%`–`120%`), тумблер **лигатур в коде** и скрытие промо-баннера Upgrade (квоты остаются видимыми).
- **Пользовательский словарь (`src/custom-dict.json`)** — добавь свои переводы поверх стандартных словарей; файл сохраняется при обновлениях.
- **Автообновление и безопасный откат** — умный запуск проверяет обновления по `SHA256SUMS.txt` (не чаще раза в 30 мин, отключается через `--no-update` / `AG_NO_AUTO_UPDATE=1`) и сам перенакатывает патч после обновлений Antigravity; `npm run unpatch` полностью возвращает заводской `app.asar.bak` и оригинальные ярлыки.

---

## ⌨️ Горячие клавиши

| Действие | Управление |
| :--- | :--- |
| Переключить язык **`RU` ↔ `EN`** | **`Alt+Shift+L`** или ЛКМ по капсуле `RU` |
| Открыть панель настроек | Клик по **`⚙`** или ПКМ по капсуле `RU` (`Esc` — закрыть) |
| Переход к предыдущему / следующему промпту | **`Alt+↑`** / **`Alt+↓`** |
| Включить / выключить **Шторку приватности** | **`Alt+Shift+H`** |
| Включить / выключить dev-сборщик строк | **`Alt+Shift+U`** |

---

## 🔒 Принципы безопасности

- ❌ **Нет** локального HTTP-сервера, фоновых демонов, CDP-портов и открытых сокетов (`127.0.0.1:*`)
- ❌ **Нет** телеметрии, `fetch`/`WebSocket` и `eval` / `new Function` внутри UI-бандла (`dist/ru-localization.js`) — проверяется автотестом в CI; опциональная проверка новых релизов обращается только к `api.github.com` (отключается тумблером в настройках)
- ✅ Единственная зависимость — [`@electron/asar`](https://www.npmjs.com/package/@electron/asar)
- ✅ Атомарная замена `app.asar` с сохранением `app.asar.unpacked`, проверка синтаксиса через V8 `vm.Script` до упаковки и верификация `SHA256SUMS.txt` при установке/обновлении

---

<details>
<summary><b>🛠 Ручная установка, все CLI-команды и структура проекта</b></summary>

### Ручная установка из репозитория

```bash
git clone https://github.com/Lasckuer/antigravity-ru.git
cd antigravity-ru
npm install
npm test
npm run patch:restart
```

> Если Antigravity установлен в нестандартную папку, укажи переменную окружения `AG_APP_DIR` (Windows/Linux) или `AG_APP_BUNDLE` (macOS).

### Все команды

| Команда | Описание |
| :--- | :--- |
| `npm run build` | Собрать `dist/ru-localization.js` из `src/*.js` (+ опционально `src/custom-dict.json`) |
| `npm run lint` | Проверить словари и regex-правила на дубли, пересечения и пустые значения |
| `npm run lint:fix` | Автоматически очистить найденные дубли |
| `npm test` | Полный прогон линтера, сборки, гейтов безопасности и всех автотестов |
| `npm run status` | Показать путь к Antigravity, версию, статус бэкапа и актуальность патча |
| `npm run doctor` | Провести офлайн-диагностику установки, прав записи, бэкапа и бандла |
| `npm run patch` | Собрать и применить русификацию к `resources/app.asar` (код `2`, если IDE открыта) |
| `npm run patch:restart` | Закрыть Antigravity (включая трей), применить патч и сразу перезапустить IDE |
| `npm run patch:ensure` | Быстро проверить актуальность патча и обновить только при необходимости |
| `npm run patch:build-only` | Только собрать `dist/app.asar.patched` без записи в IDE |
| `npm run launch` | Проверить новый релиз (с `SHA256SUMS.txt`), обновить патч и запустить Antigravity |
| `npm run update` | Скачать последний релиз с проверкой `SHA256SUMS.txt`, закрыть IDE, пропатчить и перезапустить |
| `npm run update:check` | Только проверить, вышла ли новая версия на GitHub Releases |
| `npm run unpatch` | Восстановить заводской `app.asar.bak` и оригинальные ярлыки |

### Структура проекта

```text
antigravity-ru/
├── assets/               # Логотип (logo.svg), демо-ролик (demo-hero.webp), скриншоты и Social Preview
├── src/
│   ├── settings.js       # 3-уровневое хранилище настроек, JSON экспорт/импорт и Dev-русский
│   ├── core.js           # Ядро перевода, защита прототипа (Object.create(null)), кэш regex
│   ├── dict-ui.js        # Словарь интерфейса Antigravity (5 030 ключей)
│   ├── dict-plugins.js   # Словарь плагинов и навыков (3 924 ключа)
│   ├── step-engine.js    # Русские склонения, расписания и грамматика шагов агента
│   ├── regex-rules.js    # Динамические regex-правила перевода
│   ├── dom-engine.js     # DOM-переводчик, MutationObserver, ping-pong circuit breaker
│   ├── zen-ui.js         # Чистый CSS/DOM: ширина/шрифт чата, сворачивание кода, Alt+↑/↓
│   ├── visual-fx.js      # Темы, Wallpaper Mode, Призма-матрица, Ambient FX, аура ввода и искры
│   ├── secret-guard.js   # Секрет-щит: детектор и маскировка ключей/токенов в промпте
│   ├── neural-pulse.js   # Живой фон «Нейро-матрица» и нативный детектор активности агента
│   ├── prompt-meter.js   # Токенометр промпта и локальное сжатие шумных логов/ANSI
│   ├── privacy-shield.js # Шторка приватности (CSS.highlights, Alt+Shift+H) и Щит команд ИИ
│   ├── ui-switcher.js    # Капсула RU/EN, 5-вкладочная стеклянная панель настроек и хоткеи
│   ├── dev-collector.js  # Опциональный сборщик новых строк (Alt+Shift+U)
│   └── boot.js           # Точка входа
├── build.cjs             # Zero-dep сборщик dist/ru-localization.js
├── lint-dict.cjs         # Линтер и дедупликатор словарей/регулярок
├── patcher.cjs           # Безопасный патчер, диагностика --doctor и откат app.asar
├── launch.cjs            # Умный лаунчер IDE с кэшированной автопроверкой релизов и патча
├── launch.vbs            # Тихий запуск launch.cjs на Windows (с фоллбэком на Antigravity.exe)
├── update.cjs            # Верифицированный апдейтер по GitHub Releases + SHA256SUMS.txt
├── install.ps1           # Установщик для Windows (pure ASCII, SHA256SUMS.txt, автоперезапуск)
├── install.sh            # Установщик для macOS/Linux (SHA256SUMS.txt, автоперезапуск)
├── test.cjs              # Автотесты и CI-гейты безопасности/версий
└── CHANGELOG.md          # История релизов (SemVer)
```

</details>

<details>
<summary><b>🇬🇧 English Summary (Google Antigravity 2.0 Russian Localization & UX Suite)</b></summary>

**Antigravity RU** is a clean, lightweight, 100% local Russian localization (`l10n` / `i18n` russifier) and UX enhancement suite for **Google Antigravity 2.0** on **Windows, macOS, and Linux**:

- **Complete Russian UI & Native Menus**: 8,950+ translated UI & plugin strings, Russian pluralization rules, `plugin://` subframe translation, and native Electron context menus/dialogs.
- **Dev-Russian Mode**: Translates the UI into natural Russian while keeping core developer terminology (`Commit`, `Push`, `Branch`, `Diff`, `Workspace`, `Terminal`, `Debug`, `MCP`, `Prompt`) in English.
- **Local Secret Guard**: Scans chat prompts locally in real time for leaked API keys, tokens, JWTs, PEM private keys, and DB URL passwords — masking them to `[REDACTED]` in 1 click before sending to the LLM.
- **Optical Themes, Wallpaper Mode & Ambient FX**: 5 one-click dark glass themes, 6 accent palettes, live **Optical Prism** interactive glyph-matrix background, procedural **Prism Waves / Deep Nebula / Synth Grid** & custom local photo/GIF/MP4 wallpapers, **Fireflies / Stardust / Constellation / Petals / Aurora**, rotating **Prism Composer Aura**, cursor glow, and typing sparks — 100% local with auto-pause when hidden and `0%` CPU when off.
- **Workbench UX & 5-Tab Settings**: Adjustable chat width & font scale, sticky folding for long code blocks (`>= 48` lines), `Alt+↑` / `Alt+↓` prompt navigation, ligatures toggle, auto-hide pill, JSON config backup/restore, and instant `RU ↔ EN` toggle (`Alt+Shift+L`).
- **Zero Telemetry & Minimal Attack Surface**: Zero HTTP ports, zero background daemons, zero `eval`, zero network calls inside the IDE bundle, single dependency (`@electron/asar`), `SHA256SUMS.txt`-verified installers, and clean factory rollback (`npm run unpatch`).

</details>

---

## 🙏 Благодарности и лицензия

Основа русской локализации взята из открытого проекта [**antigravity-features-v2**](https://github.com/WiseYaroslav28/antigravity-features-v2) автора [**WiseYaroslav28**](https://github.com/WiseYaroslav28) (лицензия **MIT**): словари очищены от дублей и пересечений, DOM-движок ускорен и защищён от гонок с React, а патчер переписан с нуля без открытых портов и сторонних хуков.

- Включён в каталог [**Awesome Antigravity Plugins**](https://github.com/biTQ-m/awesome-antigravity-plugins#language-packs--rtl-layout) (раздел *Language Packs & RTL Layout*)
- История изменений: [CHANGELOG.md](./CHANGELOG.md) (**SemVer**)
- Лицензия: **MIT** — [LICENSE](./LICENSE)
