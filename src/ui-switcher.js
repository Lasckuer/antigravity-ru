// Compact RU / EN pill + quick settings popover + Alt+Shift+L hotkey (zero layout thrashing, zero innerHTML XSS)

function broadcastLangToSubframes(lang) {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    try {
        const frames = document.querySelectorAll('iframe');
        for (let i = 0; i < frames.length; i++) {
            try {
                if (frames[i] && frames[i].contentWindow) {
                    frames[i].contentWindow.postMessage({ type: 'ANTIGRAVITY_RU_LANG_SYNC', lang }, '*');
                }
            } catch {}
        }
    } catch {}
}

function broadcastSettingsToSubframes(settings) {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    try {
        const frames = document.querySelectorAll('iframe');
        for (let i = 0; i < frames.length; i++) {
            try {
                if (frames[i] && frames[i].contentWindow) {
                    frames[i].contentWindow.postMessage({ type: 'ANTIGRAVITY_RU_SETTINGS_SYNC', settings }, '*');
                }
            } catch {}
        }
    } catch {}
}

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

    if (persist) {
        broadcastLangToSubframes(lang);
    }

    if (typeof runZenUiDomPass === 'function') {
        runZenUiDomPass();
    }

    updateLangSwitcherPill();
    syncSettingsPanelUi();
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
    const isDev = isRu && typeof getAgySettings === 'function' && getAgySettings().devRussian;
    btn.textContent = isRu ? (isDev ? 'RU·dev' : 'RU') : 'EN';
    btn.setAttribute('data-lang', isRu ? 'ru' : 'en');
    btn.title = isRu
        ? 'Язык: Русский (ЛКМ или Alt+Shift+L → English, ПКМ → настройки)'
        : 'Language: English (click or Alt+Shift+L → Русский, right-click → settings)';
}

function isSettingsPanelOpen() {
    if (typeof document === 'undefined') return false;
    const panel = document.getElementById('antigravity-ru-panel');
    return !!(panel && panel.getAttribute('data-open') === '1');
}

function closeSettingsPanel() {
    if (typeof document === 'undefined') return;
    const panel = document.getElementById('antigravity-ru-panel');
    if (panel) panel.setAttribute('data-open', '0');
}

function toggleSettingsPanel() {
    if (typeof document === 'undefined') return;
    const panel = document.getElementById('antigravity-ru-panel');
    if (!panel) return;
    const nextOpen = panel.getAttribute('data-open') !== '1';
    panel.setAttribute('data-open', nextOpen ? '1' : '0');
    if (nextOpen) syncSettingsPanelUi();
}

function syncSettingsPanelUi() {
    if (typeof document === 'undefined') return;
    updateLangSwitcherPill();
    const cfg = typeof getAgySettings === 'function' ? getAgySettings() : {};

    const syncToggle = (id, checked) => {
        const el = document.getElementById(id);
        if (el) el.setAttribute('aria-checked', checked ? 'true' : 'false');
    };

    syncToggle('agy-ru-opt-devru', Boolean(cfg.devRussian));
    syncToggle('agy-ru-opt-secret', cfg.secretGuard !== false);
    syncToggle('agy-ru-opt-upgrade', Boolean(cfg.hideUpgradeBanner));
    syncToggle('agy-ru-opt-ligatures', cfg.codeLigatures !== false);
    syncToggle('agy-ru-opt-codefold', cfg.codeFolding !== false);
    syncToggle('agy-ru-opt-turnnav', cfg.turnNav !== false);
    syncToggle('agy-ru-opt-collector', typeof window !== 'undefined' && window.__antigravity_ru_collector ? window.__antigravity_ru_collector.isEnabled() : false);

    const widthButtons = document.querySelectorAll('#antigravity-ru-panel [data-chat-width]');
    for (let i = 0; i < widthButtons.length; i++) {
        const b = widthButtons[i];
        b.setAttribute('data-active', b.getAttribute('data-chat-width') === (cfg.chatWidth || 'default') ? '1' : '0');
    }

    const scaleButtons = document.querySelectorAll('#antigravity-ru-panel [data-font-scale]');
    const curScale = cfg.chatFontScale || '100';
    for (let i = 0; i < scaleButtons.length; i++) {
        const b = scaleButtons[i];
        b.setAttribute('data-active', b.getAttribute('data-font-scale') === curScale ? '1' : '0');
    }

    const langButtons = document.querySelectorAll('#antigravity-ru-panel [data-set-lang]');
    const curLang = getSavedLanguage();
    for (let i = 0; i < langButtons.length; i++) {
        const b = langButtons[i];
        b.setAttribute('data-active', b.getAttribute('data-set-lang') === curLang ? '1' : '0');
    }
}

function buildSettingsPanel() {
    const panel = document.createElement('div');
    panel.id = 'antigravity-ru-panel';
    panel.setAttribute('data-open', '0');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Настройки AntiGravity RU');

    const header = document.createElement('div');
    header.className = 'agy-p-header';
    const titleWrap = document.createElement('div');
    titleWrap.className = 'agy-p-title-wrap';
    const title = document.createElement('span');
    title.className = 'agy-p-title';
    title.textContent = 'AntiGravity RU';
    titleWrap.appendChild(title);
    const ver = typeof AGY_RU_VERSION === 'string' && AGY_RU_VERSION ? AGY_RU_VERSION : '';
    if (ver) {
        const verBadge = document.createElement('span');
        verBadge.id = 'agy-ru-version';
        verBadge.className = 'agy-p-ver';
        verBadge.textContent = 'v' + ver;
        verBadge.title = 'Версия AntiGravity RU';
        titleWrap.appendChild(verBadge);
    }
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'agy-p-close';
    closeBtn.textContent = '✕';
    closeBtn.title = 'Закрыть (Esc)';
    closeBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        closeSettingsPanel();
    });
    header.appendChild(titleWrap);
    header.appendChild(closeBtn);
    panel.appendChild(header);

    // Language segmented control
    const langRow = document.createElement('div');
    langRow.className = 'agy-p-row';
    const langLbl = document.createElement('div');
    langLbl.className = 'agy-p-lbl';
    langLbl.textContent = 'Язык (Alt+Shift+L)';
    const langSeg = document.createElement('div');
    langSeg.className = 'agy-p-seg';
    [['ru', 'RU'], ['en', 'EN']].forEach(([code, text]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('data-set-lang', code);
        b.textContent = text;
        b.addEventListener('click', () => applyLanguageMode(code, true));
        langSeg.appendChild(b);
    });
    langRow.appendChild(langLbl);
    langRow.appendChild(langSeg);
    panel.appendChild(langRow);

    const addSwitchRow = (id, label, hint, onToggle) => {
        const row = document.createElement('div');
        row.className = 'agy-p-row';
        const left = document.createElement('div');
        left.className = 'agy-p-text';
        const l = document.createElement('div');
        l.className = 'agy-p-lbl';
        l.textContent = label;
        const h = document.createElement('div');
        h.className = 'agy-p-hint';
        h.textContent = hint;
        left.appendChild(l);
        left.appendChild(h);

        const sw = document.createElement('button');
        sw.type = 'button';
        sw.id = id;
        sw.className = 'agy-p-switch';
        sw.setAttribute('role', 'switch');
        sw.setAttribute('aria-checked', 'false');
        sw.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            onToggle();
        });

        row.appendChild(left);
        row.appendChild(sw);
        panel.appendChild(row);
    };

    addSwitchRow(
        'agy-ru-opt-devru',
        'Dev-русский',
        'Оставлять Commit/Push/Branch/Workspace на EN',
        () => updateAgySettings({ devRussian: !getAgySettings().devRussian }, true)
    );

    addSwitchRow(
        'agy-ru-opt-secret',
        'Секрет-щит',
        'Предупреждать о ключах и токенах в промпте',
        () => updateAgySettings({ secretGuard: !getAgySettings().secretGuard }, true)
    );

    // Chat width segmented control
    const widthRow = document.createElement('div');
    widthRow.className = 'agy-p-row agy-p-row-col';
    const widthLbl = document.createElement('div');
    widthLbl.className = 'agy-p-lbl';
    widthLbl.textContent = 'Ширина чата';
    const widthSeg = document.createElement('div');
    widthSeg.className = 'agy-p-seg agy-p-seg-full';
    [['default', 'Авто'], ['wide', 'Широкий'], ['full', 'Во всю']].forEach(([val, text]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('data-chat-width', val);
        b.textContent = text;
        b.addEventListener('click', () => updateAgySettings({ chatWidth: val }, true));
        widthSeg.appendChild(b);
    });
    widthRow.appendChild(widthLbl);
    widthRow.appendChild(widthSeg);
    panel.appendChild(widthRow);

    // Chat font scale segmented control
    const scaleRow = document.createElement('div');
    scaleRow.className = 'agy-p-row agy-p-row-col';
    const scaleLbl = document.createElement('div');
    scaleLbl.className = 'agy-p-lbl';
    scaleLbl.textContent = 'Шрифт чата';
    const scaleSeg = document.createElement('div');
    scaleSeg.className = 'agy-p-seg agy-p-seg-full';
    [['90', '90%'], ['100', '100%'], ['110', '110%'], ['120', '120%']].forEach(([val, text]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('data-font-scale', val);
        b.textContent = text;
        b.addEventListener('click', () => updateAgySettings({ chatFontScale: val }, true));
        scaleSeg.appendChild(b);
    });
    scaleRow.appendChild(scaleLbl);
    scaleRow.appendChild(scaleSeg);
    panel.appendChild(scaleRow);

    addSwitchRow(
        'agy-ru-opt-codefold',
        'Сворачивать код',
        'Липкая кнопка для блоков от 48 строк',
        () => updateAgySettings({ codeFolding: !getAgySettings().codeFolding }, true)
    );

    addSwitchRow(
        'agy-ru-opt-turnnav',
        'Навигация по чату',
        'Alt+↑ / Alt+↓ переход между промптами',
        () => updateAgySettings({ turnNav: !getAgySettings().turnNav }, true)
    );

    addSwitchRow(
        'agy-ru-opt-ligatures',
        'Лигатуры в коде',
        'Отображать составные символы (===, =>)',
        () => updateAgySettings({ codeLigatures: !getAgySettings().codeLigatures }, true)
    );

    addSwitchRow(
        'agy-ru-opt-upgrade',
        'Скрыть Upgrade',
        'Убрать промо-баннер тарифа (квоты остаются)',
        () => updateAgySettings({ hideUpgradeBanner: !getAgySettings().hideUpgradeBanner }, true)
    );

    addSwitchRow(
        'agy-ru-opt-collector',
        'Сборщик строк (Dev)',
        'Новые непереведённые фразы (Alt+Shift+U)',
        () => {
            if (typeof setCollectorEnabled === 'function') {
                setCollectorEnabled(!(window.__antigravity_ru_collector && window.__antigravity_ru_collector.isEnabled()));
                syncSettingsPanelUi();
            }
        }
    );

    // Local JSON config backup/restore
    const ioRow = document.createElement('div');
    ioRow.className = 'agy-p-io';

    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.id = 'agy-ru-export-cfg';
    exportBtn.className = 'agy-p-io-btn';
    exportBtn.textContent = 'Экспорт JSON';
    exportBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        try {
            const json = exportAgySettingsJson();
            if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'antigravity-ru-settings.json';
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            }
            exportBtn.textContent = 'Сохранено ✓';
            setTimeout(() => { exportBtn.textContent = 'Экспорт JSON'; }, 1500);
        } catch {}
    });

    const importInput = document.createElement('input');
    importInput.type = 'file';
    importInput.accept = '.json,application/json';
    importInput.style.display = 'none';
    importInput.addEventListener('change', () => {
        const file = importInput.files && importInput.files[0];
        if (!file || typeof FileReader === 'undefined') return;
        const reader = new FileReader();
        reader.onload = () => {
            const res = importAgySettingsJson(String(reader.result || ''));
            importBtn.textContent = res.ok ? 'Импортировано ✓' : 'Ошибка JSON';
            setTimeout(() => { importBtn.textContent = 'Импорт JSON'; }, 1800);
        };
        reader.readAsText(file);
        importInput.value = '';
    });

    const importBtn = document.createElement('button');
    importBtn.type = 'button';
    importBtn.id = 'agy-ru-import-cfg';
    importBtn.className = 'agy-p-io-btn';
    importBtn.textContent = 'Импорт JSON';
    importBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        importInput.click();
    });

    ioRow.appendChild(exportBtn);
    ioRow.appendChild(importBtn);
    ioRow.appendChild(importInput);
    panel.appendChild(ioRow);

    return panel;
}

function mountLangSwitcherUi() {
    if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) return;

    // Bind Alt+Shift+L hotkey, Escape handler & cross-frame storage sync
    if (!window.__antigravity_ru_switcher_events) {
        window.__antigravity_ru_switcher_events = true;

        window.addEventListener('keydown', (ev) => {
            if (ev.altKey && ev.shiftKey && !ev.ctrlKey && !ev.metaKey && (ev.code === 'KeyL' || String(ev.key || '').toLowerCase() === 'l')) {
                ev.preventDefault();
                ev.stopPropagation();
                toggleLanguageMode();
                return;
            }
            if (ev.key === 'Escape' && isSettingsPanelOpen()) {
                closeSettingsPanel();
            }
        }, true);

        document.addEventListener('click', (ev) => {
            if (!isSettingsPanelOpen()) return;
            const target = ev && ev.target;
            if (target && target.closest && target.closest('#antigravity-ru-panel, #antigravity-ru-switcher-wrap')) return;
            closeSettingsPanel();
        }, true);

        window.addEventListener('message', (ev) => {
            if (!ev || !ev.data) return;
            // Accept sync strictly from parent/top window (never from untrusted child iframes)
            if (ev.source !== window.parent && ev.source !== window.top) return;
            if (ev.data.type === 'ANTIGRAVITY_RU_LANG_SYNC') {
                const next = ev.data.lang;
                if ((next === 'ru' || next === 'en') && next !== getSavedLanguage()) {
                    applyLanguageMode(next, false);
                }
            } else if (ev.data.type === 'ANTIGRAVITY_RU_SETTINGS_SYNC' && ev.data.settings && typeof ev.data.settings === 'object') {
                updateAgySettings(ev.data.settings, false);
            }
        });

        window.addEventListener('storage', (ev) => {
            if (!ev) return;
            if (ev.key === AGY_LANG_STORAGE_KEY && (ev.newValue === 'ru' || ev.newValue === 'en')) {
                if (ev.newValue !== getSavedLanguage()) {
                    applyLanguageMode(ev.newValue, false);
                }
            } else if (ev.key === AGY_SETTINGS_STORAGE_KEY && ev.newValue) {
                try {
                    updateAgySettings(JSON.parse(ev.newValue), false);
                } catch {}
            }
        });

        window.__antigravity_set_lang = (lang) => applyLanguageMode(lang, true);
        window.__antigravity_toggle_lang = toggleLanguageMode;
        window.__antigravity_ru_version = typeof AGY_RU_VERSION === 'string' ? AGY_RU_VERSION : '';
    }

    // Render compact floating pill + popover only in the top window
    let isTopFrame = true;
    try { isTopFrame = window.self === window.top; } catch { isTopFrame = false; }
    if (!isTopFrame) return;

    if (!document.getElementById('antigravity-ru-switcher-style')) {
        const style = document.createElement('style');
        style.id = 'antigravity-ru-switcher-style';
        style.textContent = `
#antigravity-ru-switcher-wrap {
    position: fixed;
    right: 12px;
    bottom: 10px;
    z-index: 2147483000;
    display: inline-flex;
    align-items: center;
    border-radius: 999px;
    border: 1px solid rgba(128, 128, 128, 0.35);
    background: rgba(24, 24, 28, 0.78);
    backdrop-filter: blur(8px);
    opacity: 0.45;
    transition: opacity 0.16s ease, border-color 0.16s ease;
    user-select: none;
    overflow: hidden;
}
#antigravity-ru-switcher-wrap:hover,
#antigravity-ru-switcher-wrap:focus-within {
    opacity: 1;
    border-color: rgba(138, 180, 248, 0.72);
}
#antigravity-ru-switcher,
#antigravity-ru-gear {
    height: 22px;
    border: none;
    background: transparent;
    color: #e8eaed;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 11px;
    font-weight: 600;
    line-height: 22px;
    cursor: pointer;
    padding: 0 7px;
}
#antigravity-ru-switcher[data-lang="en"] {
    color: #bdc1c6;
}
#antigravity-ru-gear {
    padding: 0 6px 0 4px;
    border-left: 1px solid rgba(255, 255, 255, 0.12);
    font-size: 12px;
    color: #9aa0a6;
}
#antigravity-ru-gear:hover {
    color: #e8eaed;
    background: rgba(255, 255, 255, 0.08);
}
#antigravity-ru-panel {
    position: fixed;
    right: 12px;
    bottom: 38px;
    z-index: 2147483002;
    width: 274px;
    max-height: calc(100vh - 64px);
    overflow-y: auto;
    padding: 10px 12px;
    border-radius: 12px;
    border: 1px solid rgba(138, 180, 248, 0.32);
    background: rgba(24, 25, 30, 0.96);
    color: #e8eaed;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 12px;
    backdrop-filter: blur(12px);
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.48);
    display: none;
    flex-direction: column;
    gap: 10px;
    user-select: none;
}
#antigravity-ru-panel[data-open="1"] {
    display: flex;
}
#antigravity-ru-panel .agy-p-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 6px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}
#antigravity-ru-panel .agy-p-title-wrap {
    display: inline-flex;
    align-items: center;
    gap: 6px;
}
#antigravity-ru-panel .agy-p-title {
    font-weight: 700;
    font-size: 12px;
    letter-spacing: 0.02em;
}
#antigravity-ru-panel .agy-p-ver {
    font-size: 10px;
    font-weight: 600;
    color: #9aa0a6;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 999px;
    padding: 1px 6px;
    line-height: 1.4;
}
#antigravity-ru-panel .agy-p-close {
    border: none;
    background: transparent;
    color: #9aa0a6;
    cursor: pointer;
    font-size: 12px;
    padding: 2px 5px;
    border-radius: 4px;
}
#antigravity-ru-panel .agy-p-close:hover {
    color: #fff;
    background: rgba(255, 255, 255, 0.1);
}
#antigravity-ru-panel .agy-p-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
}
#antigravity-ru-panel .agy-p-row-col {
    flex-direction: column;
    align-items: stretch;
    gap: 5px;
}
#antigravity-ru-panel .agy-p-text {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
}
#antigravity-ru-panel .agy-p-lbl {
    font-size: 12px;
    font-weight: 500;
    color: #e8eaed;
}
#antigravity-ru-panel .agy-p-hint {
    font-size: 10px;
    color: #9aa0a6;
    line-height: 1.25;
}
#antigravity-ru-panel .agy-p-switch {
    position: relative;
    flex-shrink: 0;
    width: 32px;
    height: 18px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    background: rgba(255, 255, 255, 0.12);
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease;
    padding: 0;
}
#antigravity-ru-panel .agy-p-switch::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #e8eaed;
    transition: transform 0.15s ease;
}
#antigravity-ru-panel .agy-p-switch[aria-checked="true"] {
    background: #1a73e8;
    border-color: #8ab4f8;
}
#antigravity-ru-panel .agy-p-switch[aria-checked="true"]::after {
    transform: translateX(14px);
}
#antigravity-ru-panel .agy-p-seg {
    display: inline-flex;
    border-radius: 6px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    overflow: hidden;
}
#antigravity-ru-panel .agy-p-seg-full {
    display: flex;
}
#antigravity-ru-panel .agy-p-seg button {
    flex: 1;
    border: none;
    background: rgba(255, 255, 255, 0.05);
    color: #bdc1c6;
    font-size: 11px;
    font-weight: 600;
    padding: 4px 8px;
    cursor: pointer;
}
#antigravity-ru-panel .agy-p-seg button[data-active="1"] {
    background: #1a73e8;
    color: #fff;
}
#antigravity-ru-panel .agy-p-io {
    display: flex;
    gap: 6px;
    padding-top: 6px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
}
#antigravity-ru-panel .agy-p-io-btn {
    flex: 1;
    border: 1px solid rgba(255, 255, 255, 0.16);
    background: rgba(255, 255, 255, 0.06);
    color: #d2e3fc;
    font-size: 11px;
    font-weight: 600;
    padding: 4px 8px;
    border-radius: 6px;
    cursor: pointer;
}
#antigravity-ru-panel .agy-p-io-btn:hover {
    background: rgba(138, 180, 248, 0.18);
}
`;
        (document.head || document.documentElement).appendChild(style);
    }

    if (!document.getElementById('antigravity-ru-switcher-wrap')) {
        const wrap = document.createElement('div');
        wrap.id = 'antigravity-ru-switcher-wrap';

        const btn = document.createElement('button');
        btn.id = 'antigravity-ru-switcher';
        btn.type = 'button';
        btn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            toggleLanguageMode();
        });
        btn.addEventListener('contextmenu', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            toggleSettingsPanel();
        });

        const gear = document.createElement('button');
        gear.id = 'antigravity-ru-gear';
        gear.type = 'button';
        gear.textContent = '⚙';
        const verSuffix = typeof AGY_RU_VERSION === 'string' && AGY_RU_VERSION ? ` (v${AGY_RU_VERSION})` : '';
        gear.title = `Настройки AntiGravity RU${verSuffix}`;
        gear.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            toggleSettingsPanel();
        });

        wrap.appendChild(btn);
        wrap.appendChild(gear);
        document.body.appendChild(wrap);
    }

    if (!document.getElementById('antigravity-ru-panel')) {
        document.body.appendChild(buildSettingsPanel());
    }

    syncSettingsPanelUi();
}
