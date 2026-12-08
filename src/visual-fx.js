// Clean-room Optical UI, Prism Composer Aura & Unified Ambient FX Engine (MIT, 100% local)
// Features:
//   - 5 curated 1-click themes + 6 accent palettes
//   - 6 Ambient FX scenes: Off, Fireflies (with trails), Antigravity Stardust, Constellation mesh, Glowing Petals, Aurora
//   - Floating Prism Light Border tracked pixel-accurately to the real rounded composer card (zero inner rectangle!)
//   - Damped optical cursor spotlight + click ripples + subtle typing sparks
//   - Single unified Canvas2D loop with idle sleep, visibilitychange auto-pause, prefers-reduced-motion support, 0% CPU when off.

const AGY_ACCENT_PALETTES = Object.freeze({
    blue: Object.freeze({
        id: 'blue',
        label: 'Синий',
        hex: '#8ab4f8',
        solid: '#2563eb',
        rgb: '138, 180, 248',
        glowRgb: '186, 214, 255',
        prismB: '#22d3ee',
        prismC: '#a78bfa'
    }),
    violet: Object.freeze({
        id: 'violet',
        label: 'Фиолетовый',
        hex: '#c4b5fd',
        solid: '#7c3aed',
        rgb: '167, 139, 250',
        glowRgb: '216, 180, 254',
        prismB: '#f472b6',
        prismC: '#38bdf8'
    }),
    emerald: Object.freeze({
        id: 'emerald',
        label: 'Изумруд',
        hex: '#6ee7b7',
        solid: '#059669',
        rgb: '52, 211, 153',
        glowRgb: '167, 243, 208',
        prismB: '#22d3ee',
        prismC: '#a3e635'
    }),
    amber: Object.freeze({
        id: 'amber',
        label: 'Янтарь',
        hex: '#fcd34d',
        solid: '#d97706',
        rgb: '251, 191, 36',
        glowRgb: '254, 240, 138',
        prismB: '#fb7185',
        prismC: '#fde047'
    }),
    rose: Object.freeze({
        id: 'rose',
        label: 'Розовый',
        hex: '#fda4af',
        solid: '#e11d48',
        rgb: '251, 113, 133',
        glowRgb: '254, 205, 211',
        prismB: '#c084fc',
        prismC: '#fb923c'
    }),
    cyan: Object.freeze({
        id: 'cyan',
        label: 'Циан',
        hex: '#67e8f9',
        solid: '#0891b2',
        rgb: '34, 211, 238',
        glowRgb: '165, 243, 252',
        prismB: '#818cf8',
        prismC: '#34d399'
    })
});

const AGY_THEME_PRESETS = Object.freeze({
    default: Object.freeze({
        id: 'default',
        label: 'Стандарт',
        hint: 'Родной стиль',
        bg: '#0c0d10',
        surface: 'rgba(20, 22, 28, 0.90)',
        surfaceSolid: '#15171d',
        border: 'rgba(255, 255, 255, 0.12)',
        panelBg: 'rgba(20, 22, 28, 0.90)',
        tint: 'transparent',
        preview: ['#0d0e12', '#1a1c23', '#8ab4f8']
    }),
    'obsidian-glass': Object.freeze({
        id: 'obsidian-glass',
        label: 'Obsidian Glass',
        hint: 'Матовое стекло',
        bg: '#08090d',
        surface: 'rgba(17, 19, 27, 0.74)',
        surfaceSolid: '#11131b',
        border: 'rgba(255, 255, 255, 0.13)',
        panelBg: 'rgba(14, 16, 23, 0.78)',
        tint: 'radial-gradient(ellipse 80% 50% at 50% -15%, rgba(255, 255, 255, 0.055), transparent 65%)',
        preview: ['#08090d', '#191c27', '#cbd5e1']
    }),
    'midnight-nebula': Object.freeze({
        id: 'midnight-nebula',
        label: 'Midnight Nebula',
        hint: 'Космос и неон',
        bg: '#070a15',
        surface: 'rgba(15, 20, 38, 0.78)',
        surfaceSolid: '#0f1426',
        border: 'rgba(154, 172, 255, 0.18)',
        panelBg: 'rgba(12, 17, 34, 0.82)',
        tint: 'radial-gradient(ellipse 75% 55% at 50% -10%, rgba(124, 58, 237, 0.17), transparent 68%)',
        preview: ['#070a15', '#161e3c', '#a78bfa']
    }),
    'emerald-terminal': Object.freeze({
        id: 'emerald-terminal',
        label: 'Emerald Dark',
        hint: 'Изумрудный',
        bg: '#060f0c',
        surface: 'rgba(11, 24, 20, 0.80)',
        surfaceSolid: '#0b1814',
        border: 'rgba(52, 211, 153, 0.18)',
        panelBg: 'rgba(9, 20, 17, 0.83)',
        tint: 'radial-gradient(ellipse 75% 55% at 50% -10%, rgba(16, 185, 129, 0.13), transparent 68%)',
        preview: ['#060f0c', '#10261f', '#34d399']
    }),
    'warm-night': Object.freeze({
        id: 'warm-night',
        label: 'Warm Night',
        hint: 'Тёплый ночной',
        bg: '#120f0c',
        surface: 'rgba(28, 23, 19, 0.82)',
        surfaceSolid: '#1c1713',
        border: 'rgba(251, 191, 36, 0.16)',
        panelBg: 'rgba(24, 19, 16, 0.85)',
        tint: 'radial-gradient(ellipse 75% 55% at 50% -10%, rgba(245, 158, 11, 0.11), transparent 68%)',
        preview: ['#120f0c', '#261f18', '#fbbf24']
    })
});

const AGY_WALLPAPER_STORAGE_KEY = 'antigravity_ru_wallpaper_v1';

const AGY_WALLPAPER_PRESETS = Object.freeze([
    Object.freeze({ id: 'none', label: 'Нет', hint: 'Чистый фон' }),
    Object.freeze({ id: 'optical-prism', label: 'Призма-матрица', hint: 'Матрица и аура' }),
    Object.freeze({ id: 'neural-matrix', label: 'Нейро-матрица', hint: 'Живой ритм ИИ' }),
    Object.freeze({ id: 'prism-waves', label: 'Жидкая призма', hint: 'Шёлковый неон' }),
    Object.freeze({ id: 'deep-nebula', label: 'Космос 4K', hint: 'Туманность' }),
    Object.freeze({ id: 'synth-grid', label: 'Кибер-горизонт', hint: 'Неоновая сетка' }),
    Object.freeze({ id: 'custom', label: 'Свой файл', hint: 'Фото / GIF / MP4' })
]);

const agyWallpaperState = {
    mode: 'none',
    accent: 'blue',
    opacity: '35',
    blur: '0',
    customMeta: null, // { kind: 'image'|'video', name: string, dataUrl?: string, objectUrl?: string }
    customLoaded: false,
    onVisibility: null,
    rafId: 0,
    running: false,
    lastFrameTs: 0,
    startTs: 0,
    phase: 0,
    curSpeedMul: 1.0,
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    mouseX: -9999,
    mouseY: -9999,
    mouseActive: false,
    ripples: [],
    onResize: null,
    onMouseMove: null,
    onMouseLeave: null,
    onMouseDown: null
};

const AGY_FX_MODES = Object.freeze([
    Object.freeze({ id: 'none', label: 'Выкл', hint: '0% CPU' }),
    Object.freeze({ id: 'fireflies', label: 'Светлячки', hint: 'Огоньки со шлейфом' }),
    Object.freeze({ id: 'stardust', label: 'Невесомость', hint: 'Космическая пыль' }),
    Object.freeze({ id: 'constellation', label: 'Созвездия', hint: 'Нити и звёзды' }),
    Object.freeze({ id: 'sakura', label: 'Лепестки', hint: 'Неоновый ветер' }),
    Object.freeze({ id: 'aurora', label: 'Аврора', hint: 'Северное сияние' })
]);

const AGY_CANVAS_AMBIENT_MODES = new Set(['fireflies', 'stardust', 'constellation', 'sakura']);

const AGY_FX_INTENSITY_CONFIG = Object.freeze({
    subtle: Object.freeze({ fireflies: 22, stardust: 34, constellation: 26, sakura: 18, alpha: 0.58, auroraAlpha: 0.48 }),
    medium: Object.freeze({ fireflies: 38, stardust: 56, constellation: 42, sakura: 30, alpha: 0.84, auroraAlpha: 0.74 }),
    vivid: Object.freeze({ fireflies: 58, stardust: 84, constellation: 58, sakura: 44, alpha: 1.0, auroraAlpha: 0.96 })
});

const agyFxState = {
    mode: 'none',
    intensity: 'medium',
    accent: 'blue',
    cursorGlow: false,
    typingSparks: false,
    composerGlow: false,
    rafId: 0,
    running: false,
    paused: false,
    particles: [],
    sparks: [],
    ripples: [],
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    dpr: 1,
    lastTs: 0,
    lastInteractionTs: 0,
    mouseX: -9999,
    mouseY: -9999,
    glowX: -9999,
    glowY: -9999,
    prevMouseX: -9999,
    prevMouseY: -9999,
    mouseActive: false,
    onResize: null,
    onVisibility: null,
    onMouseMove: null,
    onMouseLeave: null,
    onMouseDown: null,
    onKeyDown: null
};

const agyAuraState = {
    active: false,
    el: null,
    targetCard: null,
    focused: false,
    resizeObserver: null,
    onFocusIn: null,
    onFocusOut: null,
    onSync: null,
    syncRaf: 0,
    scanTimer: 0
};

function isTopBrowserWindow() {
    try {
        return typeof window !== 'undefined' && window.self === window.top;
    } catch {
        return false;
    }
}

function prefersReducedMotion() {
    try {
        return !!(typeof window !== 'undefined' &&
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch {
        return false;
    }
}

function getAccentPalette(accentId) {
    return AGY_ACCENT_PALETTES[accentId] || AGY_ACCENT_PALETTES.blue;
}

function getThemePreset(themeId) {
    return AGY_THEME_PRESETS[themeId] || AGY_THEME_PRESETS.default;
}

function isProtectedUiNode(el) {
    if (!el || !el.closest) return false;
    return !!el.closest('#antigravity-ru-panel, #antigravity-ru-switcher-wrap, #antigravity-ru-collector, #antigravity-ru-secret-banner, #antigravity-ru-pulse-hud, #antigravity-ru-token-meter, #antigravity-ru-privacy-pill, .monaco-editor, .xterm, .terminal-container');
}

function resolveComposerCard(startEl) {
    if (typeof document === 'undefined') return null;
    let seed = startEl;
    if (!seed || seed.nodeType !== 1 || isProtectedUiNode(seed)) {
        const candidates = document.querySelectorAll('textarea, [contenteditable="true"]');
        let bestSeed = null;
        let bestBottom = -1;
        for (let i = 0; i < candidates.length; i++) {
            const c = candidates[i];
            if (!c || isProtectedUiNode(c)) continue;
            if (typeof c.getBoundingClientRect === 'function') {
                const r = c.getBoundingClientRect();
                if (r.width >= 160 && r.height >= 16 && r.bottom > bestBottom) {
                    bestBottom = r.bottom;
                    bestSeed = c;
                }
            } else if (!bestSeed) {
                bestSeed = c;
            }
        }
        seed = bestSeed;
    }
    if (!seed || isProtectedUiNode(seed)) return null;

    const getCS = typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
        ? window.getComputedStyle.bind(window)
        : null;

    let bestCard = null;
    let el = seed.parentElement;
    for (let depth = 0; depth < 7 && el && el !== document.body && el !== document.documentElement; depth++) {
        const tag = el.tagName;
        if (tag === 'MAIN' || tag === 'ASIDE' || tag === 'NAV' || tag === 'HEADER' || tag === 'BODY') break;
        const role = el.getAttribute && el.getAttribute('role');
        if (role === 'dialog' || role === 'menu' || role === 'listbox') break;

        let rect = null;
        if (typeof el.getBoundingClientRect === 'function') {
            rect = el.getBoundingClientRect();
            if (rect.width > 1360 || rect.height > 480) break;
        }

        let radiusPx = 0;
        let hasBorder = false;
        let hasBg = false;
        if (getCS) {
            try {
                const cs = getCS(el);
                if (cs) {
                    radiusPx = parseFloat(cs.borderTopLeftRadius || cs.borderRadius || '0') || 0;
                    const bw = parseFloat(cs.borderTopWidth || '0') || 0;
                    hasBorder = bw > 0 && cs.borderTopStyle !== 'none';
                    hasBg = Boolean(cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent');
                }
            } catch {}
        }
        const cls = typeof el.className === 'string' ? el.className : '';
        const hasRoundedCls = /\brounded-(?:lg|xl|2xl|3xl|\[[^\]]+\])\b/.test(cls);

        const fitsSize = !rect || (rect.width >= 240 && rect.height >= 44);
        if (fitsSize && (radiusPx >= 8 || hasRoundedCls || tag === 'FORM' || (hasBorder && hasBg))) {
            bestCard = el;
        }
        el = el.parentElement;
    }

    return bestCard || seed.parentElement || seed;
}

function syncComposerAuraRect() {
    agyAuraState.syncRaf = 0;
    if (!agyAuraState.active || !agyAuraState.el) return;

    const card = agyAuraState.targetCard;
    if (!card || (typeof document !== 'undefined' && document.body && card.isConnected === false)) {
        agyAuraState.targetCard = resolveComposerCard(null);
    }

    const activeCard = agyAuraState.targetCard;
    if (!activeCard || typeof activeCard.getBoundingClientRect !== 'function') {
        agyAuraState.el.setAttribute('data-visible', '0');
        return;
    }

    const rect = activeCard.getBoundingClientRect();
    if (rect.width < 180 || rect.height < 36 || rect.bottom < 0 || rect.top > (window.innerHeight || 1200)) {
        agyAuraState.el.setAttribute('data-visible', '0');
        return;
    }

    let radius = '16px';
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
        try {
            const cs = window.getComputedStyle(activeCard);
            const rPx = parseFloat(cs.borderTopLeftRadius || cs.borderRadius || '0') || 0;
            if (rPx >= 6) radius = `${Math.round(rPx)}px`;
        } catch {}
    }

    const aura = agyAuraState.el;
    aura.style.left = `${Math.round(rect.left)}px`;
    aura.style.top = `${Math.round(rect.top)}px`;
    aura.style.width = `${Math.round(rect.width)}px`;
    aura.style.height = `${Math.round(rect.height)}px`;
    if (typeof aura.style.setProperty === 'function') {
        aura.style.setProperty('--agy-aura-radius', radius);
    }
    aura.setAttribute('data-visible', '1');
    aura.setAttribute('data-focused', agyAuraState.focused ? '1' : '0');
}

function scheduleComposerAuraSync() {
    if (!agyAuraState.active) return;
    if (typeof requestAnimationFrame === 'function') {
        if (!agyAuraState.syncRaf) {
            agyAuraState.syncRaf = requestAnimationFrame(syncComposerAuraRect);
        }
    } else {
        syncComposerAuraRect();
    }
}

function attachComposerObserver(card) {
    if (agyAuraState.resizeObserver) {
        try { agyAuraState.resizeObserver.disconnect(); } catch {}
        agyAuraState.resizeObserver = null;
    }
    if (card && typeof ResizeObserver === 'function') {
        try {
            agyAuraState.resizeObserver = new ResizeObserver(() => scheduleComposerAuraSync());
            agyAuraState.resizeObserver.observe(card);
        } catch {}
    }
}

function destroyComposerAura() {
    agyAuraState.active = false;
    agyAuraState.focused = false;
    agyAuraState.targetCard = null;
    if (agyAuraState.syncRaf && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(agyAuraState.syncRaf);
    }
    agyAuraState.syncRaf = 0;
    if (agyAuraState.scanTimer) {
        clearInterval(agyAuraState.scanTimer);
        agyAuraState.scanTimer = 0;
    }
    if (agyAuraState.resizeObserver) {
        try { agyAuraState.resizeObserver.disconnect(); } catch {}
        agyAuraState.resizeObserver = null;
    }
    if (typeof document !== 'undefined') {
        if (agyAuraState.onFocusIn) document.removeEventListener('focusin', agyAuraState.onFocusIn, true);
        if (agyAuraState.onFocusOut) document.removeEventListener('focusout', agyAuraState.onFocusOut, true);
        const existing = document.getElementById('antigravity-ru-composer-aura');
        if (existing) existing.remove();
    }
    if (typeof window !== 'undefined' && agyAuraState.onSync) {
        window.removeEventListener('resize', agyAuraState.onSync);
        window.removeEventListener('scroll', agyAuraState.onSync, true);
    }
    agyAuraState.onFocusIn = null;
    agyAuraState.onFocusOut = null;
    agyAuraState.onSync = null;
    agyAuraState.el = null;
}

function mountComposerAura(enabled) {
    if (typeof document === 'undefined' || !document.body) return;
    if (!enabled) {
        destroyComposerAura();
        return;
    }

    if (agyAuraState.active && agyAuraState.el && document.getElementById('antigravity-ru-composer-aura')) {
        scheduleComposerAuraSync();
        return;
    }

    destroyComposerAura();
    agyAuraState.active = true;

    const aura = document.createElement('div');
    aura.id = 'antigravity-ru-composer-aura';
    aura.setAttribute('aria-hidden', 'true');
    aura.setAttribute('data-visible', '0');
    aura.setAttribute('data-focused', '0');

    const glow = document.createElement('div');
    glow.className = 'agy-aura-glow';
    const glowInner = document.createElement('div');
    glowInner.className = 'agy-aura-glow-inner';
    glow.appendChild(glowInner);
    const ring = document.createElement('div');
    ring.className = 'agy-aura-ring';
    aura.appendChild(glow);
    aura.appendChild(ring);
    document.body.appendChild(aura);
    agyAuraState.el = aura;

    const isChatInput = (el) => {
        if (!el || el.nodeType !== 1 || isProtectedUiNode(el)) return false;
        if (el.tagName === 'TEXTAREA') return true;
        if (el.isContentEditable || (el.getAttribute && el.getAttribute('contenteditable') === 'true')) return true;
        return false;
    };

    agyAuraState.onFocusIn = (ev) => {
        const t = ev && ev.target;
        if (!isChatInput(t)) return;
        const card = resolveComposerCard(t);
        if (card) {
            agyAuraState.targetCard = card;
            attachComposerObserver(card);
        }
        agyAuraState.focused = true;
        scheduleComposerAuraSync();
    };
    agyAuraState.onFocusOut = () => {
        setTimeout(() => {
            if (!agyAuraState.active) return;
            const activeEl = document.activeElement;
            agyAuraState.focused = isChatInput(activeEl);
            scheduleComposerAuraSync();
        }, 30);
    };
    agyAuraState.onSync = () => scheduleComposerAuraSync();

    document.addEventListener('focusin', agyAuraState.onFocusIn, true);
    document.addEventListener('focusout', agyAuraState.onFocusOut, true);
    if (typeof window !== 'undefined') {
        window.addEventListener('resize', agyAuraState.onSync, { passive: true });
        window.addEventListener('scroll', agyAuraState.onSync, true);
    }

    const initialTarget = isChatInput(document.activeElement) ? document.activeElement : null;
    agyAuraState.focused = Boolean(initialTarget);
    agyAuraState.targetCard = resolveComposerCard(initialTarget);
    attachComposerObserver(agyAuraState.targetCard);
    syncComposerAuraRect();

    // Gentle periodic re-check in case SPA navigates to a new chat screen
    agyAuraState.scanTimer = setInterval(() => {
        if (!agyAuraState.active || (typeof document !== 'undefined' && document.hidden)) return;
        const fresh = resolveComposerCard(isChatInput(document.activeElement) ? document.activeElement : null);
        if (fresh && fresh !== agyAuraState.targetCard) {
            agyAuraState.targetCard = fresh;
            attachComposerObserver(fresh);
        }
        syncComposerAuraRect();
    }, 1200);
}

function buildVisualThemeCss(cfg) {
    const theme = getThemePreset(cfg.theme);
    const accent = getAccentPalette(cfg.accent);
    const hasCustomTheme = theme.id !== 'default';
    const hasCustomAccent = accent.id !== 'blue';
    const hasWallpaper = Boolean(cfg.wallpaper && cfg.wallpaper !== 'none');
    const hasAurora = cfg.ambientFx === 'aurora';
    const hasComposerGlow = Boolean(cfg.composerGlow);
    const intensityCfg = AGY_FX_INTENSITY_CONFIG[cfg.ambientIntensity] || AGY_FX_INTENSITY_CONFIG.medium;

    if (!hasCustomTheme && !hasCustomAccent && !hasWallpaper && !hasAurora && !hasComposerGlow) {
        return '';
    }

    const parts = [
        `:root {
    --agy-accent: ${accent.hex};
    --agy-accent-solid: ${accent.solid};
    --agy-accent-rgb: ${accent.rgb};
    --agy-accent-glow-rgb: ${accent.glowRgb};
    --agy-prism-b: ${accent.prismB};
    --agy-prism-c: ${accent.prismC};
    --agy-panel-bg: ${theme.panelBg};
    --agy-panel-border: ${hasCustomTheme ? theme.border : `rgba(${accent.rgb}, 0.28)`};
}`
    ];

    if (hasCustomTheme) {
        parts.push(`
html, body {
    background-color: ${theme.bg} !important;
    background-image: ${theme.tint} !important;
}
aside, nav,
[role="dialog"]:not(#antigravity-ru-panel),
[role="menu"],
[role="listbox"] {
    background-color: ${theme.surface} !important;
    backdrop-filter: blur(16px) saturate(140%);
    border-color: ${theme.border} !important;
}
main {
    background-color: transparent !important;
}
::selection {
    background: rgba(${accent.rgb}, 0.30);
}
::-webkit-scrollbar-thumb {
    background: rgba(${accent.rgb}, 0.24);
    border-radius: 999px;
}
::-webkit-scrollbar-thumb:hover {
    background: rgba(${accent.rgb}, 0.44);
}
@media (forced-colors: active) {
    aside, nav, [role="dialog"], [role="menu"], [role="listbox"] {
        backdrop-filter: none;
    }
}`);
    } else if (hasCustomAccent) {
        parts.push(`
::selection {
    background: rgba(${accent.rgb}, 0.28);
}`);
    }

    if (hasComposerGlow) {
        parts.push(`
@property --agy-prism-angle {
    syntax: '<angle>';
    initial-value: 0deg;
    inherits: false;
}
#antigravity-ru-composer-aura {
    position: fixed;
    pointer-events: none;
    z-index: 2147482905;
    border-radius: var(--agy-aura-radius, 16px);
    opacity: 0;
    transition: opacity 0.25s ease;
}
#antigravity-ru-composer-aura[data-visible="1"] {
    opacity: 0.58;
}
#antigravity-ru-composer-aura[data-visible="1"][data-focused="1"] {
    opacity: 1;
}
#antigravity-ru-composer-aura .agy-aura-glow {
    position: absolute;
    inset: -16px;
    padding: 16px;
    border-radius: calc(var(--agy-aura-radius, 16px) + 16px);
    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    mask-composite: exclude;
    pointer-events: none;
}
#antigravity-ru-composer-aura .agy-aura-glow-inner {
    position: absolute;
    inset: 13px;
    border-radius: calc(var(--agy-aura-radius, 16px) + 3px);
    background: conic-gradient(
        from var(--agy-prism-angle),
        transparent 0deg,
        rgba(${accent.rgb}, 0.72) 55deg,
        ${accent.prismB} 115deg,
        transparent 185deg,
        ${accent.prismC} 245deg,
        rgba(${accent.rgb}, 0.62) 310deg,
        transparent 360deg
    );
    filter: blur(11px);
    opacity: 0.42;
    transition: opacity 0.28s ease;
}
#antigravity-ru-composer-aura[data-focused="1"] .agy-aura-glow-inner {
    opacity: 0.78;
}
#antigravity-ru-composer-aura .agy-aura-ring {
    position: absolute;
    inset: -1px;
    padding: 1.5px;
    border-radius: inherit;
    background: conic-gradient(
        from var(--agy-prism-angle),
        rgba(${accent.rgb}, 0.16) 0deg,
        ${accent.hex} 50deg,
        ${accent.prismB} 110deg,
        rgba(${accent.rgb}, 0.14) 175deg,
        ${accent.prismC} 255deg,
        ${accent.hex} 320deg,
        rgba(${accent.rgb}, 0.16) 360deg
    );
    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    mask-composite: exclude;
    opacity: 0.78;
}
#antigravity-ru-composer-aura[data-focused="1"] .agy-aura-ring {
    opacity: 1;
}
@media (prefers-reduced-motion: no-preference) {
    @keyframes agy-ru-prism-spin {
        to { --agy-prism-angle: 360deg; }
    }
    #antigravity-ru-composer-aura .agy-aura-glow-inner,
    #antigravity-ru-composer-aura .agy-aura-ring {
        animation: agy-ru-prism-spin 6.5s linear infinite;
    }
}`);
    }

    if (hasWallpaper) {
        const op = (Number(cfg.wallpaperOpacity || '35') / 100).toFixed(2);
        const blurPx = Number(cfg.wallpaperBlur || '0');
        const isLiveMatrix = cfg.wallpaper === 'optical-prism' || cfg.wallpaper === 'neural-matrix';
        const scaleBase = blurPx > 0 ? 1.06 : (isLiveMatrix ? 1.0 : 1.02);
        const isProcedural = cfg.wallpaper !== 'custom';
        parts.push(`
#antigravity-ru-wallpaper-layer {
    position: fixed;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
    z-index: 2147482895;
    mix-blend-mode: screen;
    opacity: ${isLiveMatrix ? Math.min(Number(op) * 1.35, 0.92).toFixed(2) : op};
    transition: opacity 0.3s ease;
}
#antigravity-ru-wallpaper-layer .agy-wp-media {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    pointer-events: none;
    filter: ${blurPx > 0 ? `blur(${blurPx}px) ` : ''}brightness(${isLiveMatrix ? '1.04' : (isProcedural ? '0.96' : '0.84')}) saturate(1.14);
    transform: scale(${scaleBase});
    will-change: transform;
}
#antigravity-ru-wallpaper-layer::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: radial-gradient(ellipse 85% 85% at 50% 50%, transparent 48%, rgba(0, 0, 0, 0.48) 100%);
}
@media (prefers-reduced-motion: no-preference) {
    @keyframes agy-ru-wp-breathe {
        0%, 100% { transform: scale(${scaleBase}) translate3d(0, 0, 0); }
        50% { transform: scale(${(scaleBase + 0.035).toFixed(3)}) translate3d(-0.8%, -0.6%, 0); }
    }
    #antigravity-ru-wallpaper-layer[data-wp-animated="1"] .agy-wp-media {
        animation: agy-ru-wp-breathe 26s ease-in-out infinite;
    }
}`);
    }

    if (hasAurora) {
        const a1 = (0.23 * intensityCfg.auroraAlpha).toFixed(3);
        const a2 = (0.17 * intensityCfg.auroraAlpha).toFixed(3);
        const a3 = (0.14 * intensityCfg.auroraAlpha).toFixed(3);
        parts.push(`
#antigravity-ru-aurora-layer {
    position: fixed;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
    z-index: 2147482898;
    mix-blend-mode: screen;
}
#antigravity-ru-aurora-layer .agy-fx-aurora-blob {
    position: absolute;
    border-radius: 50%;
    filter: blur(82px);
    opacity: 0.92;
    will-change: transform;
    pointer-events: none;
}
#antigravity-ru-aurora-layer .agy-fx-aurora-a {
    top: -18%;
    left: 10%;
    width: 58vw;
    height: 42vh;
    background: radial-gradient(circle, rgba(${accent.rgb}, ${a1}) 0%, transparent 70%);
}
#antigravity-ru-aurora-layer .agy-fx-aurora-b {
    top: -10%;
    right: 2%;
    width: 48vw;
    height: 38vh;
    background: radial-gradient(circle, ${accent.prismB} 0%, transparent 72%);
    opacity: ${a2};
}
#antigravity-ru-aurora-layer .agy-fx-aurora-c {
    bottom: -22%;
    left: 24%;
    width: 54vw;
    height: 36vh;
    background: radial-gradient(circle, ${accent.prismC} 0%, transparent 72%);
    opacity: ${a3};
}
@media (prefers-reduced-motion: no-preference) {
    @keyframes agy-ru-aurora-drift-a {
        0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
        50% { transform: translate3d(7vw, 4vh, 0) scale(1.12); }
    }
    @keyframes agy-ru-aurora-drift-b {
        0%, 100% { transform: translate3d(0, 0, 0) scale(1.04); }
        50% { transform: translate3d(-8vw, 6vh, 0) scale(0.94); }
    }
    @keyframes agy-ru-aurora-drift-c {
        0%, 100% { transform: translate3d(0, 0, 0) scale(0.96); }
        50% { transform: translate3d(6vw, -5vh, 0) scale(1.1); }
    }
    #antigravity-ru-aurora-layer .agy-fx-aurora-a {
        animation: agy-ru-aurora-drift-a 20s ease-in-out infinite;
    }
    #antigravity-ru-aurora-layer .agy-fx-aurora-b {
        animation: agy-ru-aurora-drift-b 24s ease-in-out infinite;
    }
    #antigravity-ru-aurora-layer .agy-fx-aurora-c {
        animation: agy-ru-aurora-drift-c 18s ease-in-out infinite;
    }
}`);
    }

    return parts.join('\n');
}

function stopFxLoop() {
    if (agyFxState.rafId && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(agyFxState.rafId);
    }
    agyFxState.rafId = 0;
    agyFxState.running = false;
}

function wakeFxLoop() {
    if (agyFxState.running || agyFxState.paused || prefersReducedMotion()) return;
    if (!agyFxState.canvas) return;
    agyFxState.running = true;
    agyFxState.lastTs = 0;
    if (typeof requestAnimationFrame === 'function') {
        agyFxState.rafId = requestAnimationFrame(fxTick);
    } else {
        renderFxFrame(0.016);
    }
}

function unbindFxListeners() {
    if (typeof window !== 'undefined') {
        if (agyFxState.onResize) window.removeEventListener('resize', agyFxState.onResize);
        if (agyFxState.onMouseMove) window.removeEventListener('mousemove', agyFxState.onMouseMove);
        if (agyFxState.onMouseLeave) window.removeEventListener('mouseleave', agyFxState.onMouseLeave);
        if (agyFxState.onMouseDown) window.removeEventListener('mousedown', agyFxState.onMouseDown);
    }
    if (typeof document !== 'undefined') {
        if (agyFxState.onVisibility) document.removeEventListener('visibilitychange', agyFxState.onVisibility);
        if (agyFxState.onKeyDown) document.removeEventListener('keydown', agyFxState.onKeyDown, true);
    }
    agyFxState.onResize = null;
    agyFxState.onMouseMove = null;
    agyFxState.onMouseLeave = null;
    agyFxState.onMouseDown = null;
    agyFxState.onVisibility = null;
    agyFxState.onKeyDown = null;
}

function destroyAuroraLayer() {
    if (typeof document !== 'undefined') {
        const el = document.getElementById('antigravity-ru-aurora-layer');
        if (el) el.remove();
    }
}

function destroyCanvasFx() {
    stopFxLoop();
    unbindFxListeners();
    agyFxState.particles = [];
    agyFxState.sparks = [];
    agyFxState.ripples = [];
    agyFxState.canvas = null;
    agyFxState.ctx = null;
    agyFxState.paused = false;
    if (typeof document !== 'undefined') {
        const layer = document.getElementById('antigravity-ru-fx-layer');
        if (layer) layer.remove();
    }
}

function createSeededRand(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

function renderPrismWavesWallpaper(ctx, w, h, palette) {
    const rand = createSeededRand(20260417);
    ctx.clearRect(0, 0, w, h);

    // Deep luminous base
    const base = ctx.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, '#040612');
    base.addColorStop(0.5, '#090b1b');
    base.addColorStop(1, '#050814');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    // Volumetric chromatic ambient blooms
    const blooms = [
        { x: w * 0.18, y: h * 0.22, r: w * 0.48, c: `rgba(${palette.rgb}, 0.44)` },
        { x: w * 0.82, y: h * 0.28, r: w * 0.44, c: palette.prismB, alpha: 0.34 },
        { x: w * 0.54, y: h * 0.84, r: w * 0.52, c: palette.prismC, alpha: 0.36 },
        { x: w * 0.78, y: h * 0.78, r: w * 0.32, c: `rgba(${palette.glowRgb}, 0.26)` }
    ];
    for (let i = 0; i < blooms.length; i++) {
        const b = blooms[i];
        ctx.save();
        if (b.alpha !== undefined) ctx.globalAlpha = b.alpha;
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        g.addColorStop(0, b.c);
        g.addColorStop(0.55, b.c.startsWith('rgba') ? b.c.replace(/[\d.]+\)$/, '0.08)') : 'rgba(138, 180, 248, 0.08)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
    }

    // Layered refractive silk S-wave ribbons with glowing specular crests
    const ribbons = [
        { y0: h * 0.78, y1: h * 0.14, c1x: w * 0.28, c1y: h * 0.12, c2x: w * 0.68, c2y: h * 0.88, thickness: h * 0.28, colA: palette.hex, colB: palette.prismB, op: 0.34 },
        { y0: h * 0.92, y1: h * 0.34, c1x: w * 0.36, c1y: h * 0.26, c2x: w * 0.74, c2y: h * 0.98, thickness: h * 0.24, colA: palette.prismC, colB: palette.hex, op: 0.30 },
        { y0: h * 0.52, y1: h * 0.02, c1x: w * 0.22, c1y: h * 0.72, c2x: w * 0.62, c2y: h * 0.04, thickness: h * 0.22, colA: palette.prismB, colB: palette.prismC, op: 0.28 },
        { y0: h * 0.24, y1: h * 0.82, c1x: w * 0.42, c1y: h * 0.05, c2x: w * 0.64, c2y: h * 0.95, thickness: h * 0.18, colA: palette.hex, colB: '#ffffff', op: 0.20 },
        { y0: h * 0.68, y1: h * 0.44, c1x: w * 0.30, c1y: h * 0.94, c2x: w * 0.72, c2y: h * 0.18, thickness: h * 0.16, colA: palette.prismC, colB: palette.prismB, op: 0.24 }
    ];

    for (let i = 0; i < ribbons.length; i++) {
        const rb = ribbons[i];
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const grad = ctx.createLinearGradient(0, rb.y0, w, rb.y1);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.22, rb.colA);
        grad.addColorStop(0.55, rb.colB);
        grad.addColorStop(0.85, rb.colA);
        grad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.globalAlpha = rb.op;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-40, rb.y0);
        ctx.bezierCurveTo(rb.c1x, rb.c1y, rb.c2x, rb.c2y, w + 40, rb.y1);
        ctx.lineTo(w + 40, rb.y1 + rb.thickness);
        ctx.bezierCurveTo(rb.c2x - 30, rb.c2y + rb.thickness * 0.75, rb.c1x + 30, rb.c1y + rb.thickness * 0.9, -40, rb.y0 + rb.thickness);
        ctx.closePath();
        ctx.fill();

        // Crisp luminous glass crest line
        ctx.globalAlpha = rb.op * 1.45;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-40, rb.y0);
        ctx.bezierCurveTo(rb.c1x, rb.c1y, rb.c2x, rb.c2y, w + 40, rb.y1);
        ctx.stroke();

        ctx.globalAlpha = rb.op * 0.85;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();
    }

    // Subtle shimmering optical motes
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 85; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 0.7 + rand() * 1.8;
        ctx.fillStyle = `rgba(${palette.glowRgb}, ${(0.18 + rand() * 0.45).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function renderDeepNebulaWallpaper(ctx, w, h, palette) {
    const rand = createSeededRand(9001337);
    ctx.clearRect(0, 0, w, h);

    const sky = ctx.createLinearGradient(0, 0, w, h);
    sky.addColorStop(0, '#02040d');
    sky.addColorStop(0.45, '#07091b');
    sky.addColorStop(1, '#030510');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Volumetric diagonal Milky Way nebula clouds
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const colors = [
        `rgba(${palette.rgb}, 0.24)`,
        `rgba(${palette.glowRgb}, 0.16)`,
        palette.prismB,
        palette.prismC,
        'rgba(99, 102, 241, 0.22)'
    ];
    for (let i = 0; i < 52; i++) {
        const t = i / 52;
        const cx = w * (0.06 + t * 0.88) + (rand() - 0.5) * w * 0.28;
        const cy = h * (0.88 - t * 0.76) + (rand() - 0.5) * h * 0.34;
        const rx = w * (0.08 + rand() * 0.18);
        const ry = rx * (0.45 + rand() * 0.45);
        const col = colors[i % colors.length];
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((rand() - 0.5) * 1.4 - 0.55);
        ctx.scale(1, ry / rx);
        ctx.globalAlpha = col.startsWith('rgba') ? 0.85 : (0.12 + rand() * 0.16);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        g.addColorStop(0, col);
        g.addColorStop(0.55, col.startsWith('rgba') ? col.replace(/[\d.]+\)$/, '0.06)') : 'rgba(138, 180, 248, 0.05)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // Bright galactic core bloom
    const core = ctx.createRadialGradient(w * 0.52, h * 0.46, 0, w * 0.52, h * 0.46, w * 0.28);
    core.addColorStop(0, `rgba(255, 255, 255, 0.22)`);
    core.addColorStop(0.28, `rgba(${palette.glowRgb}, 0.24)`);
    core.addColorStop(0.65, `rgba(${palette.rgb}, 0.08)`);
    core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, w, h);

    // Rich starfield (400 multi-temperature stars + 14 diffraction spike hero stars)
    const starCols = ['255, 255, 255', '210, 228, 255', '255, 236, 198', palette.glowRgb];
    for (let i = 0; i < 400; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = Math.pow(rand(), 2.4) * 2.1 + 0.4;
        const a = 0.22 + rand() * 0.72;
        const sc = starCols[i % starCols.length];
        ctx.fillStyle = `rgba(${sc}, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }

    for (let i = 0; i < 14; i++) {
        const x = w * (0.08 + rand() * 0.84);
        const y = h * (0.08 + rand() * 0.84);
        const r = 10 + rand() * 14;
        const halo = ctx.createRadialGradient(x, y, 0, x, y, r);
        halo.addColorStop(0, 'rgba(255,255,255,0.92)');
        halo.addColorStop(0.25, `rgba(${palette.glowRgb}, 0.42)`);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();

        const arm = r * 1.15;
        ctx.strokeStyle = `rgba(255, 255, 255, 0.55)`;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(x - arm, y);
        ctx.lineTo(x + arm, y);
        ctx.moveTo(x, y - arm);
        ctx.lineTo(x, y + arm);
        ctx.stroke();
    }
    ctx.restore();
}

function renderSynthGridWallpaper(ctx, w, h, palette) {
    const rand = createSeededRand(778899);
    const horizonY = h * 0.58;
    ctx.clearRect(0, 0, w, h);

    // Twilight cyber sky
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, '#030511');
    sky.addColorStop(0.55, '#0b0e24');
    sky.addColorStop(1, `rgba(${palette.rgb}, 0.34)`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizonY + 2);

    // Ground plane
    const ground = ctx.createLinearGradient(0, horizonY, 0, h);
    ground.addColorStop(0, `rgba(${palette.rgb}, 0.16)`);
    ground.addColorStop(0.25, '#070816');
    ground.addColorStop(1, '#020309');
    ctx.fillStyle = ground;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Upper stars
    for (let i = 0; i < 200; i++) {
        const x = rand() * w;
        const y = rand() * (horizonY * 0.88);
        const r = 0.45 + rand() * 1.4;
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.2 + rand() * 0.65).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }

    // Glowing horizon orb / sun
    const sunX = w * 0.5;
    const sunR = Math.min(w, h) * 0.19;
    const sunY = horizonY - sunR * 0.16;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const aura = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 3.1);
    aura.addColorStop(0, `rgba(${palette.glowRgb}, 0.55)`);
    aura.addColorStop(0.35, `rgba(${palette.rgb}, 0.24)`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, horizonY + 120);

    // Clipped retro-segmented sun above horizon
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, horizonY);
    ctx.clip();
    const sunGrad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, horizonY);
    sunGrad.addColorStop(0, '#ffffff');
    sunGrad.addColorStop(0.32, palette.hex);
    sunGrad.addColorStop(0.75, palette.prismB);
    sunGrad.addColorStop(1, palette.prismC);
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle scanline slices across lower half of sun
    ctx.globalCompositeOperation = 'destination-out';
    for (let s = 0; s < 6; s++) {
        const sy = sunY + sunR * (0.12 + s * 0.14);
        const sh = 2 + s * 1.6;
        ctx.fillStyle = 'rgba(0,0,0,0.82)';
        ctx.fillRect(sunX - sunR - 4, sy, sunR * 2 + 8, sh);
    }
    ctx.restore();

    // Perspective 3D vanishing-point grid
    ctx.strokeStyle = `rgba(${palette.rgb}, 0.42)`;
    ctx.lineWidth = 1.15;
    const rays = 26;
    for (let i = -rays; i <= rays; i++) {
        const spread = i * (w / 10);
        ctx.beginPath();
        ctx.moveTo(sunX + i * 10, horizonY);
        ctx.lineTo(sunX + spread * 2.1, h + 10);
        ctx.stroke();
    }

    const rows = 18;
    for (let r = 1; r <= rows; r++) {
        const t = Math.pow(r / rows, 2.25);
        const y = horizonY + t * (h - horizonY);
        ctx.strokeStyle = `rgba(${palette.glowRgb}, ${(0.12 + t * 0.55).toFixed(2)})`;
        ctx.lineWidth = 0.8 + t * 1.1;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }

    // Crisp luminous horizon beam
    const beam = ctx.createLinearGradient(0, horizonY - 2, 0, horizonY + 12);
    beam.addColorStop(0, 'rgba(255,255,255,0)');
    beam.addColorStop(0.3, `rgba(${palette.glowRgb}, 0.85)`);
    beam.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, horizonY - 4, w, 18);
    ctx.restore();
}

function readStoredCustomWallpaper() {
    if (agyWallpaperState.customLoaded) return agyWallpaperState.customMeta;
    agyWallpaperState.customLoaded = true;
    try {
        const raw = typeof readPersistentKey === 'function' ? readPersistentKey(AGY_WALLPAPER_STORAGE_KEY) : null;
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed.dataUrl === 'string' && parsed.dataUrl.startsWith('data:image/')) {
                agyWallpaperState.customMeta = {
                    kind: 'image',
                    name: String(parsed.name || 'custom-image'),
                    dataUrl: parsed.dataUrl
                };
                return agyWallpaperState.customMeta;
            }
        }
    } catch {}
    return null;
}

function saveCustomWallpaperImage(name, dataUrl) {
    const payload = { kind: 'image', name: String(name || 'wallpaper'), dataUrl };
    agyWallpaperState.customMeta = payload;
    agyWallpaperState.customLoaded = true;
    try {
        const serialized = JSON.stringify(payload);
        if (typeof window !== 'undefined' && window.__antigravity_ru_storage && typeof window.__antigravity_ru_storage.setItem === 'function') {
            window.__antigravity_ru_storage.setItem(AGY_WALLPAPER_STORAGE_KEY, serialized);
        }
        if (typeof localStorage !== 'undefined' && serialized.length < 3_500_000) {
            localStorage.setItem(AGY_WALLPAPER_STORAGE_KEY, serialized);
        }
    } catch {}
}

function clearCustomWallpaper() {
    if (agyWallpaperState.customMeta && agyWallpaperState.customMeta.objectUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        try { URL.revokeObjectURL(agyWallpaperState.customMeta.objectUrl); } catch {}
    }
    agyWallpaperState.customMeta = null;
    agyWallpaperState.customLoaded = true;
    try {
        if (typeof window !== 'undefined' && window.__antigravity_ru_storage && typeof window.__antigravity_ru_storage.setItem === 'function') {
            window.__antigravity_ru_storage.setItem(AGY_WALLPAPER_STORAGE_KEY, '');
        }
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(AGY_WALLPAPER_STORAGE_KEY);
        }
    } catch {}
    if (typeof getAgySettings === 'function' && getAgySettings().wallpaper === 'custom') {
        updateAgySettings({ wallpaper: 'none' }, true);
    } else if (typeof syncSettingsPanelUi === 'function') {
        syncSettingsPanelUi();
    }
}

function setCustomWallpaperFile(file, onDone) {
    const finish = (res) => { if (typeof onDone === 'function') onDone(res); };
    if (!file || typeof file.type !== 'string') {
        finish({ ok: false, error: 'Файл не выбран' });
        return;
    }
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isImage && !isVideo) {
        finish({ ok: false, error: 'Нужно фото, GIF или MP4/WebM' });
        return;
    }

    if (isVideo) {
        if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
            finish({ ok: false, error: 'Видео недоступно' });
            return;
        }
        if (agyWallpaperState.customMeta && agyWallpaperState.customMeta.objectUrl) {
            try { URL.revokeObjectURL(agyWallpaperState.customMeta.objectUrl); } catch {}
        }
        const objectUrl = URL.createObjectURL(file);
        agyWallpaperState.customMeta = { kind: 'video', name: file.name || 'video', objectUrl };
        agyWallpaperState.customLoaded = true;
        updateAgySettings({ wallpaper: 'custom' }, true);
        finish({ ok: true, kind: 'video', name: file.name });
        return;
    }

    if (typeof FileReader === 'undefined') {
        finish({ ok: false, error: 'FileReader недоступен' });
        return;
    }
    const reader = new FileReader();
    reader.onload = () => {
        const rawUrl = String(reader.result || '');
        if (!rawUrl.startsWith('data:image/')) {
            finish({ ok: false, error: 'Некорректное изображение' });
            return;
        }
        // Keep animated GIFs intact (up to ~3 MB)
        if (file.type === 'image/gif' || typeof Image === 'undefined') {
            saveCustomWallpaperImage(file.name, rawUrl);
            updateAgySettings({ wallpaper: 'custom' }, true);
            finish({ ok: true, kind: 'image', name: file.name });
            return;
        }
        // Downscale oversized static photos cleanly to <= 1920px WebP/JPEG for instant load & persistent storage
        const img = new Image();
        img.onload = () => {
            try {
                const maxDim = 1920;
                let tw = img.naturalWidth || img.width || 1280;
                let th = img.naturalHeight || img.height || 720;
                if (tw > maxDim || th > maxDim) {
                    const k = Math.min(maxDim / tw, maxDim / th);
                    tw = Math.max(1, Math.round(tw * k));
                    th = Math.max(1, Math.round(th * k));
                }
                const c = document.createElement('canvas');
                c.width = tw;
                c.height = th;
                const cctx = c.getContext && c.getContext('2d');
                if (cctx) {
                    cctx.drawImage(img, 0, 0, tw, th);
                    let compressed = c.toDataURL('image/webp', 0.84);
                    if (!compressed || !compressed.startsWith('data:image/webp')) {
                        compressed = c.toDataURL('image/jpeg', 0.85);
                    }
                    saveCustomWallpaperImage(file.name, compressed || rawUrl);
                } else {
                    saveCustomWallpaperImage(file.name, rawUrl);
                }
            } catch {
                saveCustomWallpaperImage(file.name, rawUrl);
            }
            updateAgySettings({ wallpaper: 'custom' }, true);
            finish({ ok: true, kind: 'image', name: file.name });
        };
        img.onerror = () => {
            saveCustomWallpaperImage(file.name, rawUrl);
            updateAgySettings({ wallpaper: 'custom' }, true);
            finish({ ok: true, kind: 'image', name: file.name });
        };
        img.src = rawUrl;
    };
    reader.readAsDataURL(file);
}

const AGY_OPTICAL_GLYPHS = ['·', '˙', ':', '∘', '+', '░'];

function stopOpticalPrismLoop() {
    if (agyWallpaperState.rafId && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(agyWallpaperState.rafId);
    }
    agyWallpaperState.rafId = 0;
    agyWallpaperState.running = false;
}

function resizeOpticalPrismCanvas() {
    if (!agyWallpaperState.canvas || typeof window === 'undefined') return;
    const w = Math.max(window.innerWidth || 1440, 320);
    const h = Math.max(window.innerHeight || 810, 240);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    agyWallpaperState.width = w;
    agyWallpaperState.height = h;
    agyWallpaperState.canvas.width = Math.round(w * dpr);
    agyWallpaperState.canvas.height = Math.round(h * dpr);
    if (agyWallpaperState.ctx && typeof agyWallpaperState.ctx.setTransform === 'function') {
        agyWallpaperState.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
}

function renderOpticalPrismFrame(nowMs) {
    const ctx = agyWallpaperState.ctx;
    if (!ctx) return;
    const w = agyWallpaperState.width || 1440;
    const h = agyWallpaperState.height || 810;
    const pal = getAccentPalette(agyWallpaperState.accent);
    const t = ((nowMs || 0) - agyWallpaperState.startTs) * 0.001;

    ctx.clearRect(0, 0, w, h);

    // 1. Volumetric Bottom-Center Optical Aurora Pool (rises organically behind the composer)
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const swayA = Math.sin(t * 0.32) * w * 0.06;
    const swayB = Math.cos(t * 0.27) * w * 0.07;
    const lobes = [
        { x: w * 0.40 + swayA, y: h * 0.92, rx: w * 0.38, ry: h * 0.42, c0: `rgba(${pal.rgb}, 0.56)`, c1: `rgba(${pal.rgb}, 0.18)` },
        { x: w * 0.60 + swayB, y: h * 0.94, rx: w * 0.34, ry: h * 0.38, c0: pal.prismB, c1: `rgba(${pal.glowRgb}, 0.14)`, alpha: 0.40 },
        { x: w * 0.50 - swayA * 0.6, y: h * 0.86, rx: w * 0.28, ry: h * 0.32, c0: pal.prismC, c1: 'rgba(0,0,0,0)', alpha: 0.32 },
        // Subtle smoked ambient bloom in upper canvas
        { x: w * 0.24 - swayB * 0.5, y: h * 0.16, rx: w * 0.34, ry: h * 0.30, c0: `rgba(${pal.rgb}, 0.16)`, c1: 'rgba(0,0,0,0)' }
    ];

    for (let i = 0; i < lobes.length; i++) {
        const lb = lobes[i];
        ctx.save();
        ctx.translate(lb.x, lb.y);
        ctx.scale(1, lb.ry / lb.rx);
        if (lb.alpha !== undefined) ctx.globalAlpha = lb.alpha;
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, lb.rx);
        g.addColorStop(0, lb.c0);
        g.addColorStop(0.52, lb.c1);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, lb.rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // 2. Interactive Shimmering Micro-Glyph Light Matrix
    const stepX = 14;
    const stepY = 17;
    const ripples = agyWallpaperState.ripples;
    for (let r = ripples.length - 1; r >= 0; r--) {
        const rp = ripples[r];
        rp.age = (nowMs - rp.born) * 0.001;
        if (rp.age > 1.8) ripples.splice(r, 1);
    }

    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const invW = 1 / w;
    const invH = 1 / h;
    const hasMouse = agyWallpaperState.mouseActive;
    const mx = agyWallpaperState.mouseX;
    const my = agyWallpaperState.mouseY;

    for (let y = 9; y < h; y += stepY) {
        const ny = y * invH;
        const verticalMask = 0.36 + Math.pow(ny, 1.35) * 0.64;
        for (let x = 7; x < w; x += stepX) {
            const nx = x * invW;
            const dxCenter = (nx - 0.50) * 1.35;
            const dyBottom = (ny - 0.90) * 1.12;
            const bottomDome = Math.max(0, 1 - (dxCenter * dxCenter + dyBottom * dyBottom) * 1.05);

            // Flowing liquid optical caustic interference wave
            const w1 = Math.sin(nx * 5.6 + t * 0.55 + Math.cos(ny * 3.6 - t * 0.38));
            const w2 = Math.cos(ny * 4.4 - nx * 2.8 + t * 0.42);
            const caustic = Math.pow(Math.max(0, 0.5 + 0.5 * (w1 * w2)), 1.35);

            // Subtle column shimmer
            const colMod = 0.68 + 0.32 * Math.sin(x * 0.055 + t * 0.85 + ny * 2.4);
            let lum = (caustic * 0.78 * verticalMask + bottomDome * 0.62) * colMod;

            // Mouse optical proximity illumination
            if (hasMouse) {
                const mdx = x - mx;
                const mdy = y - my;
                const md2 = mdx * mdx + mdy * mdy;
                if (md2 < 52900) { // 230px
                    const mFalloff = 1 - Math.sqrt(md2) / 230;
                    lum += mFalloff * mFalloff * 0.68;
                }
            }

            // Expanding click wave ripples propagating through the glyph matrix
            for (let r = 0; r < ripples.length; r++) {
                const rp = ripples[r];
                const waveR = rp.age * 280;
                const rdx = x - rp.x;
                const rdy = y - rp.y;
                const dist = Math.hypot(rdx, rdy);
                const band = Math.abs(dist - waveR);
                if (band < 52) {
                    const fade = Math.max(0, 1 - rp.age / 1.8);
                    lum += (1 - band / 52) * fade * 0.82;
                }
            }

            if (lum < 0.18) continue;

            const clamped = Math.min(lum, 1.0);
            const glyphIdx = Math.min(
                AGY_OPTICAL_GLYPHS.length - 1,
                Math.floor(((clamped - 0.18) / 0.82) * AGY_OPTICAL_GLYPHS.length)
            );
            const alpha = Math.min(0.88, (clamped - 0.14) * 0.92);
            if (clamped > 0.68) {
                ctx.fillStyle = `rgba(${pal.glowRgb}, ${alpha.toFixed(2)})`;
            } else {
                ctx.fillStyle = `rgba(${pal.rgb}, ${alpha.toFixed(2)})`;
            }
            ctx.fillText(AGY_OPTICAL_GLYPHS[glyphIdx], x, y);
        }
    }
    ctx.restore();
}

function getPerfNow() {
    return typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();
}

function renderLiveWallpaperFrame(ts) {
    if (agyWallpaperState.mode === 'neural-matrix' && typeof renderNeuralMatrixFrame === 'function') {
        renderNeuralMatrixFrame(
            agyWallpaperState.ctx,
            agyWallpaperState.width || 1440,
            agyWallpaperState.height || 810,
            ts,
            agyWallpaperState,
            getAccentPalette(agyWallpaperState.accent)
        );
        return;
    }
    renderOpticalPrismFrame(ts);
}

function opticalPrismTick(ts) {
    if (!agyWallpaperState.running) return;
    // Cap cleanly at ~30fps for ultra-low CPU usage
    if (!agyWallpaperState.lastFrameTs || ts - agyWallpaperState.lastFrameTs >= 32) {
        agyWallpaperState.lastFrameTs = ts;
        renderLiveWallpaperFrame(ts);
    }
    if (typeof requestAnimationFrame === 'function') {
        agyWallpaperState.rafId = requestAnimationFrame(opticalPrismTick);
    }
}

function destroyWallpaperLayer() {
    stopOpticalPrismLoop();
    if (typeof window !== 'undefined') {
        if (agyWallpaperState.onResize) window.removeEventListener('resize', agyWallpaperState.onResize);
        if (agyWallpaperState.onMouseMove) window.removeEventListener('mousemove', agyWallpaperState.onMouseMove);
        if (agyWallpaperState.onMouseLeave) window.removeEventListener('mouseleave', agyWallpaperState.onMouseLeave);
        if (agyWallpaperState.onMouseDown) window.removeEventListener('mousedown', agyWallpaperState.onMouseDown);
    }
    agyWallpaperState.onResize = null;
    agyWallpaperState.onMouseMove = null;
    agyWallpaperState.onMouseLeave = null;
    agyWallpaperState.onMouseDown = null;
    agyWallpaperState.canvas = null;
    agyWallpaperState.ctx = null;
    agyWallpaperState.ripples = [];
    if (typeof document !== 'undefined') {
        if (agyWallpaperState.onVisibility) {
            document.removeEventListener('visibilitychange', agyWallpaperState.onVisibility);
            agyWallpaperState.onVisibility = null;
        }
        const el = document.getElementById('antigravity-ru-wallpaper-layer');
        if (el) el.remove();
    }
    agyWallpaperState.mode = 'none';
}

function mountWallpaperLayer(cfg) {
    if (typeof document === 'undefined' || !document.body || !isTopBrowserWindow()) return;
    const mode = cfg.wallpaper || 'none';
    const accent = cfg.accent || 'blue';

    if (mode === 'none') {
        destroyWallpaperLayer();
        return;
    }

    if (mode === 'optical-prism' || mode === 'neural-matrix') {
        const existing = document.getElementById('antigravity-ru-wallpaper-layer');
        if (existing && agyWallpaperState.mode === mode && agyWallpaperState.canvas) {
            agyWallpaperState.accent = accent;
            if (prefersReducedMotion()) renderLiveWallpaperFrame(getPerfNow());
            return;
        }
        destroyWallpaperLayer();
        const layer = document.createElement('div');
        layer.id = 'antigravity-ru-wallpaper-layer';
        layer.setAttribute('aria-hidden', 'true');
        layer.setAttribute('data-wp-mode', mode);
        layer.setAttribute('data-wp-animated', '0');

        const canvas = document.createElement('canvas');
        canvas.id = 'antigravity-ru-wallpaper-canvas';
        canvas.className = 'agy-wp-media';
        layer.appendChild(canvas);
        document.body.appendChild(layer);

        agyWallpaperState.mode = mode;
        agyWallpaperState.accent = accent;
        agyWallpaperState.canvas = canvas;
        agyWallpaperState.ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
        agyWallpaperState.startTs = getPerfNow();
        agyWallpaperState.lastFrameTs = 0;
        resizeOpticalPrismCanvas();

        agyWallpaperState.onResize = () => {
            resizeOpticalPrismCanvas();
            if (prefersReducedMotion()) renderLiveWallpaperFrame(getPerfNow());
        };
        agyWallpaperState.onMouseMove = (ev) => {
            if (!ev) return;
            agyWallpaperState.mouseX = ev.clientX;
            agyWallpaperState.mouseY = ev.clientY;
            agyWallpaperState.mouseActive = true;
        };
        agyWallpaperState.onMouseLeave = () => {
            agyWallpaperState.mouseActive = false;
        };
        agyWallpaperState.onMouseDown = (ev) => {
            if (!ev) return;
            if (agyWallpaperState.ripples.length >= 6) agyWallpaperState.ripples.shift();
            agyWallpaperState.ripples.push({ x: ev.clientX, y: ev.clientY, born: getPerfNow(), age: 0 });
        };
        agyWallpaperState.onVisibility = () => {
            if (document.hidden) {
                stopOpticalPrismLoop();
            } else if (!prefersReducedMotion() && (agyWallpaperState.mode === 'optical-prism' || agyWallpaperState.mode === 'neural-matrix')) {
                agyWallpaperState.running = true;
                agyWallpaperState.lastFrameTs = 0;
                if (typeof requestAnimationFrame === 'function') {
                    agyWallpaperState.rafId = requestAnimationFrame(opticalPrismTick);
                }
            }
        };

        if (typeof window !== 'undefined') {
            window.addEventListener('resize', agyWallpaperState.onResize, { passive: true });
            window.addEventListener('mousemove', agyWallpaperState.onMouseMove, { passive: true });
            window.addEventListener('mouseleave', agyWallpaperState.onMouseLeave, { passive: true });
            window.addEventListener('mousedown', agyWallpaperState.onMouseDown, { passive: true });
        }
        document.addEventListener('visibilitychange', agyWallpaperState.onVisibility);

        if (prefersReducedMotion() || document.hidden || typeof requestAnimationFrame !== 'function') {
            renderLiveWallpaperFrame(agyWallpaperState.startTs + 4200);
            return;
        }
        agyWallpaperState.running = true;
        agyWallpaperState.rafId = requestAnimationFrame(opticalPrismTick);
        return;
    }

    if (mode === 'custom') {
        const meta = readStoredCustomWallpaper();
        if (!meta) {
            destroyWallpaperLayer();
            return;
        }
        const existing = document.getElementById('antigravity-ru-wallpaper-layer');
        if (existing && agyWallpaperState.mode === 'custom' && existing.getAttribute('data-wp-src') === (meta.objectUrl || meta.name)) {
            return;
        }
        destroyWallpaperLayer();
        const layer = document.createElement('div');
        layer.id = 'antigravity-ru-wallpaper-layer';
        layer.setAttribute('aria-hidden', 'true');
        layer.setAttribute('data-wp-mode', 'custom');
        layer.setAttribute('data-wp-src', meta.objectUrl || meta.name);
        layer.setAttribute('data-wp-animated', meta.kind === 'video' ? '0' : '1');

        if (meta.kind === 'video' && meta.objectUrl) {
            const vid = document.createElement('video');
            vid.id = 'antigravity-ru-wallpaper-video';
            vid.className = 'agy-wp-media';
            vid.src = meta.objectUrl;
            vid.autoplay = true;
            vid.loop = true;
            vid.muted = true;
            vid.playsInline = true;
            layer.appendChild(vid);
            agyWallpaperState.onVisibility = () => {
                try {
                    if (document.hidden) vid.pause();
                    else if (!prefersReducedMotion()) vid.play().catch(() => {});
                } catch {}
            };
            document.addEventListener('visibilitychange', agyWallpaperState.onVisibility);
            if (!prefersReducedMotion() && typeof vid.play === 'function') {
                try { vid.play().catch(() => {}); } catch {}
            }
        } else if (meta.dataUrl) {
            const img = document.createElement('img');
            img.id = 'antigravity-ru-wallpaper-img';
            img.className = 'agy-wp-media';
            img.alt = '';
            img.src = meta.dataUrl;
            layer.appendChild(img);
        }
        document.body.appendChild(layer);
        agyWallpaperState.mode = 'custom';
        return;
    }

    // Built-in procedural scenic wallpaper (rendered once to canvas — 0% ongoing JS CPU!)
    const existing = document.getElementById('antigravity-ru-wallpaper-layer');
    if (existing && agyWallpaperState.mode === mode && agyWallpaperState.accent === accent) {
        return;
    }

    destroyWallpaperLayer();
    const layer = document.createElement('div');
    layer.id = 'antigravity-ru-wallpaper-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.setAttribute('data-wp-mode', mode);
    layer.setAttribute('data-wp-animated', '1');

    const canvas = document.createElement('canvas');
    canvas.id = 'antigravity-ru-wallpaper-canvas';
    canvas.className = 'agy-wp-media';
    canvas.width = 1600;
    canvas.height = 900;
    layer.appendChild(canvas);
    document.body.appendChild(layer);

    const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    if (ctx) {
        const pal = getAccentPalette(accent);
        if (mode === 'prism-waves') renderPrismWavesWallpaper(ctx, 1600, 900, pal);
        else if (mode === 'deep-nebula') renderDeepNebulaWallpaper(ctx, 1600, 900, pal);
        else if (mode === 'synth-grid') renderSynthGridWallpaper(ctx, 1600, 900, pal);
    }

    agyWallpaperState.mode = mode;
    agyWallpaperState.accent = accent;
}

function destroyAmbientFx() {
    agyFxState.mode = 'none';
    agyFxState.cursorGlow = false;
    agyFxState.typingSparks = false;
    agyFxState.composerGlow = false;
    destroyWallpaperLayer();
    destroyAuroraLayer();
    destroyCanvasFx();
    destroyComposerAura();
}

function seedParticles(mode, count, width, height) {
    const list = [];
    const w = Math.max(width || 1280, 320);
    const h = Math.max(height || 720, 240);
    for (let i = 0; i < count; i++) {
        if (mode === 'fireflies') {
            const sizeBias = Math.pow(Math.random(), 1.45);
            const x = Math.random() * w;
            const y = Math.random() * h;
            list.push({
                x,
                y,
                vx: (Math.random() - 0.5) * 16,
                vy: (Math.random() - 0.5) * 14,
                r: 0.9 + sizeBias * 1.7,
                glowR: 6 + sizeBias * 13,
                phase: Math.random() * Math.PI * 2,
                phaseSpeed: 0.7 + Math.random() * 1.05,
                driftAngle: Math.random() * Math.PI * 2,
                driftSpeed: 0.25 + Math.random() * 0.45,
                warm: Math.random() < 0.48,
                trail: [{ x, y }, { x, y }, { x, y }]
            });
        } else if (mode === 'stardust') {
            const depth = 0.28 + Math.random() * 0.72;
            list.push({
                x: Math.random() * w,
                y: Math.random() * h,
                depth,
                r: 0.8 + depth * 1.9,
                vy: -(6 + depth * 16),
                swayPhase: Math.random() * Math.PI * 2,
                swayAmp: 6 + depth * 12,
                twinklePhase: Math.random() * Math.PI * 2,
                twinkleSpeed: 0.6 + Math.random() * 0.9,
                sparkle: depth > 0.76 && Math.random() < 0.38
            });
        } else if (mode === 'constellation') {
            const angle = Math.random() * Math.PI * 2;
            const speed = 7 + Math.random() * 13;
            list.push({
                x: Math.random() * w,
                y: Math.random() * h,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                r: 1.1 + Math.random() * 1.5,
                phase: Math.random() * Math.PI * 2,
                phaseSpeed: 0.5 + Math.random() * 0.9
            });
        } else if (mode === 'sakura') {
            const depth = 0.35 + Math.random() * 0.65;
            list.push({
                x: Math.random() * w,
                y: Math.random() * h,
                depth,
                vx: -(8 + depth * 14),
                vy: 14 + depth * 22,
                size: 4.5 + depth * 5.5,
                rot: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 1.3,
                flip: Math.random() * Math.PI * 2,
                flipSpeed: 1.2 + Math.random() * 1.6,
                swayPhase: Math.random() * Math.PI * 2,
                roseTint: Math.random() < 0.65
            });
        }
    }
    return list;
}

function resizeFxCanvas() {
    if (!agyFxState.canvas || typeof window === 'undefined') return;
    const w = Math.max(window.innerWidth || 1280, 1);
    const h = Math.max(window.innerHeight || 720, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    agyFxState.width = w;
    agyFxState.height = h;
    agyFxState.dpr = dpr;
    agyFxState.canvas.width = Math.round(w * dpr);
    agyFxState.canvas.height = Math.round(h * dpr);
    if (agyFxState.ctx && typeof agyFxState.ctx.setTransform === 'function') {
        agyFxState.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
}

function spawnSparks(x, y, count, boost) {
    if (!agyFxState.canvas) return;
    const cap = 72;
    for (let i = 0; i < count; i++) {
        if (agyFxState.sparks.length >= cap) agyFxState.sparks.shift();
        const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * (boost ? Math.PI * 1.4 : Math.PI * 0.9);
        const speed = (boost ? 48 : 26) + Math.random() * (boost ? 64 : 36);
        agyFxState.sparks.push({
            x: x + (Math.random() - 0.5) * 8,
            y: y + (Math.random() - 0.5) * 4,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - (boost ? 14 : 6),
            r: 1.0 + Math.random() * (boost ? 1.8 : 1.2),
            life: 0,
            maxLife: (boost ? 0.58 : 0.42) + Math.random() * 0.25,
            warm: Math.random() < 0.35
        });
    }
    agyFxState.lastInteractionTs = Date.now();
    wakeFxLoop();
}

function getCaretScreenPoint(target) {
    try {
        if (typeof window !== 'undefined' && typeof window.getSelection === 'function') {
            const sel = window.getSelection();
            if (sel && sel.rangeCount > 0) {
                const range = sel.getRangeAt(0).cloneRange();
                range.collapse(true);
                const rects = range.getClientRects && range.getClientRects();
                const r = (rects && rects.length > 0) ? rects[0] : range.getBoundingClientRect();
                if (r && (r.left > 0 || r.top > 0)) {
                    return { x: r.left, y: r.top + (r.height || 14) * 0.5 };
                }
            }
        }
    } catch {}
    if (target && typeof target.getBoundingClientRect === 'function') {
        const tr = target.getBoundingClientRect();
        if (tr.width > 0) {
            return { x: tr.left + Math.min(tr.width * 0.35, 180), y: tr.top + Math.min(tr.height * 0.5, 22) };
        }
    }
    return null;
}

function renderFxFrame(dtSec) {
    const ctx = agyFxState.ctx;
    if (!ctx) return;
    const w = agyFxState.width;
    const h = agyFxState.height;
    const palette = getAccentPalette(agyFxState.accent);
    const intensityCfg = AGY_FX_INTENSITY_CONFIG[agyFxState.intensity] || AGY_FX_INTENSITY_CONFIG.medium;
    const alphaScale = intensityCfg.alpha;
    const particles = agyFxState.particles;

    ctx.clearRect(0, 0, w, h);

    // 1. Ambient Scene
    if (agyFxState.mode === 'fireflies') {
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.driftAngle += (Math.random() - 0.5) * 0.9 * dtSec + p.driftSpeed * 0.25 * dtSec;
            p.vx += Math.cos(p.driftAngle) * 12 * dtSec;
            p.vy += Math.sin(p.driftAngle) * 12 * dtSec;

            if (agyFxState.mouseActive) {
                const dx = p.x - agyFxState.mouseX;
                const dy = p.y - agyFxState.mouseY;
                const distSq = dx * dx + dy * dy;
                if (distSq > 4 && distSq < 16900) {
                    const dist = Math.sqrt(distSq);
                    const force = ((130 - dist) / 130) * 65 * dtSec;
                    p.vx += (dx / dist) * force;
                    p.vy += (dy / dist) * force;
                }
            }

            const damp = Math.pow(0.45, dtSec);
            p.vx *= damp;
            p.vy *= damp;
            p.x += p.vx * dtSec;
            p.y += p.vy * dtSec;

            const pad = 28;
            let wrapped = false;
            if (p.x < -pad) { p.x = w + pad; wrapped = true; }
            else if (p.x > w + pad) { p.x = -pad; wrapped = true; }
            if (p.y < -pad) { p.y = h + pad; wrapped = true; }
            else if (p.y > h + pad) { p.y = -pad; wrapped = true; }

            if (wrapped) {
                for (let t = 0; t < p.trail.length; t++) { p.trail[t].x = p.x; p.trail[t].y = p.y; }
            } else if (dtSec > 0) {
                p.trail.pop();
                p.trail.unshift({ x: p.x, y: p.y });
            }

            p.phase += p.phaseSpeed * dtSec;
            const pulse = 0.24 + 0.76 * (0.5 + 0.5 * Math.sin(p.phase));
            const glowAlpha = 0.36 * pulse * alphaScale;
            const coreAlpha = 0.85 * pulse * alphaScale;
            const rgb = p.warm ? '255, 224, 148' : palette.rgb;
            const coreRgb = p.warm ? '255, 248, 224' : palette.glowRgb;
            const haloR = p.glowR * (0.82 + 0.28 * pulse);

            // Soft gossamer tail
            if (p.trail.length > 1) {
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                for (let t = 1; t < p.trail.length; t++) {
                    ctx.lineTo(p.trail[t].x, p.trail[t].y);
                }
                ctx.strokeStyle = `rgba(${rgb}, ${(glowAlpha * 0.45).toFixed(3)})`;
                ctx.lineWidth = Math.max(0.8, p.r * 0.75);
                ctx.lineCap = 'round';
                ctx.stroke();
            }

            const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
            grad.addColorStop(0, `rgba(${coreRgb}, ${Math.min(coreAlpha, 0.92).toFixed(3)})`);
            grad.addColorStop(0.28, `rgba(${rgb}, ${glowAlpha.toFixed(3)})`);
            grad.addColorStop(0.65, `rgba(${rgb}, ${(glowAlpha * 0.22).toFixed(3)})`);
            grad.addColorStop(1, `rgba(${rgb}, 0)`);

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = `rgba(255, 255, 255, ${(coreAlpha * 0.85).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * (0.8 + 0.25 * pulse), 0, Math.PI * 2);
            ctx.fill();
        }
    } else if (agyFxState.mode === 'stardust') {
        const pxShift = agyFxState.mouseActive ? (agyFxState.mouseX - w * 0.5) * 0.018 : 0;
        const pyShift = agyFxState.mouseActive ? (agyFxState.mouseY - h * 0.5) * 0.014 : 0;

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.swayPhase += 0.55 * dtSec;
            p.twinklePhase += p.twinkleSpeed * dtSec;
            p.y += p.vy * dtSec;
            p.x += Math.sin(p.swayPhase) * p.swayAmp * 0.35 * dtSec;

            if (p.y < -18) { p.y = h + 18; p.x = Math.random() * w; }
            if (p.x < -18) p.x = w + 18;
            else if (p.x > w + 18) p.x = -18;

            const drawX = p.x + pxShift * p.depth;
            const drawY = p.y + pyShift * p.depth;
            const twinkle = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(p.twinklePhase));
            const a = (0.24 + p.depth * 0.56) * twinkle * alphaScale;
            const haloR = p.r * 3.6;

            const grad = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, haloR);
            grad.addColorStop(0, `rgba(${palette.glowRgb}, ${Math.min(a * 1.1, 0.92).toFixed(3)})`);
            grad.addColorStop(0.45, `rgba(${palette.rgb}, ${(a * 0.42).toFixed(3)})`);
            grad.addColorStop(1, `rgba(${palette.rgb}, 0)`);

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(drawX, drawY, haloR, 0, Math.PI * 2);
            ctx.fill();

            if (p.sparkle && twinkle > 0.72) {
                const arm = p.r * 2.8 * twinkle;
                ctx.strokeStyle = `rgba(255, 255, 255, ${(a * 0.58).toFixed(3)})`;
                ctx.lineWidth = 0.75;
                ctx.beginPath();
                ctx.moveTo(drawX - arm, drawY);
                ctx.lineTo(drawX + arm, drawY);
                ctx.moveTo(drawX, drawY - arm);
                ctx.lineTo(drawX, drawY + arm);
                ctx.stroke();
            }
        }
    } else if (agyFxState.mode === 'constellation') {
        const linkDist = 142;
        const linkDistSq = linkDist * linkDist;
        const mouseDist = 185;
        const mouseDistSq = mouseDist * mouseDist;

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.x += p.vx * dtSec;
            p.y += p.vy * dtSec;
            p.phase += p.phaseSpeed * dtSec;
            if (p.x < 0) { p.x = 0; p.vx = Math.abs(p.vx); }
            else if (p.x > w) { p.x = w; p.vx = -Math.abs(p.vx); }
            if (p.y < 0) { p.y = 0; p.vy = Math.abs(p.vy); }
            else if (p.y > h) { p.y = h; p.vy = -Math.abs(p.vy); }
        }

        ctx.lineWidth = 0.8;
        for (let i = 0; i < particles.length; i++) {
            const a = particles[i];
            for (let j = i + 1; j < particles.length; j++) {
                const b = particles[j];
                const dx = a.x - b.x;
                const dy = a.y - b.y;
                const d2 = dx * dx + dy * dy;
                if (d2 < linkDistSq) {
                    const ratio = 1 - Math.sqrt(d2) / linkDist;
                    ctx.strokeStyle = `rgba(${palette.rgb}, ${(ratio * 0.28 * alphaScale).toFixed(3)})`;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.stroke();
                }
            }
            if (agyFxState.mouseActive) {
                const mdx = a.x - agyFxState.mouseX;
                const mdy = a.y - agyFxState.mouseY;
                const md2 = mdx * mdx + mdy * mdy;
                if (md2 < mouseDistSq) {
                    const mRatio = 1 - Math.sqrt(md2) / mouseDist;
                    ctx.strokeStyle = `rgba(${palette.glowRgb}, ${(mRatio * 0.44 * alphaScale).toFixed(3)})`;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(agyFxState.mouseX, agyFxState.mouseY);
                    ctx.stroke();
                }
            }
        }

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            const glow = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(p.phase));
            const haloR = p.r * 4.5;
            const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
            grad.addColorStop(0, `rgba(${palette.glowRgb}, ${(0.82 * glow * alphaScale).toFixed(3)})`);
            grad.addColorStop(0.4, `rgba(${palette.rgb}, ${(0.32 * glow * alphaScale).toFixed(3)})`);
            grad.addColorStop(1, `rgba(${palette.rgb}, 0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
            ctx.fill();
        }
    } else if (agyFxState.mode === 'sakura') {
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.swayPhase += 0.9 * dtSec;
            p.rot += p.rotSpeed * dtSec;
            p.flip += p.flipSpeed * dtSec;
            p.x += (p.vx + Math.sin(p.swayPhase) * 14) * dtSec;
            p.y += p.vy * dtSec;

            if (agyFxState.mouseActive) {
                const dx = p.x - agyFxState.mouseX;
                const dy = p.y - agyFxState.mouseY;
                const d2 = dx * dx + dy * dy;
                if (d2 > 4 && d2 < 14400) {
                    const d = Math.sqrt(d2);
                    const push = ((120 - d) / 120) * 58 * dtSec;
                    p.x += (dx / d) * push;
                    p.y += (dy / d) * push * 0.6;
                }
            }

            if (p.y > h + 24) { p.y = -20; p.x = Math.random() * (w + 180); }
            if (p.x < -24) { p.x = w + 20; p.y = Math.random() * h * 0.8; }

            const flipScale = 0.32 + 0.68 * Math.abs(Math.cos(p.flip));
            const alpha = (0.32 + p.depth * 0.44) * alphaScale;
            const rgb = p.roseTint ? '253, 164, 195' : palette.glowRgb;
            const edgeRgb = p.roseTint ? '244, 114, 182' : palette.rgb;

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.scale(1, flipScale);
            const s = p.size;
            const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 1.4);
            grad.addColorStop(0, `rgba(255, 240, 246, ${(alpha * 0.95).toFixed(3)})`);
            grad.addColorStop(0.55, `rgba(${rgb}, ${(alpha * 0.72).toFixed(3)})`);
            grad.addColorStop(1, `rgba(${edgeRgb}, ${(alpha * 0.12).toFixed(3)})`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(0, -s);
            ctx.quadraticCurveTo(s * 0.95, -s * 0.35, s * 0.55, s * 0.75);
            ctx.quadraticCurveTo(0, s * 0.38, -s * 0.55, s * 0.75);
            ctx.quadraticCurveTo(-s * 0.95, -s * 0.35, 0, -s);
            ctx.fill();
            ctx.restore();
        }
    }

    // 2. Optical Cursor Spotlight + Click Ripples
    if (agyFxState.cursorGlow && agyFxState.mouseActive) {
        if (agyFxState.glowX < -1000) {
            agyFxState.glowX = agyFxState.mouseX;
            agyFxState.glowY = agyFxState.mouseY;
        } else {
            const follow = 1 - Math.pow(0.0012, dtSec || 0.016);
            agyFxState.glowX += (agyFxState.mouseX - agyFxState.glowX) * follow;
            agyFxState.glowY += (agyFxState.mouseY - agyFxState.glowY) * follow;
        }
        const spotR = 155;
        const spot = ctx.createRadialGradient(agyFxState.glowX, agyFxState.glowY, 0, agyFxState.glowX, agyFxState.glowY, spotR);
        spot.addColorStop(0, `rgba(${palette.glowRgb}, 0.16)`);
        spot.addColorStop(0.35, `rgba(${palette.rgb}, 0.075)`);
        spot.addColorStop(1, `rgba(${palette.rgb}, 0)`);
        ctx.fillStyle = spot;
        ctx.beginPath();
        ctx.arc(agyFxState.glowX, agyFxState.glowY, spotR, 0, Math.PI * 2);
        ctx.fill();
    }

    for (let i = agyFxState.ripples.length - 1; i >= 0; i--) {
        const rp = agyFxState.ripples[i];
        rp.life += dtSec;
        if (rp.life >= rp.maxLife) {
            agyFxState.ripples.splice(i, 1);
            continue;
        }
        const t = rp.life / rp.maxLife;
        const easeOut = 1 - Math.pow(1 - t, 3);
        const rad = 4 + easeOut * 44;
        const a = (1 - t) * 0.48;
        ctx.strokeStyle = `rgba(${palette.glowRgb}, ${a.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.8, 1.8 * (1 - t));
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rad, 0, Math.PI * 2);
        ctx.stroke();
    }

    // 3. Micro-Sparks (Typing + Cursor Motion)
    for (let i = agyFxState.sparks.length - 1; i >= 0; i--) {
        const sp = agyFxState.sparks[i];
        sp.life += dtSec;
        if (sp.life >= sp.maxLife) {
            agyFxState.sparks.splice(i, 1);
            continue;
        }
        sp.vy += 42 * dtSec;
        sp.vx *= Math.pow(0.25, dtSec);
        sp.x += sp.vx * dtSec;
        sp.y += sp.vy * dtSec;
        const t = sp.life / sp.maxLife;
        const a = (1 - t) * (1 - t) * 0.9;
        const rgb = sp.warm ? '255, 232, 170' : palette.glowRgb;
        const hr = sp.r * 3.4;
        const g = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, hr);
        g.addColorStop(0, `rgba(255, 255, 255, ${a.toFixed(3)})`);
        g.addColorStop(0.4, `rgba(${rgb}, ${(a * 0.65).toFixed(3)})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, hr, 0, Math.PI * 2);
        ctx.fill();
    }
}

function fxTick(ts) {
    if (!agyFxState.running || agyFxState.paused) return;
    const dtMs = agyFxState.lastTs ? Math.min(Math.max(ts - agyFxState.lastTs, 8), 50) : 16;
    agyFxState.lastTs = ts;
    renderFxFrame(dtMs / 1000);

    // Idle sleep optimization when only reactive effects (cursorGlow / typingSparks) are enabled
    const hasContinuousScene = AGY_CANVAS_AMBIENT_MODES.has(agyFxState.mode);
    if (!hasContinuousScene) {
        const cursorSettled = !agyFxState.cursorGlow || !agyFxState.mouseActive ||
            (Math.abs(agyFxState.mouseX - agyFxState.glowX) < 0.6 && Math.abs(agyFxState.mouseY - agyFxState.glowY) < 0.6);
        const idleLongEnough = Date.now() - agyFxState.lastInteractionTs > 420;
        if (agyFxState.sparks.length === 0 && agyFxState.ripples.length === 0 && cursorSettled && idleLongEnough) {
            stopFxLoop();
            return;
        }
    }

    if (typeof requestAnimationFrame === 'function') {
        agyFxState.rafId = requestAnimationFrame(fxTick);
    }
}

function mountAuroraLayer(enabled) {
    if (typeof document === 'undefined' || !document.body || !isTopBrowserWindow()) return;
    if (!enabled) {
        destroyAuroraLayer();
        return;
    }
    if (document.getElementById('antigravity-ru-aurora-layer')) return;
    const layer = document.createElement('div');
    layer.id = 'antigravity-ru-aurora-layer';
    layer.setAttribute('aria-hidden', 'true');
    ['a', 'b', 'c'].forEach((k) => {
        const blob = document.createElement('div');
        blob.className = `agy-fx-aurora-blob agy-fx-aurora-${k}`;
        layer.appendChild(blob);
    });
    document.body.appendChild(layer);
}

function mountAmbientFx(cfg) {
    if (typeof document === 'undefined' || !document.body) return;
    if (!isTopBrowserWindow()) return;

    const mode = cfg.ambientFx || 'none';
    const intensity = cfg.ambientIntensity || 'medium';
    const accent = cfg.accent || 'blue';
    const cursorGlow = Boolean(cfg.cursorGlow);
    const typingSparks = Boolean(cfg.typingSparks);

    mountAuroraLayer(mode === 'aurora');

    const needsCanvas = AGY_CANVAS_AMBIENT_MODES.has(mode) || cursorGlow || typingSparks;
    if (!needsCanvas) {
        agyFxState.mode = mode;
        agyFxState.intensity = intensity;
        agyFxState.accent = accent;
        agyFxState.cursorGlow = false;
        agyFxState.typingSparks = false;
        destroyCanvasFx();
        return;
    }

    const canvasExists = Boolean(agyFxState.canvas && document.getElementById('antigravity-ru-fx-layer'));
    const sameScene = canvasExists && agyFxState.mode === mode && agyFxState.intensity === intensity;

    agyFxState.accent = accent;
    agyFxState.cursorGlow = cursorGlow;
    agyFxState.typingSparks = typingSparks;

    if (sameScene) {
        if (prefersReducedMotion()) {
            renderFxFrame(0);
        } else if (AGY_CANVAS_AMBIENT_MODES.has(mode)) {
            wakeFxLoop();
        }
        return;
    }

    const prevMode = agyFxState.mode;
    const prevIntensity = agyFxState.intensity;
    agyFxState.mode = mode;
    agyFxState.intensity = intensity;

    if (!canvasExists) {
        destroyCanvasFx();
        const layer = document.createElement('div');
        layer.id = 'antigravity-ru-fx-layer';
        layer.setAttribute('data-fx-mode', mode);
        layer.setAttribute('aria-hidden', 'true');
        layer.style.position = 'fixed';
        layer.style.inset = '0';
        layer.style.pointerEvents = 'none';
        layer.style.zIndex = '2147482900';
        layer.style.overflow = 'hidden';
        layer.style.mixBlendMode = 'screen';

        const canvas = document.createElement('canvas');
        canvas.id = 'antigravity-ru-fx-canvas';
        canvas.style.display = 'block';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.pointerEvents = 'none';
        layer.appendChild(canvas);
        document.body.appendChild(layer);

        agyFxState.canvas = canvas;
        agyFxState.ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
        resizeFxCanvas();

        agyFxState.onResize = () => {
            resizeFxCanvas();
            if (prefersReducedMotion()) renderFxFrame(0);
        };
        agyFxState.onMouseMove = (ev) => {
            if (!ev) return;
            const nx = ev.clientX;
            const ny = ev.clientY;
            if (agyFxState.cursorGlow && agyFxState.prevMouseX > -1000) {
                const dist = Math.hypot(nx - agyFxState.prevMouseX, ny - agyFxState.prevMouseY);
                if (dist > 22) {
                    spawnSparks(nx, ny, 1, false);
                }
            }
            agyFxState.prevMouseX = nx;
            agyFxState.prevMouseY = ny;
            agyFxState.mouseX = nx;
            agyFxState.mouseY = ny;
            agyFxState.mouseActive = true;
            agyFxState.lastInteractionTs = Date.now();
            if (agyFxState.cursorGlow) wakeFxLoop();
        };
        agyFxState.onMouseLeave = () => {
            agyFxState.mouseActive = false;
            agyFxState.prevMouseX = -9999;
            agyFxState.prevMouseY = -9999;
        };
        agyFxState.onMouseDown = (ev) => {
            if (!ev || !agyFxState.cursorGlow) return;
            if (agyFxState.ripples.length >= 12) agyFxState.ripples.shift();
            agyFxState.ripples.push({ x: ev.clientX, y: ev.clientY, life: 0, maxLife: 0.48 });
            agyFxState.lastInteractionTs = Date.now();
            wakeFxLoop();
        };
        agyFxState.onKeyDown = (ev) => {
            if (!ev || !agyFxState.typingSparks || ev.ctrlKey || ev.metaKey || ev.altKey) return;
            const t = ev.target;
            if (!t || t.nodeType !== 1 || isProtectedUiNode(t)) return;
            const isEditable = t.tagName === 'TEXTAREA' || t.isContentEditable || (t.getAttribute && t.getAttribute('contenteditable') === 'true');
            if (!isEditable) return;
            const isEnter = ev.key === 'Enter' && !ev.shiftKey;
            const isPrintable = typeof ev.key === 'string' && ev.key.length === 1;
            if (!isEnter && !isPrintable) return;
            const pt = getCaretScreenPoint(t);
            if (pt) {
                spawnSparks(pt.x, pt.y, isEnter ? 10 : 2, isEnter);
            }
        };
        agyFxState.onVisibility = () => {
            if (typeof document === 'undefined') return;
            if (document.hidden) {
                agyFxState.paused = true;
                stopFxLoop();
            } else {
                agyFxState.paused = false;
                if (AGY_CANVAS_AMBIENT_MODES.has(agyFxState.mode) || agyFxState.sparks.length > 0 || agyFxState.ripples.length > 0) {
                    wakeFxLoop();
                }
            }
        };

        if (typeof window !== 'undefined') {
            window.addEventListener('resize', agyFxState.onResize, { passive: true });
            window.addEventListener('mousemove', agyFxState.onMouseMove, { passive: true });
            window.addEventListener('mouseleave', agyFxState.onMouseLeave, { passive: true });
            window.addEventListener('mousedown', agyFxState.onMouseDown, { passive: true });
        }
        document.addEventListener('visibilitychange', agyFxState.onVisibility);
        document.addEventListener('keydown', agyFxState.onKeyDown, true);
    } else {
        const layer = document.getElementById('antigravity-ru-fx-layer');
        if (layer) layer.setAttribute('data-fx-mode', mode);
    }

    if (AGY_CANVAS_AMBIENT_MODES.has(mode)) {
        if (prevMode !== mode || prevIntensity !== intensity || agyFxState.particles.length === 0) {
            const intensityCfg = AGY_FX_INTENSITY_CONFIG[intensity] || AGY_FX_INTENSITY_CONFIG.medium;
            const count = intensityCfg[mode] || 36;
            agyFxState.particles = seedParticles(mode, count, agyFxState.width, agyFxState.height);
        }
    } else {
        agyFxState.particles = [];
    }

    if (prefersReducedMotion()) {
        stopFxLoop();
        renderFxFrame(0);
        return;
    }

    if (document.hidden) {
        agyFxState.paused = true;
        stopFxLoop();
        return;
    }

    if (AGY_CANVAS_AMBIENT_MODES.has(mode)) {
        wakeFxLoop();
    } else {
        renderFxFrame(0);
    }
}

function applyVisualSuite(settingsOverride) {
    if (typeof document === 'undefined') return;
    const cfg = settingsOverride || (typeof getAgySettings === 'function' ? getAgySettings() : {});
    agyFxState.composerGlow = Boolean(cfg.composerGlow);

    const css = buildVisualThemeCss(cfg);
    let styleEl = document.getElementById('antigravity-ru-visual-style');

    if (css) {
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'antigravity-ru-visual-style';
            (document.head || document.documentElement).appendChild(styleEl);
        }
        styleEl.textContent = css;
    } else if (styleEl) {
        styleEl.remove();
    }

    const root = document.documentElement;
    if (root && typeof root.setAttribute === 'function') {
        if (cfg.theme && cfg.theme !== 'default') {
            root.setAttribute('data-agy-theme', cfg.theme);
        } else if (typeof root.removeAttribute === 'function') {
            root.removeAttribute('data-agy-theme');
        }
        if (cfg.accent && cfg.accent !== 'blue') {
            root.setAttribute('data-agy-accent', cfg.accent);
        } else if (typeof root.removeAttribute === 'function') {
            root.removeAttribute('data-agy-accent');
        }
    }

    const pillWrap = document.getElementById('antigravity-ru-switcher-wrap');
    if (pillWrap && typeof pillWrap.setAttribute === 'function') {
        pillWrap.setAttribute('data-autohide', cfg.autoHidePill ? '1' : '0');
    }

    mountWallpaperLayer(cfg);
    mountComposerAura(Boolean(cfg.composerGlow));
    mountAmbientFx(cfg);
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_fx = {
        getState: () => ({
            mode: agyFxState.mode,
            wallpaper: agyWallpaperState.mode,
            intensity: agyFxState.intensity,
            accent: agyFxState.accent,
            cursorGlow: agyFxState.cursorGlow,
            typingSparks: agyFxState.typingSparks,
            composerGlow: agyFxState.composerGlow,
            running: agyFxState.running,
            paused: agyFxState.paused,
            particleCount: agyFxState.particles.length,
            sparkCount: agyFxState.sparks.length
        }),
        apply: () => applyVisualSuite(),
        destroy: destroyAmbientFx,
        resolveComposerCard,
        setCustomWallpaperFile,
        clearCustomWallpaper,
        getCustomWallpaperMeta: () => readStoredCustomWallpaper(),
        THEMES: Object.keys(AGY_THEME_PRESETS),
        ACCENTS: Object.keys(AGY_ACCENT_PALETTES),
        WALLPAPERS: AGY_WALLPAPER_PRESETS.map((w) => w.id),
        FX_MODES: AGY_FX_MODES.map((m) => m.id)
    };
}
