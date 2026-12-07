// Compact RU / EN language switcher pill + Alt+Shift+L hotkey (zero layout-thrashing observers)

function applyLanguageMode(nextLang, persist) {
    const lang = persist ? setSavedLanguage(nextLang) : (currentUiLang = (nextLang === 'en' ? 'en' : 'ru'));

    if (typeof document !== 'undefined' && document.body) {
        if (lang === 'en') {
            stopObserving();
            restoreOriginalTree();
        } else {
            translateTree(document.body);
            startObserving();
        }
    }

    updateLangSwitcherPill();
    return lang;
}

function toggleLanguageMode() {
    return applyLanguageMode(isEnglishMode() ? 'ru' : 'en', true);
}

function updateLangSwitcherPill() {
    if (typeof document === 'undefined') return;
    const btn = document.getElementById('antigravity-ru-switcher');
    if (!btn) return;
    const isRu = !isEnglishMode();
    btn.textContent = isRu ? 'RU' : 'EN';
    btn.setAttribute('data-lang', isRu ? 'ru' : 'en');
    btn.title = isRu
        ? 'Язык: Русский (нажмите или Alt+Shift+L → English)'
        : 'Language: English (click or Alt+Shift+L → Русский)';
}

function mountLangSwitcherUi() {
    if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) return;

    // Bind Alt+Shift+L hotkey & cross-tab/subframe storage sync in all frames
    if (!window.__antigravity_ru_switcher_events) {
        window.__antigravity_ru_switcher_events = true;

        window.addEventListener('keydown', (ev) => {
            if (ev.altKey && ev.shiftKey && !ev.ctrlKey && !ev.metaKey && (ev.code === 'KeyL' || String(ev.key || '').toLowerCase() === 'l')) {
                ev.preventDefault();
                ev.stopPropagation();
                toggleLanguageMode();
            }
        }, true);

        window.addEventListener('storage', (ev) => {
            if (ev && ev.key === AGY_LANG_STORAGE_KEY && (ev.newValue === 'ru' || ev.newValue === 'en')) {
                if (ev.newValue !== getSavedLanguage()) {
                    applyLanguageMode(ev.newValue, false);
                }
            }
        });

        window.__antigravity_set_lang = (lang) => applyLanguageMode(lang, true);
        window.__antigravity_toggle_lang = toggleLanguageMode;
    }

    // Render compact floating pill only in the top window (not inside plugin:// iframes)
    let isTopFrame = true;
    try { isTopFrame = window.self === window.top; } catch { isTopFrame = false; }
    if (!isTopFrame) return;

    if (!document.getElementById('antigravity-ru-switcher-style')) {
        const style = document.createElement('style');
        style.id = 'antigravity-ru-switcher-style';
        style.textContent = `
#antigravity-ru-switcher {
    position: fixed;
    right: 12px;
    bottom: 10px;
    z-index: 2147483000;
    min-width: 34px;
    height: 22px;
    padding: 0 7px;
    border-radius: 999px;
    border: 1px solid rgba(128, 128, 128, 0.35);
    background: rgba(24, 24, 28, 0.72);
    color: #e8eaed;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    line-height: 20px;
    cursor: pointer;
    opacity: 0.42;
    backdrop-filter: blur(6px);
    transition: opacity 0.16s ease, transform 0.12s ease, border-color 0.16s ease;
    user-select: none;
}
#antigravity-ru-switcher:hover,
#antigravity-ru-switcher:focus-visible {
    opacity: 1;
    border-color: rgba(138, 180, 248, 0.75);
    outline: none;
}
#antigravity-ru-switcher:active {
    transform: scale(0.95);
}
#antigravity-ru-switcher[data-lang="en"] {
    background: rgba(60, 64, 67, 0.72);
    color: #bdc1c6;
}
`;
        (document.head || document.documentElement).appendChild(style);
    }

    if (!document.getElementById('antigravity-ru-switcher')) {
        const btn = document.createElement('button');
        btn.id = 'antigravity-ru-switcher';
        btn.type = 'button';
        btn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            toggleLanguageMode();
        });
        document.body.appendChild(btn);
    }

    updateLangSwitcherPill();
}
