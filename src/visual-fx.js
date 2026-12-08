// Clean-room Ambient FX (Fireflies, Antigravity Stardust, Aurora) & 1-click Theme Suite
// 100% local procedural Canvas2D + CSS: zero network, zero assets, zero CPU when off or hidden.

const AGY_ACCENT_PALETTES = Object.freeze({
    blue: Object.freeze({
        id: 'blue',
        label: 'Синий',
        hex: '#8ab4f8',
        solid: '#2563eb',
        rgb: '138, 180, 248',
        glowRgb: '186, 214, 255'
    }),
    violet: Object.freeze({
        id: 'violet',
        label: 'Фиолетовый',
        hex: '#c4b5fd',
        solid: '#7c3aed',
        rgb: '167, 139, 250',
        glowRgb: '216, 180, 254'
    }),
    emerald: Object.freeze({
        id: 'emerald',
        label: 'Изумруд',
        hex: '#6ee7b7',
        solid: '#059669',
        rgb: '52, 211, 153',
        glowRgb: '167, 243, 208'
    }),
    amber: Object.freeze({
        id: 'amber',
        label: 'Янтарь',
        hex: '#fcd34d',
        solid: '#d97706',
        rgb: '251, 191, 36',
        glowRgb: '254, 240, 138'
    }),
    rose: Object.freeze({
        id: 'rose',
        label: 'Розовый',
        hex: '#fda4af',
        solid: '#e11d48',
        rgb: '251, 113, 133',
        glowRgb: '254, 205, 211'
    }),
    cyan: Object.freeze({
        id: 'cyan',
        label: 'Циан',
        hex: '#67e8f9',
        solid: '#0891b2',
        rgb: '34, 211, 238',
        glowRgb: '165, 243, 252'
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
        tint: 'radial-gradient(ellipse 75% 55% at 50% -10%, rgba(124, 58, 237, 0.16), transparent 68%)',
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

const AGY_FX_MODES = Object.freeze([
    Object.freeze({ id: 'none', label: 'Выкл', hint: '0% CPU' }),
    Object.freeze({ id: 'fireflies', label: 'Светлячки', hint: 'Живые огоньки' }),
    Object.freeze({ id: 'stardust', label: 'Невесомость', hint: 'Космическая пыль' }),
    Object.freeze({ id: 'aurora', label: 'Аврора', hint: 'Сияние фона' })
]);

const AGY_FX_INTENSITY_CONFIG = Object.freeze({
    subtle: Object.freeze({ fireflies: 22, stardust: 34, alpha: 0.55, auroraAlpha: 0.42 }),
    medium: Object.freeze({ fireflies: 38, stardust: 56, alpha: 0.82, auroraAlpha: 0.68 }),
    vivid: Object.freeze({ fireflies: 58, stardust: 84, alpha: 1.0, auroraAlpha: 0.92 })
});

const agyFxState = {
    mode: 'none',
    intensity: 'medium',
    accent: 'blue',
    rafId: 0,
    running: false,
    paused: false,
    particles: [],
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    dpr: 1,
    lastTs: 0,
    mouseX: -9999,
    mouseY: -9999,
    mouseActive: false,
    onResize: null,
    onVisibility: null,
    onMouseMove: null,
    onMouseLeave: null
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

function buildVisualThemeCss(cfg) {
    const theme = getThemePreset(cfg.theme);
    const accent = getAccentPalette(cfg.accent);
    const hasCustomTheme = theme.id !== 'default';
    const hasCustomAccent = accent.id !== 'blue';
    const hasAurora = cfg.ambientFx === 'aurora';
    const hasComposerGlow = Boolean(cfg.composerGlow);
    const intensityCfg = AGY_FX_INTENSITY_CONFIG[cfg.ambientIntensity] || AGY_FX_INTENSITY_CONFIG.medium;

    if (!hasCustomTheme && !hasCustomAccent && !hasAurora && !hasComposerGlow) {
        return '';
    }

    const parts = [
        `:root {
    --agy-accent: ${accent.hex};
    --agy-accent-solid: ${accent.solid};
    --agy-accent-rgb: ${accent.rgb};
    --agy-accent-glow-rgb: ${accent.glowRgb};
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
    backdrop-filter: blur(14px) saturate(135%);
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
form:has(textarea:focus):not(:has(.monaco-editor)),
form:has([contenteditable="true"]:focus):not(:has(.monaco-editor)),
div:has(> textarea:focus):not(.monaco-editor):not(#antigravity-ru-panel),
div:has(> [contenteditable="true"]:focus):not(.monaco-editor):not(#antigravity-ru-panel) {
    border-color: rgba(${accent.rgb}, 0.58) !important;
    box-shadow: 0 0 0 1px rgba(${accent.rgb}, 0.48), 0 0 24px rgba(${accent.rgb}, 0.22), 0 10px 30px rgba(0, 0, 0, 0.36) !important;
    transition: box-shadow 0.28s ease, border-color 0.22s ease;
}
@media (prefers-reduced-motion: no-preference) {
    @keyframes agy-ru-composer-aura {
        0%, 100% {
            box-shadow: 0 0 0 1px rgba(${accent.rgb}, 0.44), 0 0 20px rgba(${accent.rgb}, 0.18), 0 10px 28px rgba(0, 0, 0, 0.34);
        }
        50% {
            box-shadow: 0 0 0 1px rgba(${accent.rgb}, 0.72), 0 0 32px rgba(${accent.rgb}, 0.34), 0 10px 32px rgba(0, 0, 0, 0.40);
        }
    }
    form:has(textarea:focus):not(:has(.monaco-editor)),
    form:has([contenteditable="true"]:focus):not(:has(.monaco-editor)),
    div:has(> textarea:focus):not(.monaco-editor):not(#antigravity-ru-panel),
    div:has(> [contenteditable="true"]:focus):not(.monaco-editor):not(#antigravity-ru-panel) {
        animation: agy-ru-composer-aura 4.8s ease-in-out infinite;
    }
}`);
    }

    if (hasAurora) {
        const a1 = (0.19 * intensityCfg.auroraAlpha).toFixed(3);
        const a2 = (0.14 * intensityCfg.auroraAlpha).toFixed(3);
        const a3 = (0.11 * intensityCfg.auroraAlpha).toFixed(3);
        parts.push(`
#antigravity-ru-fx-layer[data-fx-mode="aurora"] {
    position: fixed;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
    z-index: 2147482900;
    mix-blend-mode: screen;
}
#antigravity-ru-fx-layer .agy-fx-aurora-blob {
    position: absolute;
    border-radius: 50%;
    filter: blur(78px);
    opacity: 0.9;
    will-change: transform;
    pointer-events: none;
}
#antigravity-ru-fx-layer .agy-fx-aurora-a {
    top: -18%;
    left: 14%;
    width: 56vw;
    height: 40vh;
    background: radial-gradient(circle, rgba(${accent.rgb}, ${a1}) 0%, transparent 70%);
}
#antigravity-ru-fx-layer .agy-fx-aurora-b {
    top: -10%;
    right: 4%;
    width: 46vw;
    height: 36vh;
    background: radial-gradient(circle, rgba(${accent.glowRgb}, ${a2}) 0%, transparent 72%);
}
#antigravity-ru-fx-layer .agy-fx-aurora-c {
    bottom: -22%;
    left: 28%;
    width: 52vw;
    height: 34vh;
    background: radial-gradient(circle, rgba(${accent.rgb}, ${a3}) 0%, transparent 72%);
}
@media (prefers-reduced-motion: no-preference) {
    @keyframes agy-ru-aurora-drift-a {
        0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
        50% { transform: translate3d(6vw, 4vh, 0) scale(1.12); }
    }
    @keyframes agy-ru-aurora-drift-b {
        0%, 100% { transform: translate3d(0, 0, 0) scale(1.04); }
        50% { transform: translate3d(-7vw, 5vh, 0) scale(0.94); }
    }
    @keyframes agy-ru-aurora-drift-c {
        0%, 100% { transform: translate3d(0, 0, 0) scale(0.96); }
        50% { transform: translate3d(5vw, -4vh, 0) scale(1.08); }
    }
    #antigravity-ru-fx-layer .agy-fx-aurora-a {
        animation: agy-ru-aurora-drift-a 22s ease-in-out infinite;
    }
    #antigravity-ru-fx-layer .agy-fx-aurora-b {
        animation: agy-ru-aurora-drift-b 26s ease-in-out infinite;
    }
    #antigravity-ru-fx-layer .agy-fx-aurora-c {
        animation: agy-ru-aurora-drift-c 20s ease-in-out infinite;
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

function unbindFxListeners() {
    if (typeof window !== 'undefined') {
        if (agyFxState.onResize) window.removeEventListener('resize', agyFxState.onResize);
        if (agyFxState.onMouseMove) window.removeEventListener('mousemove', agyFxState.onMouseMove);
        if (agyFxState.onMouseLeave) window.removeEventListener('mouseleave', agyFxState.onMouseLeave);
    }
    if (typeof document !== 'undefined' && agyFxState.onVisibility) {
        document.removeEventListener('visibilitychange', agyFxState.onVisibility);
    }
    agyFxState.onResize = null;
    agyFxState.onMouseMove = null;
    agyFxState.onMouseLeave = null;
    agyFxState.onVisibility = null;
}

function destroyAmbientFx() {
    stopFxLoop();
    unbindFxListeners();
    agyFxState.mode = 'none';
    agyFxState.particles = [];
    agyFxState.canvas = null;
    agyFxState.ctx = null;
    agyFxState.paused = false;
    if (typeof document !== 'undefined') {
        const layer = document.getElementById('antigravity-ru-fx-layer');
        if (layer) layer.remove();
    }
}

function seedParticles(mode, count, width, height) {
    const list = [];
    const w = Math.max(width || 1280, 320);
    const h = Math.max(height || 720, 240);
    for (let i = 0; i < count; i++) {
        if (mode === 'fireflies') {
            const sizeBias = Math.pow(Math.random(), 1.45);
            list.push({
                x: Math.random() * w,
                y: Math.random() * h,
                vx: (Math.random() - 0.5) * 14,
                vy: (Math.random() - 0.5) * 12,
                r: 0.9 + sizeBias * 1.7,
                glowR: 6 + sizeBias * 13,
                phase: Math.random() * Math.PI * 2,
                phaseSpeed: 0.7 + Math.random() * 1.05, // ~6-9s smooth pulse (WCAG safe)
                driftAngle: Math.random() * Math.PI * 2,
                driftSpeed: 0.25 + Math.random() * 0.45,
                warm: Math.random() < 0.48
            });
        } else {
            // Antigravity Stardust (3 depth layers rising gently upward)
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
                sparkle: depth > 0.78 && Math.random() < 0.35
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

    if (agyFxState.mode === 'fireflies') {
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.driftAngle += (Math.random() - 0.5) * 0.9 * dtSec + p.driftSpeed * 0.25 * dtSec;
            p.vx += Math.cos(p.driftAngle) * 12 * dtSec;
            p.vy += Math.sin(p.driftAngle) * 12 * dtSec;

            // Gentle damped cursor swirl/avoidance
            if (agyFxState.mouseActive) {
                const dx = p.x - agyFxState.mouseX;
                const dy = p.y - agyFxState.mouseY;
                const distSq = dx * dx + dy * dy;
                if (distSq > 4 && distSq < 16900) {
                    const dist = Math.sqrt(distSq);
                    const force = ((130 - dist) / 130) * 62 * dtSec;
                    p.vx += (dx / dist) * force;
                    p.vy += (dy / dist) * force;
                }
            }

            // Velocity damping
            const damp = Math.pow(0.45, dtSec);
            p.vx *= damp;
            p.vy *= damp;
            p.x += p.vx * dtSec;
            p.y += p.vy * dtSec;

            // Soft wrap around viewport
            const pad = 28;
            if (p.x < -pad) p.x = w + pad;
            else if (p.x > w + pad) p.x = -pad;
            if (p.y < -pad) p.y = h + pad;
            else if (p.y > h + pad) p.y = -pad;

            p.phase += p.phaseSpeed * dtSec;
            const pulse = 0.24 + 0.76 * (0.5 + 0.5 * Math.sin(p.phase));
            const glowAlpha = 0.36 * pulse * alphaScale;
            const coreAlpha = 0.85 * pulse * alphaScale;
            const rgb = p.warm ? '255, 224, 148' : palette.rgb;
            const coreRgb = p.warm ? '255, 248, 224' : palette.glowRgb;
            const haloR = p.glowR * (0.82 + 0.28 * pulse);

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

            if (p.y < -18) {
                p.y = h + 18;
                p.x = Math.random() * w;
            }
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
    }
}

function fxTick(ts) {
    if (!agyFxState.running || agyFxState.paused) return;
    const dtMs = agyFxState.lastTs ? Math.min(Math.max(ts - agyFxState.lastTs, 8), 50) : 16;
    agyFxState.lastTs = ts;
    renderFxFrame(dtMs / 1000);
    if (typeof requestAnimationFrame === 'function') {
        agyFxState.rafId = requestAnimationFrame(fxTick);
    }
}

function mountAmbientFx(cfg) {
    if (typeof document === 'undefined' || !document.body) return;
    if (!isTopBrowserWindow()) return;

    const mode = cfg.ambientFx || 'none';
    const intensity = cfg.ambientIntensity || 'medium';
    const accent = cfg.accent || 'blue';

    if (mode === 'none') {
        destroyAmbientFx();
        return;
    }

    const sameCanvasMode =
        (mode === 'fireflies' || mode === 'stardust') &&
        agyFxState.mode === mode &&
        agyFxState.intensity === intensity &&
        agyFxState.canvas &&
        document.getElementById('antigravity-ru-fx-layer');

    if (sameCanvasMode) {
        agyFxState.accent = accent;
        if (prefersReducedMotion()) {
            renderFxFrame(0);
        }
        return;
    }

    destroyAmbientFx();
    agyFxState.mode = mode;
    agyFxState.intensity = intensity;
    agyFxState.accent = accent;

    const layer = document.createElement('div');
    layer.id = 'antigravity-ru-fx-layer';
    layer.setAttribute('data-fx-mode', mode);
    layer.setAttribute('aria-hidden', 'true');

    if (mode === 'aurora') {
        ['a', 'b', 'c'].forEach((k) => {
            const blob = document.createElement('div');
            blob.className = `agy-fx-aurora-blob agy-fx-aurora-${k}`;
            layer.appendChild(blob);
        });
        document.body.appendChild(layer);
        return;
    }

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

    const intensityCfg = AGY_FX_INTENSITY_CONFIG[intensity] || AGY_FX_INTENSITY_CONFIG.medium;
    const count = mode === 'fireflies' ? intensityCfg.fireflies : intensityCfg.stardust;
    agyFxState.particles = seedParticles(mode, count, agyFxState.width, agyFxState.height);

    agyFxState.onResize = () => {
        resizeFxCanvas();
        if (prefersReducedMotion()) renderFxFrame(0);
    };
    agyFxState.onMouseMove = (ev) => {
        if (!ev) return;
        agyFxState.mouseX = ev.clientX;
        agyFxState.mouseY = ev.clientY;
        agyFxState.mouseActive = true;
    };
    agyFxState.onMouseLeave = () => {
        agyFxState.mouseActive = false;
    };
    agyFxState.onVisibility = () => {
        if (typeof document === 'undefined') return;
        if (document.hidden) {
            agyFxState.paused = true;
            stopFxLoop();
        } else if (!prefersReducedMotion() && (agyFxState.mode === 'fireflies' || agyFxState.mode === 'stardust')) {
            agyFxState.paused = false;
            agyFxState.running = true;
            agyFxState.lastTs = 0;
            if (typeof requestAnimationFrame === 'function') {
                agyFxState.rafId = requestAnimationFrame(fxTick);
            }
        }
    };

    if (typeof window !== 'undefined') {
        window.addEventListener('resize', agyFxState.onResize, { passive: true });
        window.addEventListener('mousemove', agyFxState.onMouseMove, { passive: true });
        window.addEventListener('mouseleave', agyFxState.onMouseLeave, { passive: true });
    }
    document.addEventListener('visibilitychange', agyFxState.onVisibility);

    if (prefersReducedMotion()) {
        // Static gentle frame without continuous loop under prefers-reduced-motion
        renderFxFrame(0);
        return;
    }

    if (document.hidden) {
        agyFxState.paused = true;
        return;
    }

    agyFxState.running = true;
    agyFxState.lastTs = 0;
    if (typeof requestAnimationFrame === 'function') {
        agyFxState.rafId = requestAnimationFrame(fxTick);
    } else {
        renderFxFrame(0.016);
    }
}

function applyVisualSuite(settingsOverride) {
    if (typeof document === 'undefined') return;
    const cfg = settingsOverride || (typeof getAgySettings === 'function' ? getAgySettings() : {});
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

    mountAmbientFx(cfg);
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_fx = {
        getState: () => ({
            mode: agyFxState.mode,
            intensity: agyFxState.intensity,
            accent: agyFxState.accent,
            running: agyFxState.running,
            paused: agyFxState.paused,
            particleCount: agyFxState.particles.length
        }),
        apply: () => applyVisualSuite(),
        destroy: destroyAmbientFx,
        THEMES: Object.keys(AGY_THEME_PRESETS),
        ACCENTS: Object.keys(AGY_ACCENT_PALETTES),
        FX_MODES: AGY_FX_MODES.map((m) => m.id)
    };
}
