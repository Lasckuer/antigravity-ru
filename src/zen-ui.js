// Lightweight adaptive UI & Workbench UX tweaks (100% local, pure DOM/CSS):
//   1. Chat column width (resolves real computed max-width ancestors of chat & composer)
//   2. Hide promotional Upgrade banner (preserves "View usage" & model list)
//   3. Chat font scale (90% / 100% / 110% / 120%) & code ligatures toggle
//   4. Sticky fold/unfold header for long code blocks (>= 48 lines, manual only — never auto-truncated)
//   5. Turn navigation hotkeys (Alt+ArrowUp / Alt+ArrowDown) between user prompts
// Zero idle observer overhead when all DOM-scanning options are off.

const UPGRADE_CTA_RE = /^(?:upgrade(?:\s+to\s+(?:google\s+)?ai\s+(?:ultra|pro|plus))?|get\s+(?:google\s+)?ai\s+(?:ultra|pro)|see\s+plans|перейти\s+на\s+(?:google\s+)?ai\s+(?:ultra|pro|plus)|обновить\s+до\s+(?:google\s+)?ai\s+(?:ultra|pro|plus)|улучшить\s+тариф|обновить\s+тариф)$/i;

const UPGRADE_PROTECTED_NEIGHBOR_RE = /view\s+usage|просмотр\s+использования|gemini\s+\d|claude\s+|orchestrator|выберите\s+модель|choose\s+model|sign\s+out|выйти\s+из\s+аккаунта/i;

const CODE_FOLD_MIN_LINES = 48;

let zenUiObserver = null;
let zenUiScanTimer = null;
let zenUiClickBound = false;
let turnNavHotkeyBound = false;
let lastTurnNavIndex = -1;
let turnFocusTimer = null;

function clearChatWidthMarkers() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    const marked = document.querySelectorAll('[data-agy-ru-wide="1"]');
    for (let i = 0; i < marked.length; i++) {
        marked[i].removeAttribute('data-agy-ru-wide');
    }
}

function markChatWidthAncestors(enabled) {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    if (!enabled) {
        clearChatWidthMarkers();
        return;
    }

    const anchors = document.querySelectorAll(
        '[data-testid="agent-response"], [data-testid="user-message-content"], [data-bubble-side="agent"], .prose, textarea, [contenteditable="true"]'
    );
    const getCS = typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
        ? window.getComputedStyle.bind(window)
        : null;

    for (let i = 0; i < anchors.length; i++) {
        const anchor = anchors[i];
        if (!anchor || anchor.nodeType !== 1) continue;
        if (anchor.closest && anchor.closest('#antigravity-ru-panel, #antigravity-ru-switcher-wrap, #antigravity-ru-collector, #antigravity-ru-secret-banner, [role="dialog"], [role="menu"], [role="listbox"], .monaco-editor, .xterm, .terminal-container, aside, nav')) {
            continue;
        }

        let el = anchor;
        for (let depth = 0; depth < 12 && el && el !== document.body && el !== document.documentElement; depth++) {
            const tag = el.tagName;
            if (tag === 'ASIDE' || tag === 'NAV' || tag === 'HEADER') break;
            const role = el.getAttribute && el.getAttribute('role');
            if (role === 'dialog' || role === 'menu' || role === 'listbox' || role === 'navigation') break;

            let isConstrainedColumn = false;
            const cls = typeof el.className === 'string' ? el.className : '';
            if (/\bmax-w-(?:xl|2xl|3xl|4xl|5xl|\[[^\]]+\])\b/.test(cls)) {
                isConstrainedColumn = true;
            } else if (getCS) {
                try {
                    const cs = getCS(el);
                    if (cs && cs.display !== 'inline' && cs.maxWidth && cs.maxWidth.endsWith('px')) {
                        const px = parseFloat(cs.maxWidth);
                        if (px >= 420 && px <= 1150) {
                            isConstrainedColumn = true;
                        }
                    }
                } catch {}
            }

            if (isConstrainedColumn) {
                el.setAttribute('data-agy-ru-wide', '1');
            }
            el = el.parentElement;
        }
    }
}

function clearUpgradeBannerMarkers() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    const marked = document.querySelectorAll('[data-agy-ru-upgrade-hidden="1"]');
    for (let i = 0; i < marked.length; i++) {
        marked[i].removeAttribute('data-agy-ru-upgrade-hidden');
    }
}

function markUpgradeBanners(enabled) {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    if (!enabled) {
        clearUpgradeBannerMarkers();
        return;
    }

    const clickables = document.querySelectorAll('button, a, [role="button"]');
    for (let i = 0; i < clickables.length; i++) {
        const el = clickables[i];
        if (!el || el.nodeType !== 1) continue;
        if (el.closest && el.closest('#antigravity-ru-panel, #antigravity-ru-switcher-wrap, #antigravity-ru-collector, #antigravity-ru-secret-banner')) {
            continue;
        }

        const txt = normalizeText(el.textContent || '');
        const orig = normalizeText((el.getAttribute && el.getAttribute('data-original-text')) || '');
        if (!UPGRADE_CTA_RE.test(txt) && !UPGRADE_CTA_RE.test(orig)) {
            continue;
        }

        // Climb up to the compact promo footer/card containing the Upgrade CTA,
        // stopping strictly before any container that holds "View usage" or the model list.
        let target = el;
        let parent = el.parentElement;
        for (let depth = 0; depth < 4 && parent && parent !== document.body && parent !== document.documentElement; depth++) {
            const pTag = parent.tagName;
            const pRole = parent.getAttribute && parent.getAttribute('role');
            if (pTag === 'MAIN' || pTag === 'NAV' || pTag === 'ASIDE' || pRole === 'menu' || pRole === 'listbox' || pRole === 'dialog') {
                break;
            }
            const pText = normalizeText(parent.textContent || '');
            if (pText.length > 260 || UPGRADE_PROTECTED_NEIGHBOR_RE.test(pText)) {
                break;
            }
            if (typeof parent.getBoundingClientRect === 'function') {
                try {
                    const rect = parent.getBoundingClientRect();
                    if (rect && rect.height > 160) break;
                } catch {}
            }
            target = parent;
            parent = parent.parentElement;
        }

        target.setAttribute('data-agy-ru-upgrade-hidden', '1');
    }
}

function clearCodeFoldingControls() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    const bars = document.querySelectorAll('.agy-ru-code-fold-bar');
    for (let i = 0; i < bars.length; i++) {
        if (bars[i] && typeof bars[i].remove === 'function') bars[i].remove();
    }
    const pres = document.querySelectorAll('[data-agy-ru-code-foldable="1"]');
    for (let i = 0; i < pres.length; i++) {
        pres[i].removeAttribute('data-agy-ru-code-foldable');
        pres[i].removeAttribute('data-agy-ru-code-folded');
    }
}

function countCodeLines(preEl) {
    if (!preEl) return 0;
    const codeEl = (preEl.querySelector && preEl.querySelector('code')) || preEl;
    const text = codeEl.textContent || '';
    if (!text) return 0;
    let lines = 1;
    for (let i = 0; i < text.length; i++) {
        if (text.charCodeAt(i) === 10) lines++;
    }
    if (text.endsWith('\n') && lines > 1) lines--;
    return lines;
}

function updateCodeFoldButtonLabel(btn, folded, lineCount) {
    const isRu = typeof isEnglishMode === 'function' ? !isEnglishMode() : true;
    if (isRu) {
        const unit = typeof pluralizeRu === 'function' ? pluralizeRu(lineCount, 'строка', 'строки', 'строк') : 'строк';
        btn.textContent = folded ? `▸ Развернуть код (${lineCount} ${unit})` : `▾ Свернуть код (${lineCount} ${unit})`;
    } else {
        btn.textContent = folded ? `▸ Expand code (${lineCount} lines)` : `▾ Fold code (${lineCount} lines)`;
    }
}

function enhanceCodeBlocks(enabled) {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    if (!enabled) {
        clearCodeFoldingControls();
        return;
    }

    const pres = document.querySelectorAll('pre');
    for (let i = 0; i < pres.length; i++) {
        const pre = pres[i];
        if (!pre || pre.nodeType !== 1) continue;
        if (pre.closest && pre.closest('#antigravity-ru-panel, #antigravity-ru-switcher-wrap, #antigravity-ru-collector, #antigravity-ru-secret-banner, .monaco-editor, .xterm, .terminal-container, [role="dialog"]')) {
            continue;
        }
        const lineCount = countCodeLines(pre);
        if (lineCount < CODE_FOLD_MIN_LINES) continue;

        if (pre.getAttribute('data-agy-ru-code-foldable') === '1') {
            const existingBtn = pre.querySelector && pre.querySelector('.agy-ru-code-fold-btn');
            if (existingBtn) {
                updateCodeFoldButtonLabel(existingBtn, pre.getAttribute('data-agy-ru-code-folded') === '1', lineCount);
            }
            continue;
        }

        pre.setAttribute('data-agy-ru-code-foldable', '1');
        pre.setAttribute('data-agy-ru-code-folded', '0');

        const bar = document.createElement('div');
        bar.className = 'agy-ru-code-fold-bar';
        bar.setAttribute('data-agy-no-translate', '1');

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'agy-ru-code-fold-btn';
        updateCodeFoldButtonLabel(btn, false, lineCount);

        btn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const nextFolded = pre.getAttribute('data-agy-ru-code-folded') !== '1';
            pre.setAttribute('data-agy-ru-code-folded', nextFolded ? '1' : '0');
            updateCodeFoldButtonLabel(btn, nextFolded, countCodeLines(pre));
        });

        bar.appendChild(btn);
        if (pre.firstChild && typeof pre.insertBefore === 'function') {
            pre.insertBefore(bar, pre.firstChild);
        } else if (typeof pre.appendChild === 'function') {
            pre.appendChild(bar);
        }
    }
}

function getChatTurnElements() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return [];
    const primary = document.querySelectorAll('[data-testid="user-message-content"]');
    if (primary && primary.length > 0) return Array.from(primary);
    const fallback = document.querySelectorAll('[data-bubble-side="user"]');
    return fallback ? Array.from(fallback) : [];
}

function navigateChatTurn(direction) {
    const turns = getChatTurnElements();
    if (!turns.length) return null;

    const dir = direction < 0 ? -1 : 1;
    let nextIdx;

    if (lastTurnNavIndex >= 0 && lastTurnNavIndex < turns.length) {
        nextIdx = Math.max(0, Math.min(turns.length - 1, lastTurnNavIndex + dir));
    } else {
        // Pick relative to viewport middle if available, otherwise start from the latest turn
        let currentIdx = turns.length - 1;
        if (typeof window !== 'undefined' && typeof window.innerHeight === 'number' && window.innerHeight > 0) {
            const mid = window.innerHeight * 0.45;
            let bestDist = Infinity;
            for (let i = 0; i < turns.length; i++) {
                if (typeof turns[i].getBoundingClientRect === 'function') {
                    const rect = turns[i].getBoundingClientRect();
                    const dist = Math.abs(rect.top - mid);
                    if (dist < bestDist) {
                        bestDist = dist;
                        currentIdx = i;
                    }
                }
            }
        }
        nextIdx = Math.max(0, Math.min(turns.length - 1, currentIdx + dir));
    }

    lastTurnNavIndex = nextIdx;
    const target = turns[nextIdx];
    if (!target) return null;

    if (typeof target.scrollIntoView === 'function') {
        try {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch {
            try { target.scrollIntoView(); } catch {}
        }
    }

    if (turnFocusTimer) clearTimeout(turnFocusTimer);
    if (typeof document !== 'undefined' && document.querySelectorAll) {
        const prevFocused = document.querySelectorAll('[data-agy-ru-turn-focus="1"]');
        for (let i = 0; i < prevFocused.length; i++) {
            prevFocused[i].removeAttribute('data-agy-ru-turn-focus');
        }
    }
    target.setAttribute('data-agy-ru-turn-focus', '1');
    turnFocusTimer = setTimeout(() => {
        turnFocusTimer = null;
        try { target.removeAttribute('data-agy-ru-turn-focus'); } catch {}
    }, 900);

    return target;
}

function bindTurnNavHotkey() {
    if (turnNavHotkeyBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    turnNavHotkeyBound = true;
    window.addEventListener('keydown', (ev) => {
        if (!ev || !ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
        if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return;
        const cfg = typeof getAgySettings === 'function' ? getAgySettings() : {};
        if (cfg.turnNav === false) return;
        // Do not hijack Alt+Up/Down inside Monaco code editor or terminal
        const t = ev.target;
        if (t && t.closest && t.closest('.monaco-editor, .xterm, .terminal-container, [role="menu"], [role="listbox"]')) {
            return;
        }
        const moved = navigateChatTurn(ev.key === 'ArrowUp' ? -1 : 1);
        if (moved) {
            ev.preventDefault();
            ev.stopPropagation();
        }
    }, true);
}

function runZenUiDomPass(cfg) {
    const settings = cfg || (typeof getAgySettings === 'function' ? getAgySettings() : {});
    const wideOn = settings.chatWidth === 'wide' || settings.chatWidth === 'full';
    const hideUpgradeOn = Boolean(settings.hideUpgradeBanner);
    const codeFoldingOn = settings.codeFolding !== false;
    markChatWidthAncestors(wideOn);
    markUpgradeBanners(hideUpgradeOn);
    enhanceCodeBlocks(codeFoldingOn);
}

function scheduleZenUiPass(delayMs) {
    if (zenUiScanTimer) clearTimeout(zenUiScanTimer);
    zenUiScanTimer = setTimeout(() => {
        zenUiScanTimer = null;
        runZenUiDomPass();
    }, typeof delayMs === 'number' ? delayMs : 120);
}

function syncZenUiObserver(needsObserver) {
    if (typeof document === 'undefined' || !document.body) return;

    if (!needsObserver) {
        if (zenUiObserver) {
            try { zenUiObserver.disconnect(); } catch {}
            zenUiObserver = null;
        }
        if (zenUiScanTimer) {
            clearTimeout(zenUiScanTimer);
            zenUiScanTimer = null;
        }
        return;
    }

    if (!zenUiClickBound) {
        zenUiClickBound = true;
        document.addEventListener('click', () => {
            const cfg = typeof getAgySettings === 'function' ? getAgySettings() : {};
            if (cfg.hideUpgradeBanner || cfg.chatWidth === 'wide' || cfg.chatWidth === 'full' || cfg.codeFolding !== false) {
                scheduleZenUiPass(60);
            }
        }, true);
    }

    if (!zenUiObserver && typeof MutationObserver !== 'undefined') {
        zenUiObserver = new MutationObserver((mutations) => {
            for (let i = 0; i < mutations.length; i++) {
                if (mutations[i].addedNodes && mutations[i].addedNodes.length > 0) {
                    scheduleZenUiPass(100);
                    return;
                }
            }
        });
        try {
            zenUiObserver.observe(document.body, { childList: true, subtree: true });
        } catch {}
    }
}

function applyZenUiStyles(settings) {
    if (typeof document === 'undefined') return;
    bindTurnNavHotkey();

    const cfg = settings || (typeof getAgySettings === 'function' ? getAgySettings() : {});
    const styleId = 'antigravity-ru-zen-style';
    let style = document.getElementById(styleId);

    const wideOn = cfg.chatWidth === 'wide' || cfg.chatWidth === 'full';
    const hideUpgradeOn = Boolean(cfg.hideUpgradeBanner);
    const fontScale = cfg.chatFontScale && cfg.chatFontScale !== '100' ? String(cfg.chatFontScale) : '';
    const disableLigatures = cfg.codeLigatures === false;
    const codeFoldingOn = cfg.codeFolding !== false;
    const turnNavOn = cfg.turnNav !== false;
    const rules = [];

    if (wideOn) {
        const maxWidth = cfg.chatWidth === 'full' ? 'calc(100% - 32px)' : '1120px';
        rules.push(`
/* Antigravity RU: adaptive chat column width */
[data-agy-ru-wide="1"] {
    max-width: ${maxWidth} !important;
    width: 100% !important;
}
`);
    }

    if (hideUpgradeOn) {
        rules.push(`
/* Antigravity RU: hide promotional Upgrade banners (keeps View usage & model list intact) */
[data-agy-ru-upgrade-hidden="1"],
[data-testid="upgrade-banner"],
[data-testid="upgrade-cta"],
[data-testid="plan-upgrade-banner"] {
    display: none !important;
}
`);
    }

    if (fontScale) {
        rules.push(`
/* Antigravity RU: chat typography scale */
[data-testid="agent-response"],
[data-testid="user-message-content"],
[data-bubble-side="agent"],
[data-bubble-side="user"],
.prose {
    font-size: ${fontScale}% !important;
}
`);
    }

    if (disableLigatures) {
        rules.push(`
/* Antigravity RU: disable code ligatures */
code, pre, .code-block, .monaco-editor {
    font-variant-ligatures: none !important;
    font-feature-settings: "liga" 0, "calt" 0 !important;
}
`);
    }

    if (codeFoldingOn) {
        rules.push(`
/* Antigravity RU: sticky header & manual folding for long code blocks (>= ${CODE_FOLD_MIN_LINES} lines) */
pre[data-agy-ru-code-foldable="1"] {
    position: relative;
}
pre[data-agy-ru-code-folded="1"] {
    max-height: 220px !important;
    overflow: hidden !important;
}
pre[data-agy-ru-code-folded="1"]::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 44px;
    pointer-events: none;
    background: linear-gradient(to bottom, transparent, rgba(16, 17, 22, 0.92));
}
.agy-ru-code-fold-bar {
    position: sticky;
    top: 0;
    z-index: 3;
    display: flex;
    justify-content: flex-end;
    padding: 3px 6px;
    margin-bottom: 4px;
    background: rgba(24, 25, 30, 0.84);
    backdrop-filter: blur(6px);
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 6px 6px 0 0;
}
.agy-ru-code-fold-btn {
    border: 1px solid rgba(138, 180, 248, 0.35);
    background: rgba(255, 255, 255, 0.06);
    color: #d2e3fc;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 11px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 5px;
    cursor: pointer;
}
.agy-ru-code-fold-btn:hover {
    background: rgba(138, 180, 248, 0.2);
}
`);
    }

    if (turnNavOn) {
        rules.push(`
/* Antigravity RU: turn navigation highlight */
[data-agy-ru-turn-focus="1"] {
    outline: 2px solid rgba(138, 180, 248, 0.85) !important;
    outline-offset: 3px !important;
    border-radius: 8px;
    transition: outline-color 0.25s ease;
}
`);
    }

    const needsDomObserver = wideOn || hideUpgradeOn || codeFoldingOn;

    if (rules.length === 0) {
        if (style) style.remove();
        clearChatWidthMarkers();
        clearUpgradeBannerMarkers();
        clearCodeFoldingControls();
        syncZenUiObserver(false);
        return;
    }

    if (!style) {
        style = document.createElement('style');
        style.id = styleId;
        (document.head || document.documentElement).appendChild(style);
    }
    style.textContent = rules.join('\n');

    if (needsDomObserver) {
        runZenUiDomPass(cfg);
        syncZenUiObserver(true);
    } else {
        clearChatWidthMarkers();
        clearUpgradeBannerMarkers();
        clearCodeFoldingControls();
        syncZenUiObserver(false);
    }
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_workbench = {
        navigateTurn: navigateChatTurn,
        enhanceCodeBlocks,
        resetTurnNavIndex: () => { lastTurnNavIndex = -1; }
    };
}
