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
    if (typeof runPrivacyShieldPass === 'function') {
        runPrivacyShieldPass();
    }
    if (typeof updatePulseDom === 'function') {
        updatePulseDom();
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
    const wrap = document.getElementById('antigravity-ru-switcher-wrap');
    if (wrap) wrap.setAttribute('data-panel-open', '0');
}

const AGY_PANEL_TABS = [
    { id: 'lang', label: 'Язык' },
    { id: 'wallpaper', label: 'Фон' },
    { id: 'visual', label: 'Эффекты' },
    { id: 'appearance', label: 'Вид' },
    { id: 'chat', label: 'Чат' }
];
let activeSettingsTab = 'lang';

function setActiveSettingsTab(tabId, focusTab) {
    if (!AGY_PANEL_TABS.some((t) => t.id === tabId)) return activeSettingsTab;
    activeSettingsTab = tabId;
    if (typeof document === 'undefined') return activeSettingsTab;
    for (let i = 0; i < AGY_PANEL_TABS.length; i++) {
        const t = AGY_PANEL_TABS[i];
        const isSelected = t.id === tabId;
        const tabBtn = document.getElementById(`agy-ru-tab-${t.id}`);
        const pane = document.getElementById(`agy-ru-pane-${t.id}`);
        if (tabBtn) {
            tabBtn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
            tabBtn.tabIndex = isSelected ? 0 : -1;
            if (isSelected && focusTab && typeof tabBtn.focus === 'function') {
                tabBtn.focus();
            }
        }
        if (pane) {
            pane.hidden = !isSelected;
            if (isSelected) {
                pane.removeAttribute('hidden');
            } else {
                pane.setAttribute('hidden', '');
            }
        }
    }
    return activeSettingsTab;
}

function openSettingsPanel(tabId) {
    if (typeof document === 'undefined') return;
    const panel = document.getElementById('antigravity-ru-panel');
    if (!panel) return;
    if (tabId) setActiveSettingsTab(tabId, false);
    panel.setAttribute('data-open', '1');
    const wrap = document.getElementById('antigravity-ru-switcher-wrap');
    if (wrap) wrap.setAttribute('data-panel-open', '1');
    syncSettingsPanelUi();
}

function toggleSettingsPanel() {
    if (typeof document === 'undefined') return;
    const panel = document.getElementById('antigravity-ru-panel');
    if (!panel) return;
    const nextOpen = panel.getAttribute('data-open') !== '1';
    panel.setAttribute('data-open', nextOpen ? '1' : '0');
    const wrap = document.getElementById('antigravity-ru-switcher-wrap');
    if (wrap) wrap.setAttribute('data-panel-open', nextOpen ? '1' : '0');
    if (nextOpen) syncSettingsPanelUi();
}

const AGY_UPDATE_POLL_MS = 30 * 60 * 1000;
const agyUpdateState = {
    status: 'idle', // 'idle' | 'checking' | 'up-to-date' | 'available' | 'installing' | 'error'
    hasUpdate: false,
    latestTag: '',
    latestVersion: '',
    releaseUrl: 'https://github.com/Lasckuer/antigravity-ru/releases/latest',
    canSelfUpdate: false,
    isDevRepo: false,
    error: ''
};
let agyUpdateResetTimer = null;
let agyUpdatePollTimer = null;

function syncUpdaterUi() {
    if (typeof document === 'undefined') return;
    const checkBtn = document.getElementById('agy-ru-check-update');
    const updBtn = document.getElementById('agy-ru-update-btn');
    const gearBtn = document.getElementById('antigravity-ru-gear');

    if (gearBtn) {
        gearBtn.setAttribute('data-has-update', agyUpdateState.hasUpdate ? '1' : '0');
        const verSuffix = typeof AGY_RU_VERSION === 'string' && AGY_RU_VERSION ? ` (v${AGY_RU_VERSION})` : '';
        gearBtn.title = agyUpdateState.hasUpdate && agyUpdateState.latestTag
            ? `Настройки Antigravity RU${verSuffix} — доступно обновление ${agyUpdateState.latestTag}`
            : `Настройки Antigravity RU${verSuffix}`;
    }

    if (updBtn) {
        if (agyUpdateState.hasUpdate && agyUpdateState.latestTag) {
            updBtn.style.display = 'inline-flex';
            if (agyUpdateState.status === 'installing') {
                updBtn.textContent = 'Обновление…';
                updBtn.disabled = true;
            } else {
                updBtn.textContent = `↑ ${agyUpdateState.latestTag}`;
                updBtn.disabled = false;
                updBtn.title = agyUpdateState.canSelfUpdate
                    ? `Доступна новая версия ${agyUpdateState.latestTag} — нажмите, чтобы обновить и перезапустить`
                    : `Доступна новая версия ${agyUpdateState.latestTag} — открыть релиз на GitHub`;
            }
        } else {
            updBtn.style.display = 'none';
            updBtn.disabled = false;
        }
    }

    if (checkBtn) {
        checkBtn.style.display = agyUpdateState.hasUpdate ? 'none' : 'inline-flex';
        checkBtn.setAttribute('data-state', agyUpdateState.status);
        if (agyUpdateState.status === 'checking') {
            checkBtn.textContent = '↻';
            checkBtn.title = 'Проверка обновлений на GitHub…';
            checkBtn.disabled = true;
        } else if (agyUpdateState.status === 'up-to-date') {
            checkBtn.textContent = '✓';
            checkBtn.title = 'Установлена последняя версия';
            checkBtn.disabled = false;
        } else if (agyUpdateState.status === 'error') {
            checkBtn.textContent = '!';
            checkBtn.title = agyUpdateState.error || 'Не удалось проверить обновления';
            checkBtn.disabled = false;
        } else {
            checkBtn.textContent = '↻';
            checkBtn.title = 'Проверить обновления на GitHub';
            checkBtn.disabled = false;
        }
    }
}

async function checkForAgyUpdates(opts) {
    const force = Boolean(opts && opts.force);
    const manual = Boolean(opts && opts.manual);
    const bridge = typeof window !== 'undefined' ? window.__antigravity_ru_updater : null;
    if (!bridge || typeof bridge.check !== 'function') {
        if (manual) {
            agyUpdateState.status = 'error';
            agyUpdateState.error = 'Перепатчите IDE для проверки обновлений';
            syncUpdaterUi();
            clearTimeout(agyUpdateResetTimer);
            agyUpdateResetTimer = setTimeout(() => {
                if (agyUpdateState.status === 'error') {
                    agyUpdateState.status = 'idle';
                    syncUpdaterUi();
                }
            }, 3000);
        }
        return { ok: false, unavailable: true };
    }

    if (agyUpdateState.status === 'checking' || agyUpdateState.status === 'installing') {
        return { ok: false, busy: true };
    }

    agyUpdateState.status = 'checking';
    agyUpdateState.error = '';
    syncUpdaterUi();

    try {
        const res = await bridge.check({ force });
        if (res && res.ok) {
            agyUpdateState.hasUpdate = Boolean(res.hasUpdate);
            agyUpdateState.latestTag = res.latestTag || '';
            agyUpdateState.latestVersion = res.latestVersion || '';
            if (res.releaseUrl) agyUpdateState.releaseUrl = res.releaseUrl;
            agyUpdateState.canSelfUpdate = Boolean(res.canSelfUpdate);
            agyUpdateState.isDevRepo = Boolean(res.isDevRepo);
            agyUpdateState.status = res.hasUpdate ? 'available' : (manual ? 'up-to-date' : 'idle');
            syncUpdaterUi();
            if (!res.hasUpdate && manual) {
                clearTimeout(agyUpdateResetTimer);
                agyUpdateResetTimer = setTimeout(() => {
                    if (agyUpdateState.status === 'up-to-date') {
                        agyUpdateState.status = 'idle';
                        syncUpdaterUi();
                    }
                }, 3200);
            }
            return res;
        }
        agyUpdateState.status = manual ? 'error' : 'idle';
        agyUpdateState.error = (res && res.error) || 'Не удалось проверить обновления';
        syncUpdaterUi();
        if (manual) {
            clearTimeout(agyUpdateResetTimer);
            agyUpdateResetTimer = setTimeout(() => {
                if (agyUpdateState.status === 'error') {
                    agyUpdateState.status = 'idle';
                    syncUpdaterUi();
                }
            }, 3000);
        }
        return res || { ok: false };
    } catch (err) {
        agyUpdateState.status = manual ? 'error' : 'idle';
        agyUpdateState.error = (err && err.message) || 'Нет подключения к GitHub';
        syncUpdaterUi();
        if (manual) {
            clearTimeout(agyUpdateResetTimer);
            agyUpdateResetTimer = setTimeout(() => {
                if (agyUpdateState.status === 'error') {
                    agyUpdateState.status = 'idle';
                    syncUpdaterUi();
                }
            }, 3000);
        }
        return { ok: false, error: agyUpdateState.error };
    }
}

async function triggerAgyUpdateInstall() {
    const bridge = typeof window !== 'undefined' ? window.__antigravity_ru_updater : null;
    const updBtn = typeof document !== 'undefined' ? document.getElementById('agy-ru-update-btn') : null;
    if (!bridge || typeof bridge.install !== 'function') return { ok: false };

    agyUpdateState.status = 'installing';
    syncUpdaterUi();
    try {
        const res = await bridge.install(agyUpdateState.latestTag);
        if (res && res.ok) {
            if (updBtn) updBtn.textContent = 'Перезапуск…';
            return res;
        }
        // Local .git dev repo or missing update.cjs -> open GitHub Release page cleanly
        if (typeof bridge.openRelease === 'function') {
            await bridge.openRelease((res && res.releaseUrl) || agyUpdateState.releaseUrl);
        }
        agyUpdateState.status = 'available';
        syncUpdaterUi();
        if (updBtn) {
            updBtn.textContent = (res && res.dirtyRepo) ? 'Грязный git ↗' : 'Релиз ↗';
            setTimeout(() => syncUpdaterUi(), 2400);
        }
        return res || { ok: false };
    } catch {
        agyUpdateState.status = 'available';
        syncUpdaterUi();
        return { ok: false };
    }
}

function syncSettingsPanelUi() {
    if (typeof document === 'undefined') return;
    updateLangSwitcherPill();
    const cfg = typeof getAgySettings === 'function' ? getAgySettings() : {};

    const wrap = document.getElementById('antigravity-ru-switcher-wrap');
    if (wrap) {
        wrap.setAttribute('data-autohide', cfg.autoHidePill ? '1' : '0');
    }

    const syncToggle = (id, checked) => {
        const el = document.getElementById(id);
        if (el) el.setAttribute('aria-checked', checked ? 'true' : 'false');
    };

    syncToggle('agy-ru-opt-devru', Boolean(cfg.devRussian));
    syncToggle('agy-ru-opt-autoupdate', cfg.autoCheckUpdates !== false);
    syncToggle('agy-ru-opt-secret', cfg.secretGuard !== false);
    syncToggle('agy-ru-opt-upgrade', Boolean(cfg.hideUpgradeBanner));
    syncToggle('agy-ru-opt-ligatures', cfg.codeLigatures !== false);
    syncToggle('agy-ru-opt-codefold', cfg.codeFolding !== false);
    syncToggle('agy-ru-opt-turnnav', cfg.turnNav !== false);
    syncToggle('agy-ru-opt-glow', Boolean(cfg.composerGlow));
    syncToggle('agy-ru-opt-cursorglow', Boolean(cfg.cursorGlow));
    syncToggle('agy-ru-opt-typingsparks', Boolean(cfg.typingSparks));
    syncToggle('agy-ru-opt-tokens', cfg.promptTokens !== false);
    syncToggle('agy-ru-opt-cmdshield', cfg.commandShield !== false);
    syncToggle('agy-ru-opt-privacy', Boolean(cfg.privacyCurtain));
    syncToggle('agy-ru-opt-autohide', Boolean(cfg.autoHidePill));

    const curTheme = cfg.theme || 'default';
    const themeBtns = document.querySelectorAll('#antigravity-ru-panel [data-set-theme]');
    for (let i = 0; i < themeBtns.length; i++) {
        const b = themeBtns[i];
        const active = b.getAttribute('data-set-theme') === curTheme;
        b.setAttribute('data-active', active ? '1' : '0');
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
    }

    const curAccent = cfg.accent || 'blue';
    const accentBtns = document.querySelectorAll('#antigravity-ru-panel [data-set-accent]');
    for (let i = 0; i < accentBtns.length; i++) {
        const b = accentBtns[i];
        const active = b.getAttribute('data-set-accent') === curAccent;
        b.setAttribute('data-active', active ? '1' : '0');
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
    }

    const curWp = cfg.wallpaper || 'none';
    const wpBtns = document.querySelectorAll('#antigravity-ru-panel [data-set-wallpaper]');
    for (let i = 0; i < wpBtns.length; i++) {
        const b = wpBtns[i];
        const active = b.getAttribute('data-set-wallpaper') === curWp;
        b.setAttribute('data-active', active ? '1' : '0');
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
    }

    const wpControls = document.getElementById('agy-ru-wp-controls');
    if (wpControls) {
        wpControls.setAttribute('data-disabled', curWp === 'none' ? '1' : '0');
    }

    const curWpOp = cfg.wallpaperOpacity || '35';
    const wpOpBtns = document.querySelectorAll('#antigravity-ru-panel [data-wp-opacity]');
    for (let i = 0; i < wpOpBtns.length; i++) {
        const b = wpOpBtns[i];
        b.setAttribute('data-active', b.getAttribute('data-wp-opacity') === curWpOp ? '1' : '0');
    }

    const curWpBlur = cfg.wallpaperBlur || '0';
    const wpBlurBtns = document.querySelectorAll('#antigravity-ru-panel [data-wp-blur]');
    for (let i = 0; i < wpBlurBtns.length; i++) {
        const b = wpBlurBtns[i];
        b.setAttribute('data-active', b.getAttribute('data-wp-blur') === curWpBlur ? '1' : '0');
    }

    const wpFileStatus = document.getElementById('agy-ru-wp-file-status');
    const wpClearBtn = document.getElementById('agy-ru-wp-clear');
    const customMeta = typeof readStoredCustomWallpaper === 'function' ? readStoredCustomWallpaper() : null;
    if (wpFileStatus) {
        wpFileStatus.textContent = customMeta && customMeta.name
            ? `Файл: ${customMeta.name}`
            : 'Локально, 0 сети (PNG/JPG/WebP/GIF/MP4)';
    }
    if (wpClearBtn) {
        wpClearBtn.style.display = customMeta ? 'inline-flex' : 'none';
    }

    const curFx = cfg.ambientFx || 'none';
    const fxBtns = document.querySelectorAll('#antigravity-ru-panel [data-set-fx]');
    for (let i = 0; i < fxBtns.length; i++) {
        const b = fxBtns[i];
        const active = b.getAttribute('data-set-fx') === curFx;
        b.setAttribute('data-active', active ? '1' : '0');
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
    }

    const intensityRow = document.getElementById('agy-ru-fx-intensity-row');
    if (intensityRow) {
        intensityRow.setAttribute('data-disabled', curFx === 'none' ? '1' : '0');
    }

    const curIntensity = cfg.ambientIntensity || 'medium';
    const intensityBtns = document.querySelectorAll('#antigravity-ru-panel [data-fx-intensity]');
    for (let i = 0; i < intensityBtns.length; i++) {
        const b = intensityBtns[i];
        b.setAttribute('data-active', b.getAttribute('data-fx-intensity') === curIntensity ? '1' : '0');
    }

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

    syncUpdaterUi();
}

function buildSettingsPanel() {
    const panel = document.createElement('div');
    panel.id = 'antigravity-ru-panel';
    panel.setAttribute('data-open', '0');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-labelledby', 'agy-ru-panel-title');

    const header = document.createElement('div');
    header.className = 'agy-p-header';
    const titleWrap = document.createElement('div');
    titleWrap.className = 'agy-p-title-wrap';
    const title = document.createElement('h2');
    title.id = 'agy-ru-panel-title';
    title.className = 'agy-p-title';
    title.textContent = 'Antigravity RU';
    titleWrap.appendChild(title);
    const ver = typeof AGY_RU_VERSION === 'string' && AGY_RU_VERSION ? AGY_RU_VERSION : '';
    if (ver) {
        const verBadge = document.createElement('span');
        verBadge.id = 'agy-ru-version';
        verBadge.className = 'agy-p-ver';
        verBadge.textContent = 'v' + ver;
        verBadge.title = 'Версия Antigravity RU';
        titleWrap.appendChild(verBadge);
    }
    const checkUpdBtn = document.createElement('button');
    checkUpdBtn.type = 'button';
    checkUpdBtn.id = 'agy-ru-check-update';
    checkUpdBtn.className = 'agy-p-upd-check';
    checkUpdBtn.textContent = '↻';
    checkUpdBtn.title = 'Проверить обновления на GitHub';
    checkUpdBtn.setAttribute('aria-label', 'Проверить обновления');
    checkUpdBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        checkForAgyUpdates({ force: true, manual: true });
    });
    titleWrap.appendChild(checkUpdBtn);

    const updBtn = document.createElement('button');
    updBtn.type = 'button';
    updBtn.id = 'agy-ru-update-btn';
    updBtn.className = 'agy-p-upd-btn';
    updBtn.style.display = 'none';
    updBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        triggerAgyUpdateInstall();
    });
    titleWrap.appendChild(updBtn);
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'agy-p-close';
    closeBtn.textContent = '✕';
    closeBtn.title = 'Закрыть (Esc)';
    closeBtn.setAttribute('aria-label', 'Закрыть настройки');
    closeBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        closeSettingsPanel();
    });
    header.appendChild(titleWrap);
    header.appendChild(closeBtn);
    panel.appendChild(header);

    // Accessible single-row tablist (selection follows focus on ArrowLeft/ArrowRight/Home/End)
    const tablist = document.createElement('div');
    tablist.className = 'agy-p-tabs';
    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute('aria-label', 'Разделы настроек Antigravity RU');

    const panes = {};
    for (let i = 0; i < AGY_PANEL_TABS.length; i++) {
        const tabDef = AGY_PANEL_TABS[i];
        const isInitial = tabDef.id === activeSettingsTab;

        const tabBtn = document.createElement('button');
        tabBtn.type = 'button';
        tabBtn.id = `agy-ru-tab-${tabDef.id}`;
        tabBtn.className = 'agy-p-tab';
        tabBtn.setAttribute('role', 'tab');
        tabBtn.setAttribute('aria-selected', isInitial ? 'true' : 'false');
        tabBtn.setAttribute('data-tab-id', tabDef.id);
        tabBtn.tabIndex = isInitial ? 0 : -1;
        tabBtn.textContent = tabDef.label;
        tabBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            setActiveSettingsTab(tabDef.id, false);
        });
        tabBtn.addEventListener('keydown', (ev) => {
            if (!ev) return;
            const key = ev.key;
            if (key !== 'ArrowRight' && key !== 'ArrowLeft' && key !== 'Home' && key !== 'End') return;
            ev.preventDefault();
            ev.stopPropagation();
            const curIdx = AGY_PANEL_TABS.findIndex((t) => t.id === tabDef.id);
            let nextIdx = curIdx;
            if (key === 'ArrowRight') nextIdx = (curIdx + 1) % AGY_PANEL_TABS.length;
            else if (key === 'ArrowLeft') nextIdx = (curIdx - 1 + AGY_PANEL_TABS.length) % AGY_PANEL_TABS.length;
            else if (key === 'Home') nextIdx = 0;
            else if (key === 'End') nextIdx = AGY_PANEL_TABS.length - 1;
            setActiveSettingsTab(AGY_PANEL_TABS[nextIdx].id, true);
        });
        tablist.appendChild(tabBtn);

        const pane = document.createElement('div');
        pane.id = `agy-ru-pane-${tabDef.id}`;
        pane.className = 'agy-p-pane';
        pane.setAttribute('role', 'tabpanel');
        pane.setAttribute('aria-labelledby', tabBtn.id);
        if (!isInitial) {
            pane.hidden = true;
            pane.setAttribute('hidden', '');
        }
        const inner = document.createElement('div');
        inner.className = 'agy-p-pane-inner';
        pane.appendChild(inner);
        panes[tabDef.id] = { pane, inner };
    }
    panel.appendChild(tablist);

    const panesWrap = document.createElement('div');
    panesWrap.className = 'agy-p-body';
    for (let i = 0; i < AGY_PANEL_TABS.length; i++) {
        panesWrap.appendChild(panes[AGY_PANEL_TABS[i].id].pane);
    }
    panel.appendChild(panesWrap);

    const addSwitchRow = (container, id, label, hint, onToggle) => {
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
        container.appendChild(row);
    };

    // --- Tab 1: Язык ---
    const langPane = panes.lang.inner;

    const langRow = document.createElement('div');
    langRow.className = 'agy-p-row';
    const langText = document.createElement('div');
    langText.className = 'agy-p-text';
    const langLbl = document.createElement('div');
    langLbl.className = 'agy-p-lbl';
    langLbl.textContent = 'Язык интерфейса';
    const langHint = document.createElement('div');
    langHint.className = 'agy-p-hint';
    langHint.textContent = 'Быстрое переключение: Alt+Shift+L';
    langText.appendChild(langLbl);
    langText.appendChild(langHint);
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
    langRow.appendChild(langText);
    langRow.appendChild(langSeg);
    langPane.appendChild(langRow);

    addSwitchRow(
        langPane,
        'agy-ru-opt-devru',
        'Dev-русский',
        'Оставлять Commit/Push/Branch/Workspace на EN',
        () => updateAgySettings({ devRussian: !getAgySettings().devRussian }, true)
    );

    addSwitchRow(
        langPane,
        'agy-ru-opt-autoupdate',
        'Автопроверка обновлений',
        'Проверять новые релизы на GitHub раз в 30 мин',
        () => updateAgySettings({ autoCheckUpdates: getAgySettings().autoCheckUpdates === false }, true)
    );

    // --- Tab 2: Фон (Обои, тема, акцент) ---
    const bgPane = panes.wallpaper.inner;

    const wpSection = document.createElement('div');
    wpSection.className = 'agy-p-row agy-p-row-col';
    const wpLbl = document.createElement('div');
    wpLbl.className = 'agy-p-lbl';
    wpLbl.textContent = 'Живые обои и фон';
    wpSection.appendChild(wpLbl);

    const wpFileInput = document.createElement('input');
    wpFileInput.type = 'file';
    wpFileInput.id = 'agy-ru-wp-file-input';
    wpFileInput.accept = 'image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm';
    wpFileInput.style.display = 'none';
    wpFileInput.addEventListener('change', () => {
        const file = wpFileInput.files && wpFileInput.files[0];
        if (!file || typeof setCustomWallpaperFile !== 'function') return;
        setCustomWallpaperFile(file, () => {
            syncSettingsPanelUi();
        });
        wpFileInput.value = '';
    });

    const wpGrid = document.createElement('div');
    wpGrid.className = 'agy-p-fx-grid';
    const wpList = typeof AGY_WALLPAPER_PRESETS !== 'undefined'
        ? AGY_WALLPAPER_PRESETS
        : [
            { id: 'none', label: 'Нет', hint: 'Чистый фон' },
            { id: 'optical-prism', label: 'Призма-матрица', hint: 'Матрица и аура' },
            { id: 'neural-matrix', label: 'Нейро-матрица', hint: 'Живой ритм ИИ' },
            { id: 'prism-waves', label: 'Жидкая призма', hint: 'Шёлковый неон' },
            { id: 'deep-nebula', label: 'Космос 4K', hint: 'Туманность' },
            { id: 'synth-grid', label: 'Кибер-горизонт', hint: 'Неоновая сетка' },
            { id: 'custom', label: 'Свой файл', hint: 'Фото / GIF / MP4' }
        ];
    wpList.forEach((wp) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.id = `agy-ru-wp-${wp.id}`;
        card.className = wp.id === 'custom'
            ? `agy-p-fx-card agy-p-fx-card-full agy-p-wp-preview-${wp.id}`
            : `agy-p-fx-card agy-p-wp-preview-${wp.id}`;
        card.setAttribute('data-set-wallpaper', wp.id);
        card.setAttribute('aria-pressed', 'false');

        const orb = document.createElement('span');
        orb.className = 'agy-p-fx-orb';
        orb.setAttribute('aria-hidden', 'true');

        const meta = document.createElement('span');
        meta.className = 'agy-p-card-meta';
        const name = document.createElement('span');
        name.className = 'agy-p-card-name';
        name.textContent = wp.label;
        const hint = document.createElement('span');
        hint.className = 'agy-p-card-hint';
        hint.textContent = wp.hint;
        meta.appendChild(name);
        meta.appendChild(hint);

        const check = document.createElement('span');
        check.className = 'agy-p-card-check';
        check.setAttribute('aria-hidden', 'true');
        check.textContent = '✓';

        card.appendChild(orb);
        card.appendChild(meta);
        card.appendChild(check);
        card.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            if (wp.id === 'custom') {
                const hasExisting = typeof readStoredCustomWallpaper === 'function' && readStoredCustomWallpaper();
                if (!hasExisting) {
                    wpFileInput.click();
                    return;
                }
            }
            updateAgySettings({ wallpaper: wp.id }, true);
        });
        wpGrid.appendChild(card);
    });
    wpSection.appendChild(wpGrid);

    const wpActionRow = document.createElement('div');
    wpActionRow.className = 'agy-p-wp-actions';
    const wpPickBtn = document.createElement('button');
    wpPickBtn.type = 'button';
    wpPickBtn.id = 'agy-ru-wp-upload';
    wpPickBtn.className = 'agy-p-io-btn';
    wpPickBtn.textContent = 'Выбрать фото / GIF / MP4';
    wpPickBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        wpFileInput.click();
    });
    const wpClearBtn = document.createElement('button');
    wpClearBtn.type = 'button';
    wpClearBtn.id = 'agy-ru-wp-clear';
    wpClearBtn.className = 'agy-p-io-btn agy-p-io-reset agy-p-wp-clear-btn';
    wpClearBtn.textContent = 'Удалить';
    wpClearBtn.style.display = 'none';
    wpClearBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof clearCustomWallpaper === 'function') clearCustomWallpaper();
    });
    wpActionRow.appendChild(wpPickBtn);
    wpActionRow.appendChild(wpClearBtn);
    wpActionRow.appendChild(wpFileInput);
    wpSection.appendChild(wpActionRow);

    const wpFileStatus = document.createElement('div');
    wpFileStatus.id = 'agy-ru-wp-file-status';
    wpFileStatus.className = 'agy-p-hint';
    wpFileStatus.textContent = 'Локально, 0 сети (PNG/JPG/WebP/GIF/MP4)';
    wpSection.appendChild(wpFileStatus);
    bgPane.appendChild(wpSection);

    const wpControls = document.createElement('div');
    wpControls.id = 'agy-ru-wp-controls';
    wpControls.className = 'agy-p-wp-controls';

    const wpOpCol = document.createElement('div');
    wpOpCol.className = 'agy-p-row agy-p-row-col';
    const wpOpLbl = document.createElement('div');
    wpOpLbl.className = 'agy-p-lbl';
    wpOpLbl.textContent = 'Яркость фона';
    const wpOpSeg = document.createElement('div');
    wpOpSeg.className = 'agy-p-seg agy-p-seg-full';
    [['20', '20%'], ['35', '35%'], ['50', '50%'], ['65', '65%']].forEach(([val, text]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('data-wp-opacity', val);
        b.textContent = text;
        b.addEventListener('click', () => updateAgySettings({ wallpaperOpacity: val }, true));
        wpOpSeg.appendChild(b);
    });
    wpOpCol.appendChild(wpOpLbl);
    wpOpCol.appendChild(wpOpSeg);
    wpControls.appendChild(wpOpCol);

    const wpBlurCol = document.createElement('div');
    wpBlurCol.className = 'agy-p-row agy-p-row-col';
    const wpBlurLbl = document.createElement('div');
    wpBlurLbl.className = 'agy-p-lbl';
    wpBlurLbl.textContent = 'Размытие фона';
    const wpBlurSeg = document.createElement('div');
    wpBlurSeg.className = 'agy-p-seg agy-p-seg-full';
    [['0', '0px'], ['4', '4px'], ['10', '10px'], ['18', '18px']].forEach(([val, text]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('data-wp-blur', val);
        b.textContent = text;
        b.addEventListener('click', () => updateAgySettings({ wallpaperBlur: val }, true));
        wpBlurSeg.appendChild(b);
    });
    wpBlurCol.appendChild(wpBlurLbl);
    wpBlurCol.appendChild(wpBlurSeg);
    wpControls.appendChild(wpBlurCol);
    bgPane.appendChild(wpControls);

    const themeSection = document.createElement('div');
    themeSection.className = 'agy-p-row agy-p-row-col';
    const themeLbl = document.createElement('div');
    themeLbl.className = 'agy-p-lbl';
    themeLbl.textContent = 'Тема интерфейса';
    themeSection.appendChild(themeLbl);

    const themeGrid = document.createElement('div');
    themeGrid.className = 'agy-p-theme-grid';
    const themeIds = typeof AGY_THEME_PRESETS !== 'undefined'
        ? Object.keys(AGY_THEME_PRESETS)
        : ['default', 'obsidian-glass', 'midnight-nebula', 'emerald-terminal', 'warm-night'];
    themeIds.forEach((tid) => {
        const preset = typeof getThemePreset === 'function'
            ? getThemePreset(tid)
            : { id: tid, label: tid, hint: '', preview: ['#0c0d10', '#1a1c23', '#8ab4f8'] };
        const card = document.createElement('button');
        card.type = 'button';
        card.id = `agy-ru-theme-${tid}`;
        card.className = tid === 'default' ? 'agy-p-theme-card agy-p-theme-card-full' : 'agy-p-theme-card';
        card.setAttribute('data-set-theme', tid);
        card.setAttribute('aria-pressed', 'false');

        const swatchBar = document.createElement('span');
        swatchBar.className = 'agy-p-theme-swatch';
        swatchBar.setAttribute('aria-hidden', 'true');
        const cols = preset.preview || ['#0c0d10', '#1a1c23', '#8ab4f8'];
        cols.forEach((hex) => {
            const dot = document.createElement('span');
            dot.className = 'agy-p-theme-dot';
            dot.style.background = hex;
            swatchBar.appendChild(dot);
        });

        const meta = document.createElement('span');
        meta.className = 'agy-p-card-meta';
        const name = document.createElement('span');
        name.className = 'agy-p-card-name';
        name.textContent = preset.label;
        const hint = document.createElement('span');
        hint.className = 'agy-p-card-hint';
        hint.textContent = preset.hint;
        meta.appendChild(name);
        meta.appendChild(hint);

        const check = document.createElement('span');
        check.className = 'agy-p-card-check';
        check.setAttribute('aria-hidden', 'true');
        check.textContent = '✓';

        card.appendChild(swatchBar);
        card.appendChild(meta);
        card.appendChild(check);
        card.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            updateAgySettings({ theme: tid }, true);
        });
        themeGrid.appendChild(card);
    });
    themeSection.appendChild(themeGrid);
    bgPane.appendChild(themeSection);

    const accentRow = document.createElement('div');
    accentRow.className = 'agy-p-row';
    const accentLbl = document.createElement('div');
    accentLbl.className = 'agy-p-lbl';
    accentLbl.textContent = 'Акцентный цвет';
    const swatchWrap = document.createElement('div');
    swatchWrap.className = 'agy-p-swatches';
    swatchWrap.setAttribute('role', 'group');
    swatchWrap.setAttribute('aria-label', 'Выбор акцентного цвета');
    const accentIds = typeof AGY_ACCENT_PALETTES !== 'undefined'
        ? Object.keys(AGY_ACCENT_PALETTES)
        : ['blue', 'violet', 'emerald', 'amber', 'rose', 'cyan'];
    accentIds.forEach((aid) => {
        const pal = typeof getAccentPalette === 'function'
            ? getAccentPalette(aid)
            : { id: aid, label: aid, hex: '#8ab4f8', solid: '#2563eb' };
        const sw = document.createElement('button');
        sw.type = 'button';
        sw.id = `agy-ru-accent-${aid}`;
        sw.className = 'agy-p-swatch';
        sw.setAttribute('data-set-accent', aid);
        sw.setAttribute('aria-label', pal.label);
        sw.setAttribute('aria-pressed', 'false');
        sw.title = pal.label;
        sw.style.background = pal.solid;
        if (typeof sw.style.setProperty === 'function') {
            sw.style.setProperty('--swatch-ring', pal.hex);
        }
        sw.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            updateAgySettings({ accent: aid }, true);
        });
        swatchWrap.appendChild(sw);
    });
    accentRow.appendChild(accentLbl);
    accentRow.appendChild(swatchWrap);
    bgPane.appendChild(accentRow);

    // --- Tab 3: Эффекты (Живая атмосфера, призма, курсор, искры) ---
    const visualPane = panes.visual.inner;

    const fxSection = document.createElement('div');
    fxSection.className = 'agy-p-row agy-p-row-col';
    const fxLbl = document.createElement('div');
    fxLbl.className = 'agy-p-lbl';
    fxLbl.textContent = 'Живая атмосфера (FX)';
    fxSection.appendChild(fxLbl);

    const fxGrid = document.createElement('div');
    fxGrid.className = 'agy-p-fx-grid';
    const fxList = typeof AGY_FX_MODES !== 'undefined'
        ? AGY_FX_MODES
        : [
            { id: 'none', label: 'Выкл', hint: '0% CPU' },
            { id: 'fireflies', label: 'Светлячки', hint: 'Огоньки со шлейфом' },
            { id: 'stardust', label: 'Невесомость', hint: 'Космическая пыль' },
            { id: 'constellation', label: 'Созвездия', hint: 'Нити и звёзды' },
            { id: 'sakura', label: 'Лепестки', hint: 'Неоновый ветер' },
            { id: 'aurora', label: 'Аврора', hint: 'Северное сияние' }
        ];
    fxList.forEach((fx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.id = `agy-ru-fx-${fx.id}`;
        card.className = `agy-p-fx-card agy-p-fx-preview-${fx.id}`;
        card.setAttribute('data-set-fx', fx.id);
        card.setAttribute('aria-pressed', 'false');

        const badge = document.createElement('span');
        badge.className = 'agy-p-fx-orb';
        badge.setAttribute('aria-hidden', 'true');

        const meta = document.createElement('span');
        meta.className = 'agy-p-card-meta';
        const name = document.createElement('span');
        name.className = 'agy-p-card-name';
        name.textContent = fx.label;
        const hint = document.createElement('span');
        hint.className = 'agy-p-card-hint';
        hint.textContent = fx.hint;
        meta.appendChild(name);
        meta.appendChild(hint);

        const check = document.createElement('span');
        check.className = 'agy-p-card-check';
        check.setAttribute('aria-hidden', 'true');
        check.textContent = '✓';

        card.appendChild(badge);
        card.appendChild(meta);
        card.appendChild(check);
        card.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            updateAgySettings({ ambientFx: fx.id }, true);
        });
        fxGrid.appendChild(card);
    });
    fxSection.appendChild(fxGrid);
    visualPane.appendChild(fxSection);

    const intensityRow = document.createElement('div');
    intensityRow.id = 'agy-ru-fx-intensity-row';
    intensityRow.className = 'agy-p-row agy-p-row-col';
    const intensityLbl = document.createElement('div');
    intensityLbl.className = 'agy-p-lbl';
    intensityLbl.textContent = 'Интенсивность FX';
    const intensitySeg = document.createElement('div');
    intensitySeg.className = 'agy-p-seg agy-p-seg-full';
    [['subtle', 'Тихо'], ['medium', 'Средне'], ['vivid', 'Ярко']].forEach(([val, text]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('data-fx-intensity', val);
        b.textContent = text;
        b.addEventListener('click', () => updateAgySettings({ ambientIntensity: val }, true));
        intensitySeg.appendChild(b);
    });
    intensityRow.appendChild(intensityLbl);
    intensityRow.appendChild(intensitySeg);
    visualPane.appendChild(intensityRow);

    addSwitchRow(
        visualPane,
        'agy-ru-opt-glow',
        'Призма поля ввода',
        'Бегущая неоновая аура вокруг рамки промпта',
        () => updateAgySettings({ composerGlow: !getAgySettings().composerGlow }, true)
    );

    addSwitchRow(
        visualPane,
        'agy-ru-opt-cursorglow',
        'Сияние курсора',
        'Мягкий световой шлейф и волны при клике',
        () => updateAgySettings({ cursorGlow: !getAgySettings().cursorGlow }, true)
    );

    addSwitchRow(
        visualPane,
        'agy-ru-opt-typingsparks',
        'Искры при печати',
        'Деликатные искры в чате при наборе и Enter',
        () => updateAgySettings({ typingSparks: !getAgySettings().typingSparks }, true)
    );

    // --- Tab 3: Оформление ---
    const appearPane = panes.appearance.inner;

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
    appearPane.appendChild(widthRow);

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
    appearPane.appendChild(scaleRow);

    addSwitchRow(
        appearPane,
        'agy-ru-opt-ligatures',
        'Лигатуры в коде',
        'Отображать составные символы (===, =>)',
        () => updateAgySettings({ codeLigatures: !getAgySettings().codeLigatures }, true)
    );

    addSwitchRow(
        appearPane,
        'agy-ru-opt-upgrade',
        'Скрыть Upgrade',
        'Убрать промо-баннер тарифа (квоты остаются)',
        () => updateAgySettings({ hideUpgradeBanner: !getAgySettings().hideUpgradeBanner }, true)
    );

    addSwitchRow(
        appearPane,
        'agy-ru-opt-autohide',
        'Скрывать капсулу RU',
        'Приглушать кнопку в углу до наведения',
        () => updateAgySettings({ autoHidePill: !getAgySettings().autoHidePill }, true)
    );

    // --- Tab 4: Чат и защита ---
    const chatPane = panes.chat.inner;

    addSwitchRow(
        chatPane,
        'agy-ru-opt-secret',
        'Секрет-щит',
        'Предупреждать о ключах и токенах в промпте',
        () => updateAgySettings({ secretGuard: !getAgySettings().secretGuard }, true)
    );

    addSwitchRow(
        chatPane,
        'agy-ru-opt-cmdshield',
        'Щит опасных команд ИИ',
        'Подсвечивать рискованные команды в блоках кода',
        () => updateAgySettings({ commandShield: getAgySettings().commandShield === false }, true)
    );

    addSwitchRow(
        chatPane,
        'agy-ru-opt-tokens',
        'Токенометр промпта',
        'Оценка токенов и сжатие шумных логов в 1 клик',
        () => updateAgySettings({ promptTokens: getAgySettings().promptTokens === false }, true)
    );

    addSwitchRow(
        chatPane,
        'agy-ru-opt-privacy',
        'Шторка приватности',
        'Alt+Shift+H — размыть пути, ключи, IP и email',
        () => updateAgySettings({ privacyCurtain: !getAgySettings().privacyCurtain }, true)
    );

    addSwitchRow(
        chatPane,
        'agy-ru-opt-codefold',
        'Сворачивать код',
        'Липкая кнопка для блоков от 48 строк',
        () => updateAgySettings({ codeFolding: !getAgySettings().codeFolding }, true)
    );

    addSwitchRow(
        chatPane,
        'agy-ru-opt-turnnav',
        'Навигация по чату',
        'Alt+↑ / Alt+↓ переход между промптами',
        () => updateAgySettings({ turnNav: !getAgySettings().turnNav }, true)
    );

    // Persistent footer: JSON backup/restore + Reset defaults
    const ioRow = document.createElement('div');
    ioRow.className = 'agy-p-io';

    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.id = 'agy-ru-export-cfg';
    exportBtn.className = 'agy-p-io-btn';
    exportBtn.textContent = 'Экспорт';
    exportBtn.title = 'Сохранить настройки в JSON';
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
            setTimeout(() => { exportBtn.textContent = 'Экспорт'; }, 1500);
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
            importBtn.textContent = res.ok ? 'Загружено ✓' : 'Ошибка JSON';
            setTimeout(() => { importBtn.textContent = 'Импорт'; }, 1800);
        };
        reader.readAsText(file);
        importInput.value = '';
    });

    const importBtn = document.createElement('button');
    importBtn.type = 'button';
    importBtn.id = 'agy-ru-import-cfg';
    importBtn.className = 'agy-p-io-btn';
    importBtn.textContent = 'Импорт';
    importBtn.title = 'Загрузить настройки из JSON';
    importBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        importInput.click();
    });

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.id = 'agy-ru-reset-cfg';
    resetBtn.className = 'agy-p-io-btn agy-p-io-reset';
    resetBtn.textContent = 'Сброс';
    resetBtn.title = 'Сбросить все настройки по умолчанию';
    resetBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof updateAgySettings === 'function' && typeof AGY_DEFAULT_SETTINGS !== 'undefined') {
            updateAgySettings(AGY_DEFAULT_SETTINGS, true);
        }
        resetBtn.textContent = 'Сброшено ✓';
        setTimeout(() => { resetBtn.textContent = 'Сброс'; }, 1400);
    });

    ioRow.appendChild(exportBtn);
    ioRow.appendChild(importBtn);
    ioRow.appendChild(resetBtn);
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
        window.__antigravity_ru_panel = {
            open: openSettingsPanel,
            close: closeSettingsPanel,
            toggle: toggleSettingsPanel,
            setTab: (id) => setActiveSettingsTab(id, false),
            getTab: () => activeSettingsTab,
            checkUpdates: (force) => checkForAgyUpdates({ force: Boolean(force), manual: true }),
            installUpdate: triggerAgyUpdateInstall,
            getUpdateState: () => Object.assign({}, agyUpdateState)
        };
    }

    // Render compact floating pill + popover only in the top window
    let isTopFrame = true;
    try { isTopFrame = window.self === window.top; } catch { isTopFrame = false; }
    if (!isTopFrame) return;

    if (!document.getElementById('antigravity-ru-switcher-style')) {
        const style = document.createElement('style');
        style.id = 'antigravity-ru-switcher-style';
        style.textContent = `
:root {
    --agy-accent: #8ab4f8;
    --agy-accent-solid: #2563eb;
    --agy-accent-rgb: 138, 180, 248;
    --agy-panel-bg: rgba(20, 22, 28, 0.90);
    --agy-panel-border: rgba(138, 180, 248, 0.28);
    --agy-spring: linear(0, 0.012 1%, 0.05 2.2%, 0.19 4.8%, 0.88 15%, 1.07 22%, 1.08 26%, 1.02 36%, 0.99 48%, 1.003 65%, 1);
}
#antigravity-ru-switcher-wrap {
    position: fixed;
    right: 12px;
    bottom: 10px;
    z-index: 2147483000;
    display: inline-flex;
    align-items: center;
    border-radius: 999px;
    border: 1px solid rgba(var(--agy-accent-rgb), 0.28);
    background: var(--agy-panel-bg);
    backdrop-filter: blur(12px) saturate(140%);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    opacity: 0.62;
    transition: opacity 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, transform 0.25s ease-out;
    transition-timing-function: ease, ease, ease, var(--agy-spring);
    user-select: none;
    overflow: hidden;
}
#antigravity-ru-switcher-wrap[data-autohide="1"] {
    opacity: 0.15;
    transform: scale(0.92);
}
#antigravity-ru-switcher-wrap:hover,
#antigravity-ru-switcher-wrap:focus-within,
#antigravity-ru-switcher-wrap[data-panel-open="1"] {
    opacity: 1;
    transform: scale(1);
    border-color: rgba(var(--agy-accent-rgb), 0.78);
    box-shadow: 0 6px 22px rgba(0, 0, 0, 0.45), 0 0 14px rgba(var(--agy-accent-rgb), 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.12);
}
#antigravity-ru-switcher,
#antigravity-ru-gear {
    height: 23px;
    border: none;
    background: transparent;
    color: #e8eaed;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 11px;
    font-weight: 600;
    line-height: 23px;
    cursor: pointer;
    padding: 0 8px;
}
#antigravity-ru-switcher[data-lang="en"] {
    color: #bdc1c6;
}
#antigravity-ru-gear {
    position: relative;
    padding: 0 7px 0 5px;
    border-left: 1px solid rgba(255, 255, 255, 0.12);
    font-size: 12px;
    color: #9aa0a6;
}
#antigravity-ru-gear[data-has-update="1"]::after {
    content: '';
    position: absolute;
    top: 3px;
    right: 4px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #34d399;
    box-shadow: 0 0 6px rgba(52, 211, 153, 0.9);
}
#antigravity-ru-gear:hover {
    color: var(--agy-accent);
    background: rgba(var(--agy-accent-rgb), 0.10);
}
#antigravity-ru-panel {
    position: fixed;
    right: 12px;
    bottom: 42px;
    z-index: 2147483002;
    width: 372px;
    max-height: calc(100vh - 64px);
    overscroll-behavior: contain;
    border-radius: 16px;
    border: 1px solid var(--agy-panel-border);
    background: var(--agy-panel-bg);
    color: #e8eaed;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 12px;
    backdrop-filter: blur(20px) saturate(150%);
    box-shadow: 0 20px 48px rgba(0, 0, 0, 0.62), 0 0 0 1px rgba(255, 255, 255, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.09);
    display: none;
    flex-direction: column;
    overflow: hidden;
    user-select: none;
    opacity: 0;
    transform: translateY(6px) scale(0.985);
    transition: opacity 0.18s ease-out, transform 0.26s ease-out, display 0.18s;
    transition-behavior: allow-discrete;
}
#antigravity-ru-panel[data-open="1"] {
    display: flex;
    opacity: 1;
    transform: translateY(0) scale(1);
}
@starting-style {
    #antigravity-ru-panel[data-open="1"] {
        opacity: 0;
        transform: translateY(8px) scale(0.98);
    }
}
#antigravity-ru-panel .agy-p-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 14px 9px;
    background: linear-gradient(180deg, rgba(var(--agy-accent-rgb), 0.07) 0%, transparent 100%);
}
#antigravity-ru-panel .agy-p-title-wrap {
    display: inline-flex;
    align-items: center;
    gap: 7px;
}
#antigravity-ru-panel .agy-p-title {
    margin: 0;
    font-weight: 700;
    font-size: 13px;
    letter-spacing: 0.01em;
    color: #f1f3f4;
}
#antigravity-ru-panel .agy-p-ver {
    font-size: 10px;
    font-weight: 600;
    color: var(--agy-accent);
    background: rgba(var(--agy-accent-rgb), 0.12);
    border: 1px solid rgba(var(--agy-accent-rgb), 0.24);
    border-radius: 999px;
    padding: 1px 7px;
    line-height: 1.45;
}
#antigravity-ru-panel .agy-p-upd-check {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.05);
    color: #9aa0a6;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    padding: 0;
    transition: color 0.14s ease, background 0.14s ease, border-color 0.14s ease;
}
#antigravity-ru-panel .agy-p-upd-check:hover {
    color: var(--agy-accent);
    border-color: rgba(var(--agy-accent-rgb), 0.45);
    background: rgba(var(--agy-accent-rgb), 0.14);
}
#antigravity-ru-panel .agy-p-upd-check[data-state="up-to-date"] {
    color: #34d399;
    border-color: rgba(52, 211, 153, 0.45);
    background: rgba(52, 211, 153, 0.12);
}
#antigravity-ru-panel .agy-p-upd-check[data-state="error"] {
    color: #f28b82;
    border-color: rgba(242, 139, 130, 0.45);
}
@media (prefers-reduced-motion: no-preference) {
    @keyframes agy-ru-upd-spin {
        to { transform: rotate(360deg); }
    }
    #antigravity-ru-panel .agy-p-upd-check[data-state="checking"] {
        color: var(--agy-accent);
        animation: agy-ru-upd-spin 0.85s linear infinite;
    }
}
#antigravity-ru-panel .agy-p-upd-btn {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    height: 20px;
    padding: 0 8px;
    border-radius: 999px;
    border: 1px solid rgba(52, 211, 153, 0.55);
    background: linear-gradient(135deg, rgba(16, 185, 129, 0.28), rgba(var(--agy-accent-rgb), 0.26));
    color: #ecfdf5;
    font-family: inherit;
    font-size: 10.5px;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 0 0 12px rgba(52, 211, 153, 0.24);
    transition: transform 0.15s ease, filter 0.15s ease, box-shadow 0.15s ease;
}
#antigravity-ru-panel .agy-p-upd-btn:hover:not(:disabled) {
    filter: brightness(1.12);
    transform: translateY(-1px);
    box-shadow: 0 0 16px rgba(52, 211, 153, 0.4);
}
#antigravity-ru-panel .agy-p-upd-btn:disabled {
    opacity: 0.7;
    cursor: default;
}
#antigravity-ru-panel .agy-p-close {
    border: none;
    background: transparent;
    color: #9aa0a6;
    cursor: pointer;
    font-size: 12px;
    padding: 3px 6px;
    border-radius: 7px;
    transition: color 0.14s ease, background 0.14s ease;
}
#antigravity-ru-panel .agy-p-close:hover {
    color: #fff;
    background: rgba(255, 255, 255, 0.1);
}
#antigravity-ru-panel .agy-p-tabs {
    display: flex;
    flex-wrap: nowrap;
    padding: 0 10px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    gap: 2px;
}
#antigravity-ru-panel .agy-p-tab {
    position: relative;
    flex: 1;
    border: none;
    background: transparent;
    color: #9aa0a6;
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 600;
    padding: 7px 4px 8px;
    cursor: pointer;
    white-space: nowrap;
    transition: color 0.14s ease;
}
#antigravity-ru-panel .agy-p-tab:hover {
    color: #e8eaed;
}
#antigravity-ru-panel .agy-p-tab[aria-selected="true"] {
    color: var(--agy-accent);
}
#antigravity-ru-panel .agy-p-tab[aria-selected="true"]::after {
    content: '';
    position: absolute;
    inset: auto 8px 0;
    border-block-end: 2px solid var(--agy-accent);
    border-radius: 2px 2px 0 0;
}
#antigravity-ru-panel .agy-p-body {
    overflow-y: auto;
    overscroll-behavior: contain;
    min-height: 184px;
}
#antigravity-ru-panel .agy-p-pane[hidden] {
    display: none;
}
#antigravity-ru-panel .agy-p-pane-inner {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 13px 14px;
}
#antigravity-ru-panel .agy-p-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
}
#antigravity-ru-panel .agy-p-row[data-disabled="1"] {
    opacity: 0.48;
}
#antigravity-ru-panel .agy-p-row-col {
    flex-direction: column;
    align-items: stretch;
    gap: 7px;
}
#antigravity-ru-panel .agy-p-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
}
#antigravity-ru-panel .agy-p-lbl {
    font-size: 12px;
    font-weight: 500;
    color: #e8eaed;
}
#antigravity-ru-panel .agy-p-hint {
    font-size: 10.5px;
    color: #9aa0a6;
    line-height: 1.3;
}
#antigravity-ru-panel .agy-p-theme-grid,
#antigravity-ru-panel .agy-p-fx-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 7px;
}
#antigravity-ru-panel .agy-p-theme-card,
#antigravity-ru-panel .agy-p-fx-card {
    position: relative;
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 7px 8px;
    border-radius: 10px;
    border: 1px solid rgba(255, 255, 255, 0.11);
    background: rgba(255, 255, 255, 0.035);
    color: #e8eaed;
    font-family: inherit;
    text-align: left;
    cursor: pointer;
    transition: border-color 0.16s ease, background 0.16s ease, transform 0.2s ease-out, box-shadow 0.16s ease;
}
#antigravity-ru-panel .agy-p-theme-card-full,
#antigravity-ru-panel .agy-p-fx-card-full {
    grid-column: 1 / -1;
}
#antigravity-ru-panel .agy-p-theme-card:hover,
#antigravity-ru-panel .agy-p-fx-card:hover {
    background: rgba(255, 255, 255, 0.07);
    border-color: rgba(var(--agy-accent-rgb), 0.45);
    transform: translateY(-1px);
}
#antigravity-ru-panel .agy-p-theme-card[data-active="1"],
#antigravity-ru-panel .agy-p-fx-card[data-active="1"] {
    border-color: var(--agy-accent);
    background: rgba(var(--agy-accent-rgb), 0.13);
    box-shadow: 0 0 0 1px rgba(var(--agy-accent-rgb), 0.35);
}
#antigravity-ru-panel .agy-p-theme-swatch {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 4px;
    border-radius: 7px;
    background: rgba(0, 0, 0, 0.35);
    border: 1px solid rgba(255, 255, 255, 0.12);
    flex-shrink: 0;
}
#antigravity-ru-panel .agy-p-theme-dot {
    width: 5px;
    height: 14px;
    border-radius: 3px;
    display: inline-block;
}
#antigravity-ru-panel .agy-p-fx-orb {
    width: 24px;
    height: 24px;
    border-radius: 8px;
    flex-shrink: 0;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.05);
    position: relative;
}
#antigravity-ru-panel .agy-p-wp-actions {
    display: flex;
    gap: 6px;
}
#antigravity-ru-panel .agy-p-wp-clear-btn {
    flex: 0 0 auto;
    padding: 5px 10px;
}
#antigravity-ru-panel .agy-p-wp-controls {
    display: flex;
    flex-direction: column;
    gap: 10px;
}
#antigravity-ru-panel .agy-p-wp-controls[data-disabled="1"] {
    opacity: 0.45;
}
#antigravity-ru-panel .agy-p-wp-preview-none .agy-p-fx-orb {
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.08) 46%, rgba(255, 255, 255, 0.25) 48%, rgba(255, 255, 255, 0.25) 52%, rgba(255, 255, 255, 0.06) 54%);
}
#antigravity-ru-panel .agy-p-wp-preview-optical-prism .agy-p-fx-orb {
    background:
        radial-gradient(circle at 28% 34%, rgba(255, 255, 255, 0.72) 0 1px, transparent 1.5px),
        radial-gradient(circle at 52% 46%, rgba(var(--agy-accent-rgb), 0.9) 0 1px, transparent 1.5px),
        radial-gradient(circle at 72% 38%, rgba(255, 255, 255, 0.65) 0 1px, transparent 1.5px),
        radial-gradient(circle at 38% 64%, rgba(var(--agy-accent-rgb), 0.95) 0 1.2px, transparent 2px),
        radial-gradient(circle at 64% 68%, rgba(255, 255, 255, 0.85) 0 1.2px, transparent 2px),
        radial-gradient(ellipse at 50% 100%, rgba(var(--agy-accent-rgb), 0.85) 0%, rgba(34, 211, 238, 0.32) 48%, transparent 78%),
        #07080d;
}
#antigravity-ru-panel .agy-p-wp-preview-neural-matrix .agy-p-fx-orb {
    background:
        linear-gradient(180deg, transparent 10%, rgba(52, 211, 153, 0.95) 75%, #d1fae5 82%, transparent 86%) 24% 0 / 2px 100% no-repeat,
        linear-gradient(180deg, transparent 24%, rgba(34, 211, 238, 0.92) 66%, #cffafe 74%, transparent 78%) 52% 0 / 2px 100% no-repeat,
        linear-gradient(180deg, transparent 6%, rgba(167, 139, 250, 0.88) 54%, #ede9fe 60%, transparent 65%) 78% 0 / 2px 100% no-repeat,
        radial-gradient(ellipse at 50% 100%, rgba(16, 185, 129, 0.45) 0%, transparent 72%),
        #050a0b;
}
#antigravity-ru-panel .agy-p-wp-preview-prism-waves .agy-p-fx-orb {
    background:
        linear-gradient(130deg, transparent 15%, rgba(var(--agy-accent-rgb), 0.9) 46%, rgba(34, 211, 238, 0.85) 62%, transparent 88%),
        linear-gradient(220deg, rgba(167, 139, 250, 0.55), #060916);
}
#antigravity-ru-panel .agy-p-wp-preview-deep-nebula .agy-p-fx-orb {
    background:
        radial-gradient(circle at 30% 70%, rgba(var(--agy-accent-rgb), 0.9) 0%, transparent 56%),
        radial-gradient(circle at 72% 30%, rgba(244, 114, 182, 0.72) 0%, transparent 58%),
        radial-gradient(circle at 60% 60%, rgba(255, 255, 255, 0.95) 0%, transparent 12%),
        #050714;
}
#antigravity-ru-panel .agy-p-wp-preview-synth-grid .agy-p-fx-orb {
    background:
        radial-gradient(circle at 50% 48%, rgba(255, 255, 255, 0.95) 0%, rgba(var(--agy-accent-rgb), 0.85) 26%, transparent 52%),
        linear-gradient(180deg, #07091b 0%, rgba(var(--agy-accent-rgb), 0.42) 55%, #090b18 56%, rgba(var(--agy-accent-rgb), 0.32) 100%);
}
#antigravity-ru-panel .agy-p-wp-preview-custom .agy-p-fx-orb {
    background:
        radial-gradient(circle at 32% 32%, rgba(255, 255, 255, 0.85) 0%, transparent 22%),
        linear-gradient(155deg, rgba(var(--agy-accent-rgb), 0.35) 0%, rgba(16, 18, 28, 0.95) 55%, rgba(var(--agy-accent-rgb), 0.55) 100%);
}
#antigravity-ru-panel .agy-p-fx-preview-none .agy-p-fx-orb {
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.08) 46%, rgba(255, 255, 255, 0.25) 48%, rgba(255, 255, 255, 0.25) 52%, rgba(255, 255, 255, 0.06) 54%);
}
#antigravity-ru-panel .agy-p-fx-preview-fireflies .agy-p-fx-orb {
    background:
        radial-gradient(circle at 32% 35%, rgba(255, 240, 178, 0.95) 0%, rgba(255, 224, 130, 0.45) 28%, transparent 55%),
        radial-gradient(circle at 70% 68%, rgba(var(--agy-accent-rgb), 0.95) 0%, rgba(var(--agy-accent-rgb), 0.4) 30%, transparent 60%),
        #0b0d14;
}
#antigravity-ru-panel .agy-p-fx-preview-stardust .agy-p-fx-orb {
    background:
        radial-gradient(circle at 28% 72%, rgba(255, 255, 255, 0.9) 0%, transparent 25%),
        radial-gradient(circle at 65% 30%, rgba(var(--agy-accent-rgb), 0.95) 0%, transparent 32%),
        radial-gradient(circle at 78% 76%, rgba(255, 255, 255, 0.7) 0%, transparent 20%),
        linear-gradient(180deg, rgba(var(--agy-accent-rgb), 0.22), #090b13);
}
#antigravity-ru-panel .agy-p-fx-preview-constellation .agy-p-fx-orb {
    background:
        radial-gradient(circle at 26% 30%, #ffffff 0%, rgba(var(--agy-accent-rgb), 0.75) 18%, transparent 34%),
        radial-gradient(circle at 74% 36%, #ffffff 0%, rgba(var(--agy-accent-rgb), 0.75) 18%, transparent 34%),
        radial-gradient(circle at 50% 76%, #ffffff 0%, rgba(var(--agy-accent-rgb), 0.75) 18%, transparent 34%),
        linear-gradient(145deg, transparent 46%, rgba(var(--agy-accent-rgb), 0.45) 49%, rgba(var(--agy-accent-rgb), 0.45) 51%, transparent 54%),
        linear-gradient(35deg, transparent 46%, rgba(var(--agy-accent-rgb), 0.38) 49%, rgba(var(--agy-accent-rgb), 0.38) 51%, transparent 54%),
        #070a14;
}
#antigravity-ru-panel .agy-p-fx-preview-sakura .agy-p-fx-orb {
    background:
        radial-gradient(ellipse 5px 3px at 34% 36%, rgba(253, 164, 195, 0.95) 0%, transparent 72%),
        radial-gradient(ellipse 4px 2.5px at 68% 66%, rgba(244, 114, 182, 0.9) 0%, transparent 75%),
        radial-gradient(ellipse 3.5px 2px at 66% 28%, rgba(255, 232, 240, 0.85) 0%, transparent 72%),
        linear-gradient(135deg, rgba(244, 114, 182, 0.16), #110912);
}
#antigravity-ru-panel .agy-p-fx-preview-aurora .agy-p-fx-orb {
    background:
        radial-gradient(ellipse at 30% 25%, rgba(var(--agy-accent-rgb), 0.85) 0%, transparent 65%),
        radial-gradient(ellipse at 75% 75%, rgba(167, 243, 208, 0.55) 0%, transparent 68%),
        #080c15;
}
#antigravity-ru-panel .agy-p-card-meta {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
    flex: 1;
}
#antigravity-ru-panel .agy-p-card-name {
    font-size: 11.5px;
    font-weight: 600;
    color: #f1f3f4;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
#antigravity-ru-panel .agy-p-card-hint {
    font-size: 10px;
    color: #9aa0a6;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
#antigravity-ru-panel .agy-p-card-check {
    font-size: 11px;
    font-weight: 700;
    color: var(--agy-accent);
    opacity: 0;
    flex-shrink: 0;
    transition: opacity 0.14s ease;
}
#antigravity-ru-panel .agy-p-theme-card[data-active="1"] .agy-p-card-check,
#antigravity-ru-panel .agy-p-fx-card[data-active="1"] .agy-p-card-check {
    opacity: 1;
}
#antigravity-ru-panel .agy-p-swatches {
    display: inline-flex;
    align-items: center;
    gap: 7px;
}
#antigravity-ru-panel .agy-p-swatch {
    position: relative;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 2px solid rgba(255, 255, 255, 0.18);
    cursor: pointer;
    padding: 0;
    forced-color-adjust: none;
    transition: transform 0.2s ease-out, border-color 0.14s ease, box-shadow 0.14s ease;
}
#antigravity-ru-panel .agy-p-swatch:hover {
    transform: scale(1.12);
    border-color: rgba(255, 255, 255, 0.65);
}
#antigravity-ru-panel .agy-p-swatch[data-active="1"] {
    border-color: #ffffff;
    box-shadow: 0 0 0 2px var(--swatch-ring, var(--agy-accent));
}
#antigravity-ru-panel .agy-p-swatch[data-active="1"]::after {
    content: '✓';
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #ffffff;
    font-size: 11px;
    font-weight: 800;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.7);
}
#antigravity-ru-panel .agy-p-switch {
    position: relative;
    flex-shrink: 0;
    width: 34px;
    height: 19px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    background: rgba(255, 255, 255, 0.12);
    cursor: pointer;
    transition: background 0.16s ease, border-color 0.16s ease;
    padding: 0;
}
#antigravity-ru-panel .agy-p-switch::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: #e8eaed;
    transition: transform 0.26s ease-out;
    transition-timing-function: var(--agy-spring);
}
#antigravity-ru-panel .agy-p-switch[aria-checked="true"] {
    background: var(--agy-accent-solid);
    border-color: var(--agy-accent);
}
#antigravity-ru-panel .agy-p-switch[aria-checked="true"]::after {
    transform: translateX(15px);
}
#antigravity-ru-panel .agy-p-seg {
    display: inline-flex;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.15);
    overflow: hidden;
    flex-shrink: 0;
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
    padding: 5px 9px;
    cursor: pointer;
    transition: background 0.14s ease, color 0.14s ease;
}
#antigravity-ru-panel .agy-p-seg button:hover {
    background: rgba(255, 255, 255, 0.1);
}
#antigravity-ru-panel .agy-p-seg button[data-active="1"] {
    background: var(--agy-accent-solid);
    color: #fff;
}
#antigravity-ru-panel .agy-p-io {
    display: flex;
    gap: 6px;
    padding: 9px 14px 11px;
    border-top: 1px solid rgba(255, 255, 255, 0.09);
    background: rgba(255, 255, 255, 0.02);
}
#antigravity-ru-panel .agy-p-io-btn {
    flex: 1;
    border: 1px solid rgba(255, 255, 255, 0.15);
    background: rgba(255, 255, 255, 0.05);
    color: #d2e3fc;
    font-size: 11px;
    font-weight: 600;
    padding: 5px 8px;
    border-radius: 8px;
    cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease;
}
#antigravity-ru-panel .agy-p-io-btn:hover {
    background: rgba(var(--agy-accent-rgb), 0.18);
    border-color: rgba(var(--agy-accent-rgb), 0.45);
}
#antigravity-ru-panel .agy-p-io-reset {
    color: #f28b82;
    border-color: rgba(242, 139, 130, 0.25);
}
#antigravity-ru-panel .agy-p-io-reset:hover {
    background: rgba(242, 139, 130, 0.15);
    border-color: rgba(242, 139, 130, 0.48);
}
@media (prefers-reduced-motion: reduce) {
    #antigravity-ru-switcher-wrap,
    #antigravity-ru-panel,
    #antigravity-ru-panel .agy-p-switch::after,
    #antigravity-ru-panel .agy-p-theme-card,
    #antigravity-ru-panel .agy-p-fx-card,
    #antigravity-ru-panel .agy-p-swatch {
        transition: none;
    }
}
@media (forced-colors: active) {
    #antigravity-ru-panel,
    #antigravity-ru-switcher-wrap {
        backdrop-filter: none;
        border: 2px solid CanvasText;
    }
    #antigravity-ru-panel .agy-p-theme-card[data-active="1"],
    #antigravity-ru-panel .agy-p-fx-card[data-active="1"] {
        outline: 2px solid Highlight;
    }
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
        gear.title = `Настройки Antigravity RU${verSuffix}`;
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

    // Schedule non-blocking GitHub release checks via allowlisted Electron main-process bridge
    if (!agyUpdatePollTimer && typeof window !== 'undefined' && window.__antigravity_ru_updater) {
        setTimeout(() => {
            if (typeof getAgySettings === 'function' && getAgySettings().autoCheckUpdates !== false) {
                checkForAgyUpdates({ force: false, manual: false });
            }
        }, 4000);
        agyUpdatePollTimer = setInterval(() => {
            if (typeof document !== 'undefined' && document.hidden) return;
            if (typeof getAgySettings === 'function' && getAgySettings().autoCheckUpdates !== false) {
                checkForAgyUpdates({ force: false, manual: false });
            }
        }, AGY_UPDATE_POLL_MS);
    }
}
