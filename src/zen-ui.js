// Lightweight adaptive UI tweaks:
//   1. Chat column width (resolves real computed max-width ancestors of chat & composer — works across AntiGravity updates)
//   2. Hide promotional Upgrade banner (fast button/link scan — preserves "View usage" / "Просмотр использования" & model list)
// Zero overhead when both options are off (observer stays disconnected).

const UPGRADE_CTA_RE = /^(?:upgrade(?:\s+to\s+(?:google\s+)?ai\s+(?:ultra|pro|plus))?|get\s+(?:google\s+)?ai\s+(?:ultra|pro)|see\s+plans|перейти\s+на\s+(?:google\s+)?ai\s+(?:ultra|pro|plus)|обновить\s+до\s+(?:google\s+)?ai\s+(?:ultra|pro|plus)|улучшить\s+тариф|обновить\s+тариф)$/i;

const UPGRADE_PROTECTED_NEIGHBOR_RE = /view\s+usage|просмотр\s+использования|gemini\s+\d|claude\s+|orchestrator|выберите\s+модель|choose\s+model|sign\s+out|выйти\s+из\s+аккаунта/i;

let zenUiObserver = null;
let zenUiScanTimer = null;
let zenUiClickBound = false;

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

function runZenUiDomPass(cfg) {
    const settings = cfg || (typeof getAgySettings === 'function' ? getAgySettings() : {});
    const wideOn = settings.chatWidth === 'wide' || settings.chatWidth === 'full';
    const hideUpgradeOn = Boolean(settings.hideUpgradeBanner);
    markChatWidthAncestors(wideOn);
    markUpgradeBanners(hideUpgradeOn);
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
            if (cfg.hideUpgradeBanner || cfg.chatWidth === 'wide' || cfg.chatWidth === 'full') {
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
    const cfg = settings || (typeof getAgySettings === 'function' ? getAgySettings() : {});
    const styleId = 'antigravity-ru-zen-style';
    let style = document.getElementById(styleId);

    const wideOn = cfg.chatWidth === 'wide' || cfg.chatWidth === 'full';
    const hideUpgradeOn = Boolean(cfg.hideUpgradeBanner);
    const rules = [];

    if (wideOn) {
        const maxWidth = cfg.chatWidth === 'full' ? 'calc(100% - 32px)' : '1120px';
        rules.push(`
/* AntiGravity RU: adaptive chat column width */
[data-agy-ru-wide="1"] {
    max-width: ${maxWidth} !important;
    width: 100% !important;
}
`);
    }

    if (hideUpgradeOn) {
        rules.push(`
/* AntiGravity RU: hide promotional Upgrade banners (keeps View usage & model list intact) */
[data-agy-ru-upgrade-hidden="1"],
[data-testid="upgrade-banner"],
[data-testid="upgrade-cta"],
[data-testid="plan-upgrade-banner"] {
    display: none !important;
}
`);
    }

    if (rules.length === 0) {
        if (style) style.remove();
        clearChatWidthMarkers();
        clearUpgradeBannerMarkers();
        syncZenUiObserver(false);
        return;
    }

    if (!style) {
        style = document.createElement('style');
        style.id = styleId;
        (document.head || document.documentElement).appendChild(style);
    }
    style.textContent = rules.join('\n');

    runZenUiDomPass(cfg);
    syncZenUiObserver(true);
}
