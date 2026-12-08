// Local settings store & Dev-Russian terminology preset (100% local, zero network)
// 3-tier persistence:
//   1. Electron native app_storage.json (via allowlisted window.__antigravity_ru_storage in preload.js)
//   2. Host-scoped document.cookie (survives Antigravity's random localhost:<port> changes)
//   3. localStorage (same-origin cache & cross-window sync)

const AGY_SETTINGS_STORAGE_KEY = 'antigravity_ru_settings_v1';

const AGY_DEFAULT_SETTINGS = Object.freeze({
    devRussian: false,
    secretGuard: true,
    chatWidth: 'default', // 'default' | 'wide' | 'full'
    hideUpgradeBanner: false,
    chatFontScale: '100', // '90' | '100' | '110' | '120'
    codeLigatures: true,
    codeFolding: true,
    turnNav: true,
    theme: 'default', // 'default' | 'obsidian-glass' | 'midnight-nebula' | 'emerald-terminal' | 'warm-night'
    accent: 'blue', // 'blue' | 'violet' | 'emerald' | 'amber' | 'rose' | 'cyan'
    wallpaper: 'none', // 'none' | 'optical-prism' | 'neural-matrix' | 'prism-waves' | 'deep-nebula' | 'synth-grid' | 'custom'
    wallpaperOpacity: '35', // '20' | '35' | '50' | '65'
    wallpaperBlur: '0', // '0' | '4' | '10' | '18'
    ambientFx: 'none', // 'none' | 'fireflies' | 'stardust' | 'constellation' | 'sakura' | 'aurora'
    ambientIntensity: 'medium', // 'subtle' | 'medium' | 'vivid'
    composerGlow: false,
    cursorGlow: false,
    typingSparks: false,
    promptTokens: true,
    commandShield: true,
    privacyCurtain: false,
    autoHidePill: false,
    autoCheckUpdates: true
});

const VALID_FONT_SCALES = new Set(['90', '100', '110', '120']);
const VALID_THEMES = new Set(['default', 'obsidian-glass', 'midnight-nebula', 'emerald-terminal', 'warm-night']);
const VALID_ACCENTS = new Set(['blue', 'violet', 'emerald', 'amber', 'rose', 'cyan']);
const VALID_WALLPAPERS = new Set(['none', 'optical-prism', 'neural-matrix', 'prism-waves', 'deep-nebula', 'synth-grid', 'custom']);
const VALID_WALLPAPER_OPACITIES = new Set(['20', '35', '50', '65']);
const VALID_WALLPAPER_BLURS = new Set(['0', '4', '10', '18']);
const VALID_AMBIENT_FX = new Set(['none', 'fireflies', 'stardust', 'constellation', 'sakura', 'aurora']);
const VALID_AMBIENT_INTENSITIES = new Set(['subtle', 'medium', 'vivid']);

function readCookieValue(name) {
    try {
        if (typeof document === 'undefined' || typeof document.cookie !== 'string' || !document.cookie) return null;
        const prefix = name + '=';
        const parts = document.cookie.split(';');
        for (let i = 0; i < parts.length; i++) {
            const p = parts[i].trim();
            if (p.startsWith(prefix)) {
                return decodeURIComponent(p.slice(prefix.length));
            }
        }
    } catch {}
    return null;
}

function writeCookieValue(name, value) {
    try {
        if (typeof document !== 'undefined') {
            document.cookie = `${name}=${encodeURIComponent(String(value))}; path=/; max-age=31536000; SameSite=Lax`;
            return true;
        }
    } catch {}
    return false;
}

function readPersistentKey(key) {
    // Tier 1: Native Electron app_storage.json (allowlisted)
    try {
        if (typeof window !== 'undefined' && window.__antigravity_ru_storage && typeof window.__antigravity_ru_storage.getItemSync === 'function') {
            const v = window.__antigravity_ru_storage.getItemSync(key);
            if (v !== null && v !== undefined && v !== '') return String(v);
        }
    } catch {}

    // Tier 2: Host-scoped cookie (port-independent across localhost:<random-port>)
    const fromCookie = readCookieValue(key);
    if (fromCookie !== null && fromCookie !== '') return fromCookie;

    // Tier 3: localStorage fallback
    try {
        if (typeof localStorage !== 'undefined') {
            const v = localStorage.getItem(key);
            if (v !== null && v !== '') return v;
        }
    } catch {}

    return null;
}

function writePersistentKey(key, value) {
    const strVal = String(value);
    try {
        if (typeof window !== 'undefined' && window.__antigravity_ru_storage && typeof window.__antigravity_ru_storage.setItem === 'function') {
            window.__antigravity_ru_storage.setItem(key, strVal);
        }
    } catch {}

    writeCookieValue(key, strVal);

    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(key, strVal);
        }
    } catch {}
}

// Technical Git/IDE/AI terms kept in English when "Dev-русский" preset is enabled
const DEV_RUSSIAN_KEEP_EN = new Set([
    'commit', 'commits', 'push', 'pull', 'fetch', 'branch', 'branches', 'merge', 'rebase', 'stash',
    'diff', 'diffs', 'fork', 'clone', 'checkout', 'cherry-pick', 'tag', 'tags', 'stage', 'staged',
    'unstaged', 'untracked', 'pull request', 'pull requests', 'pr', 'issue', 'issues', 'repository',
    'repositories', 'repo', 'remote', 'origin', 'upstream', 'head', 'worktree', 'submodule',
    'workspace', 'workspaces', 'terminal', 'terminals', 'debug', 'debugger', 'breakpoint', 'breakpoints',
    'build', 'rebuild', 'bundle', 'lint', 'linter', 'format', 'formatter', 'deploy', 'deployment',
    'refactor', 'refactoring', 'snippet', 'snippets', 'extension', 'extensions', 'plugin', 'plugins',
    'skill', 'skills', 'hook', 'hooks', 'mcp', 'mcp server', 'mcp servers', 'workflow', 'workflows',
    'agent', 'agents', 'subagent', 'subagents', 'prompt', 'prompts', 'token', 'tokens', 'context',
    'checkpoint', 'checkpoints', 'artifact', 'artifacts', 'sandbox', 'preview', 'logs', 'console',
    'output', 'problems', 'outline', 'timeline', 'minimap', 'explorer', 'source control', 'run and debug',
    'settings', 'markdown', 'json', 'yaml', 'regex', 'api', 'cli', 'sdk', 'ssh', 'wsl', 'docker'
]);

function sanitizeAgySettings(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const width = src.chatWidth === 'wide' || src.chatWidth === 'full' ? src.chatWidth : 'default';
    const rawScale = src.chatFontScale !== undefined && src.chatFontScale !== null ? String(src.chatFontScale) : '100';
    const fontScale = VALID_FONT_SCALES.has(rawScale) ? rawScale : '100';
    const theme = typeof src.theme === 'string' && VALID_THEMES.has(src.theme) ? src.theme : 'default';
    const accent = typeof src.accent === 'string' && VALID_ACCENTS.has(src.accent) ? src.accent : 'blue';
    const wallpaper = typeof src.wallpaper === 'string' && VALID_WALLPAPERS.has(src.wallpaper) ? src.wallpaper : 'none';
    const rawWpOp = src.wallpaperOpacity !== undefined && src.wallpaperOpacity !== null ? String(src.wallpaperOpacity) : '35';
    const wallpaperOpacity = VALID_WALLPAPER_OPACITIES.has(rawWpOp) ? rawWpOp : '35';
    const rawWpBlur = src.wallpaperBlur !== undefined && src.wallpaperBlur !== null ? String(src.wallpaperBlur) : '0';
    const wallpaperBlur = VALID_WALLPAPER_BLURS.has(rawWpBlur) ? rawWpBlur : '0';
    const ambientFx = typeof src.ambientFx === 'string' && VALID_AMBIENT_FX.has(src.ambientFx) ? src.ambientFx : 'none';
    const ambientIntensity = typeof src.ambientIntensity === 'string' && VALID_AMBIENT_INTENSITIES.has(src.ambientIntensity)
        ? src.ambientIntensity
        : 'medium';
    return {
        devRussian: Boolean(src.devRussian),
        secretGuard: src.secretGuard === undefined ? true : Boolean(src.secretGuard),
        chatWidth: width,
        hideUpgradeBanner: Boolean(src.hideUpgradeBanner),
        chatFontScale: fontScale,
        codeLigatures: src.codeLigatures === undefined ? true : Boolean(src.codeLigatures),
        codeFolding: src.codeFolding === undefined ? true : Boolean(src.codeFolding),
        turnNav: src.turnNav === undefined ? true : Boolean(src.turnNav),
        theme,
        accent,
        wallpaper,
        wallpaperOpacity,
        wallpaperBlur,
        ambientFx,
        ambientIntensity,
        composerGlow: Boolean(src.composerGlow),
        cursorGlow: Boolean(src.cursorGlow),
        typingSparks: Boolean(src.typingSparks),
        promptTokens: src.promptTokens === undefined ? true : Boolean(src.promptTokens),
        commandShield: src.commandShield === undefined ? true : Boolean(src.commandShield),
        privacyCurtain: Boolean(src.privacyCurtain),
        autoHidePill: Boolean(src.autoHidePill),
        autoCheckUpdates: src.autoCheckUpdates === undefined ? true : Boolean(src.autoCheckUpdates)
    };
}

let currentAgySettings = sanitizeAgySettings(AGY_DEFAULT_SETTINGS);

function loadAgySettings() {
    try {
        const raw = readPersistentKey(AGY_SETTINGS_STORAGE_KEY);
        if (raw) {
            currentAgySettings = sanitizeAgySettings(JSON.parse(raw));
            return currentAgySettings;
        }
    } catch {}
    currentAgySettings = sanitizeAgySettings(AGY_DEFAULT_SETTINGS);
    return currentAgySettings;
}

loadAgySettings();

function getAgySettings() {
    return Object.assign({}, currentAgySettings);
}

function updateAgySettings(patch, persist = true) {
    const prev = currentAgySettings;
    currentAgySettings = sanitizeAgySettings(Object.assign({}, prev, patch || {}));

    if (persist) {
        writePersistentKey(AGY_SETTINGS_STORAGE_KEY, JSON.stringify(currentAgySettings));
        if (typeof broadcastSettingsToSubframes === 'function') {
            broadcastSettingsToSubframes(currentAgySettings);
        }
    }

    if (prev.devRussian !== currentAgySettings.devRussian) {
        if (typeof regexTranslationCache !== 'undefined') regexTranslationCache.clear();
        if (typeof document !== 'undefined' && document.body && !isEnglishMode()) {
            stopObserving();
            restoreOriginalTree();
            translateTree(document.body);
            startObserving();
        }
    }

    if (typeof applyZenUiStyles === 'function') {
        applyZenUiStyles(currentAgySettings);
    }
    if (typeof applyVisualSuite === 'function') {
        applyVisualSuite(currentAgySettings);
    }
    if (typeof syncSecretGuardState === 'function') {
        syncSecretGuardState(currentAgySettings.secretGuard);
    }
    if (typeof syncNeuralPulseState === 'function') {
        syncNeuralPulseState(currentAgySettings.wallpaper === 'neural-matrix');
    }
    if (typeof syncPromptMeterState === 'function') {
        syncPromptMeterState(currentAgySettings.promptTokens !== false);
    }
    if (typeof syncPrivacyShieldState === 'function') {
        syncPrivacyShieldState(currentAgySettings.commandShield !== false, Boolean(currentAgySettings.privacyCurtain));
    }
    if (typeof syncSettingsPanelUi === 'function') {
        syncSettingsPanelUi();
    }

    return getAgySettings();
}

function isDevRussianKeptTerm(lowerKey) {
    if (!currentAgySettings.devRussian || !lowerKey) return false;
    return DEV_RUSSIAN_KEEP_EN.has(lowerKey);
}

function exportAgySettingsJson() {
    const payload = {
        format: 'antigravity-ru-settings',
        schema: 1,
        version: typeof AGY_RU_VERSION === 'string' ? AGY_RU_VERSION : '',
        lang: typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'ru',
        settings: getAgySettings()
    };
    return JSON.stringify(payload, null, 2);
}

function importAgySettingsJson(rawText) {
    try {
        const parsed = typeof rawText === 'string' ? JSON.parse(rawText) : rawText;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            return { ok: false, error: 'Некорректный JSON настроек' };
        }
        const cfgObj = parsed.settings && typeof parsed.settings === 'object' && !Array.isArray(parsed.settings)
            ? parsed.settings
            : parsed;
        const nextSettings = updateAgySettings(sanitizeAgySettings(cfgObj), true);
        if ((parsed.lang === 'ru' || parsed.lang === 'en') && typeof applyLanguageMode === 'function') {
            applyLanguageMode(parsed.lang, true);
        }
        return { ok: true, settings: nextSettings };
    } catch (e) {
        return { ok: false, error: (e && e.message) || 'Ошибка разбора JSON' };
    }
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_settings = {
        get: getAgySettings,
        update: (patch) => updateAgySettings(patch, true),
        reset: () => updateAgySettings(AGY_DEFAULT_SETTINGS, true),
        exportJson: exportAgySettingsJson,
        importJson: importAgySettingsJson
    };
}
