<div align="center">

# 🇷🇺 AntiGravity RU

**Чистый, лёгкий и безопасный локальный русификатор + инструменты для Google AntiGravity**  
*(Windows · macOS · Linux)*

[![Release](https://img.shields.io/github/v/release/Lasckuer/antigravity-ru?style=flat-square&color=blue)](https://github.com/Lasckuer/antigravity-ru/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/Lasckuer/antigravity-ru/ci.yml?style=flat-square&label=tests)](https://github.com/Lasckuer/antigravity-ru/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green?style=flat-square)](./LICENSE)
[![Zero Telemetry](https://img.shields.io/badge/network-0%20requests-brightgreen?style=flat-square)](#-принципы-безопасности)

</div>

---

## ✨ Возможности

- **Полный русский интерфейс** — 8 950+ переведённых строк UI и плагинов, динамические regex-правила с русскими склонениями, перевод `plugin://`-фреймов, нативных меню, контекстных меню и диалогов Electron, а также встроенный **ping-pong circuit breaker** и **auto-yield** (не борется с React и сторонними модами).
- **🛡 Секрет-щит (Local Secret Guard)** — локально сканирует поле ввода чата (при вводе и вставке) на случайные утечки ключей и токенов (`Google API Key`, `GitHub Token`, `OpenAI / Anthropic / Stripe sk-*`, `AWS`, `Slack`, `Telegram`, `JWT`, `Private Key PEM`, `Bearer` и пароли в URL БД) и позволяет замаскировать их в `[REDACTED]` в 1 клик **до отправки в модель**.
- **🧑‍💻 Пресет «Dev-русский»** — гибридный режим для разработчиков: переводит интерфейс на русский, но оставляет привычные технические термины (`Commit`, `Push`, `Pull`, `Branch`, `Merge`, `Diff`, `Workspace`, `Terminal`, `Debug`, `Build`, `Deploy`, `Agent`, `Prompt`, `MCP` и др.) на английском.
- **⚡ Workbench UX & Zen UI** — чистый DOM/CSS без нагрузки в простое:
  - **Навигация по промптам (`Alt+↑` / `Alt+↓`)** с мягкой подсветкой целевого сообщения;
  - **Сворачивание длинных блоков кода** (от 48 строк) с липкой кнопкой без автообрезания;
  - **Ширина чата** (`Авто` / `Широкий` / `Во всю`), **масштаб шрифта чата** (`90%` / `100%` / `110%` / `120%`), тумблер **лигатур в коде** и скрытие промо-баннера Upgrade (квоты остаются видимыми).
- **⚙️ Компактная панель настроек на капсуле `RU`** — отображает текущую версию `AntiGravity RU`, синхронизирует язык и настройки с `plugin://`-фреймами, поддерживает **экспорт и импорт настроек в JSON** и Dev-сборщик строк (**`Alt+Shift+U`**).
- **Пользовательский словарь (`src/custom-dict.json`)** — можно положить свой JSON-файл в `src/custom-dict.json`, и сборщик автоматически применит твои переводы поверх стандартных словарей.
- **Умный запуск и автообновление (с проверкой `SHA256SUMS.txt`)** — `npm run launch` (и тихий ярлык `AntiGravity (RU)` на `launch.vbs`) при запуске быстро проверяет новый релиз на GitHub (таймаут 2.5с, отключается через `--no-update` / `AG_NO_AUTO_UPDATE=1`, без сети не тормозит), верифицирует контрольные суммы, пересобирает/применяет патч и открывает обновлённый AntiGravity. Команда `npm run update` (и установщики `install.ps1` / `install.sh`) автоматически закрывают запущенный AntiGravity (включая системный трей), накатывают обновление и перезапускают IDE.
- **Безопасный откат** — перед первым патчем сохраняется проверенная заводская копия `app.asar.bak`, которую можно вернуть одной командой `npm run unpatch`.

---

## 🔒 Принципы безопасности

**AntiGravity RU** не содержит ничего лишнего:
- ❌ **Нет** локального HTTP-сервера и открытых портов (`127.0.0.1:*`)
- ❌ **Нет** сетевых запросов, телеметрии и скрытых автообновлений с `eval` / `new Function`
- ❌ **Нет** IPC-бэкдоров для удалённого выполнения JS и отладочных портов CDP
- ✅ Единственная зависимость — [`@electron/asar`](https://www.npmjs.com/package/@electron/asar)
- ✅ Атомарная замена `app.asar`, проверка синтаксиса всех изменённых файлов через V8 `vm.Script` до упаковки и сохранение `app.asar.unpacked`

---

## 🚀 Быстрый старт

### Требования
- **Node.js 18+**
- Установленный **Google AntiGravity**

### ⚡ Установка в 1 команду (с проверкой `SHA256SUMS.txt`)

Установщик скачивает последний **GitHub Release** (никогда не тянет сырую ветку `main`), проверяет контрольные суммы `SHA256SUMS.txt` **до** запуска любого скрипта, ставит `@electron/asar` через `npm ci --omit=dev --ignore-scripts` и на Windows создаёт ярлык на `launch.vbs`.

**Windows (PowerShell):**
```powershell
irm https://github.com/Lasckuer/antigravity-ru/releases/latest/download/install.ps1 | iex
```

**macOS / Linux:**
```bash
curl -fsSL https://github.com/Lasckuer/antigravity-ru/releases/latest/download/install.sh | bash
```

*(Можно указать конкретную версию: `install.ps1 -Tag v1.2.0` или `install.sh --tag v1.2.0`.)*

### Ручная установка из репозитория

```bash
git clone https://github.com/Lasckuer/antigravity-ru.git
cd antigravity-ru
npm install
npm test
```

1. **Проверь, что AntiGravity найден:**
   ```bash
   npm run status
   ```
2. **Закрой AntiGravity** и примени русификацию:
   ```bash
   npm run patch
   ```
3. **Запускай IDE через умный лаунчер** (автоматически обновит патч, если AntiGravity обновится):
   ```bash
   npm run launch
   ```
   > **Совет для Windows:** создай ярлык на `launch.vbs` на рабочем столе — он тихо (без чёрного окна консоли) проверяет актуальность русификатора и запускает AntiGravity.

4. **Вернуть оригинальный английский AntiGravity** (IDE должна быть закрыта):
   ```bash
   npm run unpatch
   ```

> Если AntiGravity установлен в нестандартную папку, укажи переменную окружения `AG_APP_DIR` (Windows/Linux) или `AG_APP_BUNDLE` (macOS).

---

## ⌨️ Горячие клавиши и управление

| Действие | Управление |
| :--- | :--- |
| Переключить язык **`RU` ↔ `EN`** | **`Alt+Shift+L`** или ЛКМ по капсуле `RU` |
| Открыть панель настроек | Клик по **`⚙`** или ПКМ по капсуле `RU` (`Esc` — закрыть) |
| Переход к предыдущему / следующему промпту в чате | **`Alt+↑`** / **`Alt+↓`** |
| Включить / выключить dev-сборщик строк | **`Alt+Shift+U`** или тумблер в панели настроек |

---

## 📜 Все команды

| Команда | Описание |
| :--- | :--- |
| `npm run build` | Собрать `dist/ru-localization.js` из `src/*.js` (+ опционально `src/custom-dict.json`) |
| `npm run lint` | Проверить словари и regex-правила на дубли, пересечения и пустые значения |
| `npm run lint:fix` | Автоматически очистить найденные дубли |
| `npm test` | Полный прогон линтера, сборки и автотестов |
| `npm run status` | Показать путь к AntiGravity, версию, статус бэкапа и актуальность патча |
| `npm run doctor` | Провести офлайн-диагностику установки, прав записи, бэкапа и бандла |
| `npm run patch` | Собрать и применить русификацию к `resources/app.asar` (выходит с кодом `2`, если IDE открыта) |
| `npm run patch:restart` | Закрыть AntiGravity (включая трей), применить патч и сразу перезапустить IDE |
| `npm run patch:ensure` | Быстро проверить актуальность патча и обновить только при необходимости |
| `npm run patch:build-only` | Только собрать `dist/app.asar.patched` без записи в IDE |
| `npm run launch` | Проверить новый релиз (с `SHA256SUMS.txt`), обновить патч и запустить AntiGravity |
| `npm run update` | Скачать последний релиз с проверкой `SHA256SUMS.txt`, закрыть IDE, пропатчить и перезапустить |
| `npm run update:check` | Только проверить, вышла ли новая версия на GitHub Releases |
| `npm run unpatch` | Восстановить заводской `app.asar.bak` |

---

## 📁 Структура проекта

```text
antigravity-ru/
├── src/
│   ├── settings.js       # Локальные настройки и пресет «Dev-русский»
│   ├── core.js           # Ядро перевода, защита прототипа (Object.create(null)), кэш regex
│   ├── dict-ui.js        # Словарь интерфейса AntiGravity (5 030 ключей)
│   ├── dict-plugins.js   # Словарь плагинов и навыков (3 924 ключа)
│   ├── step-engine.js    # Русские склонения, расписания и грамматика шагов агента
│   ├── regex-rules.js    # Динамические regex-правила перевода
│   ├── dom-engine.js     # DOM-переводчик и MutationObserver
│   ├── zen-ui.js         # Чистый CSS для ширины чата и скрытия Upgrade
│   ├── secret-guard.js   # Секрет-щит: детектор и маскировка ключей/токенов в промпте
│   ├── ui-switcher.js    # Капсула RU/EN, компактная панель настроек и хоткеи
│   ├── dev-collector.js  # Опциональный сборщик новых строк (Alt+Shift+U)
│   └── boot.js           # Точка входа
├── build.cjs             # Zero-dep сборщик dist/ru-localization.js
├── lint-dict.cjs         # Линтер и дедупликатор словарей/регулярок
├── patcher.cjs           # Безопасный патчер и откат app.asar
├── launch.cjs            # Умный лаунчер IDE с автопроверкой релизов и патча
├── launch.vbs            # Тихий запуск launch.cjs на Windows (без окна консоли)
├── update.cjs            # Верифицированный апдейтер по GitHub Releases + SHA256SUMS.txt
├── install.ps1           # Установщик для Windows с проверкой SHA256SUMS.txt и автоперезапуском IDE
├── install.sh            # Установщик для macOS/Linux с проверкой SHA256SUMS.txt и автоперезапуском IDE
├── test.cjs              # Автотесты
└── CHANGELOG.md          # История релизов (SemVer)
```

---

## 🙏 Благодарности и источник перевода

Основа русской локализации взята из открытого проекта [**antigravity-features-v2**](https://github.com/WiseYaroslav28/antigravity-features-v2) автора [**WiseYaroslav28**](https://github.com/WiseYaroslav28) (лицензия **MIT**).

Что было взято за основу из оригинального репозитория:
- **Русские словари интерфейса и плагинов** (`dict-ui.js`, `dict-plugins.js`) — очищены от дублей и пересечений.
- **Движок динамических правил и грамматики** (`regex-rules.js`, `step-engine.js`) — очищены от дублей и сторонних строк.
- **DOM-движок локализации** (`dom-engine.js`) — переработан и ускорен (кэширование regex для атрибутов, проверка атрибутов до `shouldIgnore`, исправление багов прототипа и `restoreOriginalTree`).
- **Набор русских строк для нативных меню и диалогов Electron** (`menu.js`, `ipcHandlers.js`, `main.js`, `tray.js`, `updater.js`, `wsl.js`, `remote/*.js` и др.) — перенесён в новый минималистичный и безопасный `patcher.cjs`.

---

## 📄 Лицензия и история версий

- История изменений: [CHANGELOG.md](./CHANGELOG.md) (проект следует **SemVer**: `MAJOR.MINOR.PATCH`).
- Лицензия: **MIT** — подробности в файле [LICENSE](./LICENSE).
