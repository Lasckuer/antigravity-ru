// Local settings store & Dev-Russian terminology preset (100% local, zero network)

const AGY_SETTINGS_STORAGE_KEY = 'antigravity_ru_settings_v1';

const AGY_DEFAULT_SETTINGS = Object.freeze({
    devRussian: false,
    secretGuard: true,
    chatWidth: 'default', // 'default' | 'wide' | 'full'
    hideUpgradeBanner: false
});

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
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(AGY_SETTINGS_STORAGE_KEY);
            if (raw) {
                currentAgySettings = sanitizeAgySettings(JSON.parse(raw));
                return currentAgySettings;
            }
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
        try {
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem(AGY_SETTINGS_STORAGE_KEY, JSON.stringify(currentAgySettings));
            }
        } catch {}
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
