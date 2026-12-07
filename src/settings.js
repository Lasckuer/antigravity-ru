// Local settings store & Dev-Russian terminology preset (100% local, zero network)
// 3-tier persistence:
//   1. Electron native app_storage.json (via allowlisted window.__antigravity_ru_storage in preload.js)
//   2. Host-scoped document.cookie (survives AntiGravity's random localhost:<port> changes)
//   3. localStorage (same-origin cache & cross-window sync)

const AGY_SETTINGS_STORAGE_KEY = 'antigravity_ru_settings_v1';

const AGY_DEFAULT_SETTINGS = Object.freeze({
    devRussian: false,
    secretGuard: true,
    chatWidth: 'default', // 'default' | 'wide' | 'full'
    hideUpgradeBanner: false
});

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
    return {
        devRussian: Boolean(src.devRussian),
        secretGuard: src.secretGuard === undefined ? true : Boolean(src.secretGuard),
        chatWidth: width,
        hideUpgradeBanner: Boolean(src.hideUpgradeBanner)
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
    if (typeof syncSecretGuardState === 'function') {
        syncSecretGuardState(currentAgySettings.secretGuard);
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

if (typeof window !== 'undefined') {
    window.__antigravity_ru_settings = {
        get: getAgySettings,
        update: (patch) => updateAgySettings(patch, true),
        reset: () => updateAgySettings(AGY_DEFAULT_SETTINGS, true)
    };
}
