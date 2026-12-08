// "Нейро-матрица" — Agent-Reactive Optical Matrix Wallpaper (MIT, 100% local, zero network)
// Activated strictly when wallpaper === 'neural-matrix' (zero CPU/DOM overhead on all other wallpapers).
// Built directly for Antigravity 2.0's real DOM:
//   - Zero floating top HUD pills (pure living background + subtle peripheral edge glow on active states)
//   - Detects Antigravity 2.0 native streamed word spans (<span style="animation: fade-in ...">) with 0 false positives
//   - Detects live code/text streaming inside the active [data-testid="agent-response"] / [data-bubble-side="agent"]
//   - Relays live state signals from child iframes to top window automatically
//   - Rejects project/chat history mounts & sidebar navigation clicks cleanly
//   - Smooth continuous state blending (0 <-> 1 over ~1.4s, integrated phase, zero jumps)

const AGY_PULSE_THEMES = Object.freeze({
    idle: Object.freeze({
        hex: '#8ab4f8',
        c1: null, // dynamically uses user's selected accent palette
        c2: null,
        glow: null,
        speedMul: 0.72
    }),
    thinking: Object.freeze({
        hex: '#c4b5fd',
        c1: [148, 112, 252],
        c2: [129, 140, 248],
        glow: [220, 194, 255],
        speedMul: 1.05
    }),
    streaming: Object.freeze({
        hex: '#34d399',
        c1: [20, 212, 152],
        c2: [34, 211, 238],
        glow: [176, 255, 228],
        speedMul: 1.32
    }),
    tool: Object.freeze({
        hex: '#fcd34d',
        c1: [245, 174, 34],
        c2: [251, 146, 60],
        glow: [254, 240, 158],
        speedMul: 1.12
    }),
    attention: Object.freeze({
        hex: '#fda4af',
        c1: [244, 72, 104],
        c2: [251, 113, 133],
        glow: [255, 206, 214],
        speedMul: 1.18
    })
});

const AGY_MATRIX_RAIN_GLYPHS = '01ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ░▒:+·';
const AGY_MATRIX_BASE_GLYPHS = ['·', '˙', ':', '∘', '+', '░'];

const PULSE_STOP_BTN_RE = /^(?:stop|cancel|interrupt|abort|остановить|отменить|прервать)(?:\s+(?:generating|generation|response|turn|agent|run|task|генерацию|ответ|агента))?$/i;
const PULSE_APPROVAL_BTN_RE = /^(?:allow once|always allow|allow this command|run command|approve command|разрешить один раз|всегда разрешать|выполнить команду|подтвердить выполнение)$/i;
const PULSE_TOOL_TEXT_RE = /\b(?:running command|executing command|running tool|searching codebase)\b|(?:выполнение команды|выполняет команду|запуск команды)/i;
const PULSE_ERROR_TEXT_RE = /\b(?:quota exceeded|rate limit exceeded|request failed)\b|(?:лимит исчерпан|превышен лимит запросов)/i;

const PULSE_HYSTERESIS_HOLD_MS = 1000;
const PULSE_STREAM_GRACE_MS = 2200;
const PULSE_NAV_COOLDOWN_MS = 1200;

const agyPulseState = {
    enabled: false,
    isTopFrame: true,
    state: 'idle',
    stateChangedAt: 0,
    manualOverride: false,
    lastActiveAt: 0,
    lastStreamAt: 0,
    navCooldownUntil: 0,
    streamTicks: [], // Array<{ ts: number, chars: number }>
    tokPerSec: 0,
    observer: null,
    onNavClick: null,
    onSubframeMsg: null,
    scanTimer: 0,
    tickTimer: 0,
    edgeEl: null,
    // Smooth continuous matrix physics (interpolated inside renderNeuralMatrixFrame)
    lastFrameTs: 0,
    phase: 0,
    curSpeed: 0.72,
    curC1: [138, 180, 248],
    curC2: [34, 211, 238],
    curGlow: [186, 214, 255],
    mixThink: 0,
    mixRain: 0,
    mixTool: 0,
    mixAttention: 0,
    rainCols: [],
    rainColCount: 0,
    rainRowCount: 0
};

function isPulseIgnoredNode(node) {
    if (!node) return true;
    const el = node.nodeType === 1 ? node : node.parentElement;
    if (!el || !el.closest) return false;
    return !!el.closest(
        '#antigravity-ru-switcher-wrap, #antigravity-ru-panel, #antigravity-ru-collector, ' +
        '#antigravity-ru-secret-banner, #antigravity-ru-pulse-edge, #antigravity-ru-token-meter, ' +
        '#antigravity-ru-privacy-pill, #antigravity-ru-composer-aura, #antigravity-ru-fx-layer, ' +
        '#antigravity-ru-wallpaper-layer, #antigravity-ru-aurora-layer, ' +
        '.monaco-editor, .xterm, .terminal-container'
    );
}

function hasFadeInWordSpan(node) {
    if (!node || node.nodeType !== 1) return false;
    if (node.tagName === 'SPAN') {
        const animStyle = (node.style && node.style.animation) ||
            (typeof node.getAttribute === 'function' && node.getAttribute('style')) || '';
        if (animStyle && animStyle.includes('fade-in')) return true;
    }
    if (typeof node.querySelector === 'function') {
        try {
            if (node.querySelector('span[style*="fade-in"]')) return true;
        } catch {}
    }
    return false;
}

function isHistoryContainerMount(node) {
    if (!node || node.nodeType !== 1) return false;
    if (typeof node.getAttribute === 'function') {
        const tid = node.getAttribute('data-testid') || '';
        if (tid === 'user-message-content' || tid === 'agent-response') return true;
        const side = node.getAttribute('data-bubble-side') || '';
        if (side === 'user' || side === 'agent') return true;
    }
    if (typeof node.querySelectorAll === 'function') {
        try {
            const turns = node.querySelectorAll('[data-testid="user-message-content"], [data-testid="agent-response"], [data-bubble-side="agent"]');
            if (turns && turns.length >= 2) return true;
        } catch {}
    }
    return false;
}

function isInsideAgentResponse(node) {
    const el = node && (node.nodeType === 1 ? node : node.parentElement);
    if (!el || !el.closest) return false;
    if (isPulseIgnoredNode(el)) return false;
    const tag = el.tagName;
    if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SCRIPT' || tag === 'STYLE' || el.isContentEditable) return false;
    if (el.closest('textarea, input, [contenteditable="true"], [data-testid="user-message-content"], [data-bubble-side="user"], [role="menu"], [role="listbox"], [role="tree"], [role="tablist"], aside, nav, header, footer')) {
        return false;
    }
    return !!el.closest(
        '[data-testid="agent-response"], [data-bubble-side="agent"], .prose, .markdown-body, ' +
        '.rendered-markdown, [class*="markdown"], [class*="message"], [class*="response"], [class*="assistant"]'
    );
}

function parseRgbTuple(rgbStr, fallback) {
    if (typeof rgbStr !== 'string') return fallback;
    const m = rgbStr.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : fallback;
}

function hexToRgbTuple(hex, fallback) {
    if (typeof hex !== 'string') return fallback;
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return fallback;
    const n = parseInt(clean, 16);
    if (Number.isNaN(n)) return fallback;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbTupleToCss(arr) {
    return `${Math.round(arr[0])}, ${Math.round(arr[1])}, ${Math.round(arr[2])}`;
}

function rgbTupleToHex(arr) {
    const h2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
    return `#${h2(arr[0])}${h2(arr[1])}${h2(arr[2])}`;
}

function lerpTuple3(cur, target, k) {
    cur[0] += (target[0] - cur[0]) * k;
    cur[1] += (target[1] - cur[1]) * k;
    cur[2] += (target[2] - cur[2]) * k;
}

function ensureRainColumns(cols, rows) {
    if (agyPulseState.rainColCount === cols && agyPulseState.rainRowCount === rows && agyPulseState.rainCols.length === cols) {
        return agyPulseState.rainCols;
    }
    agyPulseState.rainColCount = cols;
    agyPulseState.rainRowCount = rows;
    const out = [];
    for (let c = 0; c < cols; c++) {
        const seed = Math.sin(c * 127.1 + 311.7) * 43758.5453;
        const f1 = seed - Math.floor(seed);
        const seed2 = Math.sin(c * 269.5 + 183.3) * 43758.5453;
        const f2 = seed2 - Math.floor(seed2);
        out.push({
            head: f1 * (rows + 10) - 6,
            speed: 6.2 + f2 * 9.8,
            tailLen: 9 + Math.floor(f1 * 15),
            glyphOffset: Math.floor(f2 * AGY_MATRIX_RAIN_GLYPHS.length),
            activeBias: 0.70 + f1 * 0.30
        });
    }
    agyPulseState.rainCols = out;
    return out;
}

// Main live Canvas2D renderer called from visual-fx.js when wallpaper === 'neural-matrix'
function renderNeuralMatrixFrame(ctx, w, h, nowMs, wpState, basePal) {
    if (!ctx) return;
    const prevTs = agyPulseState.lastFrameTs || nowMs || 0;
    const dt = Math.min(0.08, Math.max(0.001, ((nowMs || 0) - prevTs) * 0.001));
    agyPulseState.lastFrameTs = nowMs || 0;

    const st = agyPulseState.enabled ? agyPulseState.state : 'idle';
    const theme = AGY_PULSE_THEMES[st] || AGY_PULSE_THEMES.idle;

    const palC1 = parseRgbTuple(basePal && basePal.rgb, [138, 180, 248]);
    const palGlow = parseRgbTuple(basePal && basePal.glowRgb, [186, 214, 255]);
    const palC2 = hexToRgbTuple(basePal && basePal.prismB, [34, 211, 238]);

    const targetC1 = theme.c1 || palC1;
    const targetC2 = theme.c2 || palC2;
    const targetGlow = theme.glow || palGlow;

    const blendK = 1 - Math.exp(-dt * 2.1);
    const fastK = 1 - Math.exp(-dt * 2.8);

    lerpTuple3(agyPulseState.curC1, targetC1, blendK);
    lerpTuple3(agyPulseState.curC2, targetC2, blendK);
    lerpTuple3(agyPulseState.curGlow, targetGlow, blendK);

    const streamBoost = st === 'streaming' ? Math.min(0.55, agyPulseState.tokPerSec / 80) : 0;
    const targetSpeed = theme.speedMul + streamBoost;
    agyPulseState.curSpeed += (targetSpeed - agyPulseState.curSpeed) * fastK;
    agyPulseState.phase += dt * agyPulseState.curSpeed;

    agyPulseState.mixThink += ((st === 'thinking' ? 1 : 0) - agyPulseState.mixThink) * blendK;
    agyPulseState.mixRain += ((st === 'streaming' ? 1 : 0) - agyPulseState.mixRain) * blendK;
    agyPulseState.mixTool += ((st === 'tool' ? 1 : 0) - agyPulseState.mixTool) * blendK;
    agyPulseState.mixAttention += ((st === 'attention' ? 1 : 0) - agyPulseState.mixAttention) * blendK;

    const t = agyPulseState.phase;
    const mThink = agyPulseState.mixThink;
    const mRain = agyPulseState.mixRain;
    const mTool = agyPulseState.mixTool;
    const mAttn = agyPulseState.mixAttention;

    const c1Css = rgbTupleToCss(agyPulseState.curC1);
    const c2Css = rgbTupleToCss(agyPulseState.curC2);
    const glowCss = rgbTupleToCss(agyPulseState.curGlow);

    ctx.clearRect(0, 0, w, h);

    // 1. Subtle Volumetric Bottom Optical Aurora Pool
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const swayA = Math.sin(t * 0.34) * w * 0.055;
    const swayB = Math.cos(t * 0.27) * w * 0.06;
    const lobes = [
        { x: w * 0.42 + swayA, y: h * 0.93, rx: w * 0.36, ry: h * 0.40, c0: `rgba(${c1Css}, 0.48)`, c1: `rgba(${c1Css}, 0.14)` },
        { x: w * 0.58 + swayB, y: h * 0.94, rx: w * 0.32, ry: h * 0.36, c0: `rgba(${c2Css}, 0.34)`, c1: `rgba(${glowCss}, 0.10)` },
        { x: w * 0.50, y: h * 0.10, rx: w * 0.30, ry: h * 0.22, c0: `rgba(${c1Css}, ${(0.09 + (mThink + mRain + mAttn) * 0.08).toFixed(3)})`, c1: 'rgba(0,0,0,0)' }
    ];
    for (let i = 0; i < lobes.length; i++) {
        const lb = lobes[i];
        ctx.save();
        ctx.translate(lb.x, lb.y);
        ctx.scale(1, lb.ry / lb.rx);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, lb.rx);
        g.addColorStop(0, lb.c0);
        g.addColorStop(0.55, lb.c1);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, lb.rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // 2. Unified Optical Micro-Glyph Matrix + Smooth State Overlays
    const stepX = 16;
    const stepY = 18;
    const cols = Math.ceil(w / stepX);
    const rows = Math.ceil(h / stepY);
    const rainCols = ensureRainColumns(cols, rows);

    if (mRain > 0.015) {
        const rainSpeedScale = 0.65 + mRain * 0.55;
        for (let c = 0; c < cols; c++) {
            const rc = rainCols[c];
            rc.head += rc.speed * dt * rainSpeedScale;
            if (rc.head - rc.tailLen > rows + 2) {
                rc.head = -Math.random() * 7 - 1;
                rc.glyphOffset = (rc.glyphOffset + 7) % AGY_MATRIX_RAIN_GLYPHS.length;
            }
        }
    }

    const ripples = (wpState && wpState.ripples) || [];
    for (let r = ripples.length - 1; r >= 0; r--) {
        const rp = ripples[r];
        rp.age = ((nowMs || 0) - rp.born) * 0.001;
        if (rp.age > 1.8) ripples.splice(r, 1);
    }

    ctx.font = '600 11.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const invW = 1 / w;
    const invH = 1 / h;
    const hasMouse = Boolean(wpState && wpState.mouseActive);
    const mx = wpState ? wpState.mouseX : -9999;
    const my = wpState ? wpState.mouseY : -9999;

    const radarCx = w * 0.50;
    const radarCy = h * 0.72;
    const radarMaxR = Math.hypot(w * 0.62, h * 0.75);
    const radarR1 = ((t * 0.24) % 1) * radarMaxR;
    const radarR2 = (((t * 0.24) + 0.5) % 1) * radarMaxR;
    const scanY = ((t * 0.28) % 1) * h;

    const glyphTick = Math.floor(t * 7.5);
    const rainLen = AGY_MATRIX_RAIN_GLYPHS.length;

    for (let row = 0; row < rows; row++) {
        const y = 9 + row * stepY;
        const ny = y * invH;
        const verticalMask = 0.34 + Math.pow(ny, 1.35) * 0.66;

        let toolRowGlow = 0;
        if (mTool > 0.02) {
            const dyScan = Math.abs(y - scanY);
            if (dyScan < 68) {
                const band = 1 - dyScan / 68;
                toolRowGlow = band * band * mTool * 0.78;
            }
        }

        for (let col = 0; col < cols; col++) {
            const x = 8 + col * stepX;
            const nx = x * invW;

            // Safe Reading Zone mask: dims center chat corridor (~26%) so text/code stay razor-sharp
            const centerX = Math.max(0, 1 - Math.abs(nx - 0.50) / 0.31);
            const centerY = ny > 0.06 && ny < 0.78
                ? Math.min(1, Math.sin(((ny - 0.06) / 0.72) * Math.PI) * 1.45)
                : 0;
            const inReadingZone = centerX * centerY;
            const textSafeScale = 1 - inReadingZone * 0.74;

            const dxCenter = (nx - 0.50) * 1.35;
            const dyBottom = (ny - 0.90) * 1.12;
            const bottomDome = Math.max(0, 1 - (dxCenter * dxCenter + dyBottom * dyBottom) * 1.08);
            const w1 = Math.sin(nx * 5.2 + t * 0.52 + Math.cos(ny * 3.4 - t * 0.34));
            const w2 = Math.cos(ny * 4.2 - nx * 2.6 + t * 0.38);
            const caustic = Math.pow(Math.max(0, 0.5 + 0.5 * (w1 * w2)), 1.45);
            const colMod = 0.68 + 0.32 * Math.sin(x * 0.05 + t * 0.8 + ny * 2.2);

            let lum = (caustic * 0.66 * verticalMask + bottomDome * 0.54) * colMod * (1 - mRain * 0.42);
            let useRainGlyph = false;
            let isRainHead = false;
            let rainBoost = 0;

            if (mThink > 0.02) {
                const distR = Math.hypot(x - radarCx, y - radarCy);
                const d1 = Math.abs(distR - radarR1);
                const d2 = Math.abs(distR - radarR2);
                const ringWidth = 58;
                let ringEnergy = 0;
                if (d1 < ringWidth) ringEnergy = Math.max(ringEnergy, 1 - d1 / ringWidth);
                if (d2 < ringWidth) ringEnergy = Math.max(ringEnergy, 1 - d2 / ringWidth);
                lum += ringEnergy * ringEnergy * mThink * 0.85 * (0.45 + 0.55 * textSafeScale);
            }

            if (mRain > 0.02) {
                const rc = rainCols[col];
                const distFromHead = rc.head - row;
                if (distFromHead >= 0 && distFromHead <= rc.tailLen) {
                    const tailNorm = 1 - distFromHead / rc.tailLen;
                    const shaped = Math.pow(tailNorm, 1.15) * rc.activeBias;
                    rainBoost = shaped * mRain * textSafeScale;
                    if (rainBoost > 0.07) {
                        useRainGlyph = true;
                        isRainHead = distFromHead < 1.35;
                        lum = Math.max(lum, rainBoost * (isRainHead ? 1.18 : 0.94));
                    }
                }
            }

            if (toolRowGlow > 0.02) {
                lum += toolRowGlow * (0.38 + 0.62 * textSafeScale);
            }

            if (mAttn > 0.02) {
                const edgeDist = Math.min(nx, 1 - nx, ny, 1 - ny);
                if (edgeDist < 0.22) {
                    const edgeGlow = (1 - edgeDist / 0.22);
                    const beat = 0.65 + 0.35 * Math.sin(t * 3.8);
                    lum += edgeGlow * edgeGlow * mAttn * beat * 0.85;
                }
            }

            if (hasMouse) {
                const mdx = x - mx;
                const mdy = y - my;
                const md2 = mdx * mdx + mdy * mdy;
                if (md2 < 48400) {
                    const mFalloff = 1 - Math.sqrt(md2) / 220;
                    lum += mFalloff * mFalloff * 0.58;
                }
            }

            for (let r = 0; r < ripples.length; r++) {
                const rp = ripples[r];
                const waveR = rp.age * 280;
                const dist = Math.hypot(x - rp.x, y - rp.y);
                const band = Math.abs(dist - waveR);
                if (band < 52) {
                    const fade = Math.max(0, 1 - rp.age / 1.8);
                    lum += (1 - band / 52) * fade * 0.78;
                }
            }

            const effectiveLum = useRainGlyph ? lum : lum * (0.48 + 0.52 * textSafeScale);
            if (effectiveLum < 0.14) continue;

            const clamped = Math.min(effectiveLum, 1.0);
            let ch;
            if (useRainGlyph) {
                const rc = rainCols[col];
                const gIdx = Math.abs(rc.glyphOffset + row * 3 + col * 5 + (isRainHead ? glyphTick : Math.floor(glyphTick * 0.25))) % rainLen;
                ch = AGY_MATRIX_RAIN_GLYPHS.charAt(gIdx);
            } else {
                const idx = Math.min(
                    AGY_MATRIX_BASE_GLYPHS.length - 1,
                    Math.floor(((clamped - 0.14) / 0.86) * AGY_MATRIX_BASE_GLYPHS.length)
                );
                ch = AGY_MATRIX_BASE_GLYPHS[idx];
            }

            const alpha = Math.min(0.90, (clamped - 0.10) * (useRainGlyph ? 0.96 : 0.86));
            if (isRainHead || clamped > 0.72) {
                ctx.fillStyle = `rgba(${glowCss}, ${alpha.toFixed(2)})`;
            } else if (useRainGlyph && rainBoost > 0.35) {
                ctx.fillStyle = `rgba(${c2Css}, ${alpha.toFixed(2)})`;
            } else {
                ctx.fillStyle = `rgba(${c1Css}, ${alpha.toFixed(2)})`;
            }
            ctx.fillText(ch, x, y);
        }
    }

    ctx.restore();
}

function buildNeuralPulseCss() {
    return `
@property --agy-pulse-c1 {
    syntax: '<color>';
    initial-value: #8ab4f8;
    inherits: true;
}
@property --agy-pulse-c2 {
    syntax: '<color>';
    initial-value: #22d3ee;
    inherits: true;
}
:root {
    --agy-pulse-c1: #8ab4f8;
    --agy-pulse-c2: #22d3ee;
    transition: --agy-pulse-c1 1.2s cubic-bezier(0.22, 1, 0.36, 1),
                --agy-pulse-c2 1.2s cubic-bezier(0.22, 1, 0.36, 1);
}
#antigravity-ru-pulse-edge {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 2147482906;
    opacity: 0;
    transition: opacity 0.65s ease;
}
#antigravity-ru-pulse-edge[data-active="1"] {
    opacity: 1;
}
#antigravity-ru-pulse-edge .agy-pulse-beam {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: linear-gradient(
        90deg,
        transparent 0%,
        color-mix(in srgb, var(--agy-pulse-c2) 30%, transparent) 18%,
        var(--agy-pulse-c1) 50%,
        color-mix(in srgb, var(--agy-pulse-c2) 30%, transparent) 82%,
        transparent 100%
    );
    box-shadow: 0 0 16px color-mix(in srgb, var(--agy-pulse-c1) 68%, transparent);
    transform-origin: center;
}
#antigravity-ru-pulse-edge .agy-pulse-halo {
    position: absolute;
    inset: 0;
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--agy-pulse-c1) 18%, transparent),
                inset 0 0 36px color-mix(in srgb, var(--agy-pulse-c1) 7%, transparent);
    transition: box-shadow 0.85s ease;
}
#antigravity-ru-pulse-edge[data-state="attention"] .agy-pulse-halo {
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--agy-pulse-c1) 56%, transparent),
                inset 0 0 68px color-mix(in srgb, var(--agy-pulse-c1) 22%, transparent);
}
@media (prefers-reduced-motion: no-preference) {
    @keyframes agy-pulse-sweep {
        0%, 100% { transform: scaleX(0.45); opacity: 0.56; }
        50% { transform: scaleX(1); opacity: 1; }
    }
    @keyframes agy-pulse-alert-halo {
        0%, 100% { opacity: 0.65; }
        50% { opacity: 1; }
    }
    #antigravity-ru-pulse-edge[data-active="1"] .agy-pulse-beam {
        animation: agy-pulse-sweep 2.8s ease-in-out infinite;
    }
    #antigravity-ru-pulse-edge[data-state="attention"] .agy-pulse-halo {
        animation: agy-pulse-alert-halo 1.8s ease-in-out infinite;
    }
}
`;
}

function updatePulseDom() {
    if (typeof document === 'undefined' || !agyPulseState.isTopFrame) return;
    const state = agyPulseState.enabled ? agyPulseState.state : 'idle';
    const theme = AGY_PULSE_THEMES[state] || AGY_PULSE_THEMES.idle;
    const active = agyPulseState.enabled && state !== 'idle';

    const root = document.documentElement;
    if (root && typeof root.setAttribute === 'function') {
        if (root.style && typeof root.style.setProperty === 'function') {
            const c2Hex = theme.c2 ? rgbTupleToHex(theme.c2) : '#22d3ee';
            root.style.setProperty('--agy-pulse-c1', theme.hex);
            root.style.setProperty('--agy-pulse-c2', c2Hex);
        }
        if (active) {
            root.setAttribute('data-agy-pulse', state);
        } else if (typeof root.removeAttribute === 'function') {
            root.removeAttribute('data-agy-pulse');
        }
    }

    if (agyPulseState.edgeEl) {
        agyPulseState.edgeEl.setAttribute('data-active', active ? '1' : '0');
        agyPulseState.edgeEl.setAttribute('data-state', state);
    }
}

function relayStateToTopFrame(state, tokPerSec) {
    if (agyPulseState.isTopFrame || typeof window === 'undefined') return;
    try {
        if (window.top && window.top !== window && typeof window.top.postMessage === 'function') {
            window.top.postMessage({
                type: 'ANTIGRAVITY_RU_PULSE_SIGNAL',
                state,
                tokPerSec: tokPerSec || 0
            }, '*');
        }
    } catch {}
}

function setNeuralPulseState(nextState, meta) {
    if (!AGY_PULSE_THEMES[nextState]) nextState = 'idle';
    const prev = agyPulseState.state;
    const now = Date.now();
    const opts = meta && typeof meta === 'object' ? meta : {};

    if (nextState !== 'idle') {
        agyPulseState.lastActiveAt = now;
    }
    if (nextState !== prev) {
        agyPulseState.stateChangedAt = now;
    }

    if (typeof opts.tokPerSec === 'number') {
        const incoming = Math.max(0, opts.tokPerSec);
        agyPulseState.tokPerSec = opts.manual || agyPulseState.tokPerSec === 0
            ? incoming
            : agyPulseState.tokPerSec * 0.65 + incoming * 0.35;
    }
    agyPulseState.manualOverride = Boolean(opts.manual);
    agyPulseState.state = nextState;

    if (opts.instantColor) {
        const theme = AGY_PULSE_THEMES[nextState] || AGY_PULSE_THEMES.idle;
        if (theme.c1) agyPulseState.curC1 = theme.c1.slice();
        if (theme.c2) agyPulseState.curC2 = theme.c2.slice();
        if (theme.glow) agyPulseState.curGlow = theme.glow.slice();
        agyPulseState.mixThink = nextState === 'thinking' ? 1 : 0;
        agyPulseState.mixRain = nextState === 'streaming' ? 1 : 0;
        agyPulseState.mixTool = nextState === 'tool' ? 1 : 0;
        agyPulseState.mixAttention = nextState === 'attention' ? 1 : 0;
    }

    if (nextState === 'idle') {
        agyPulseState.tokPerSec = 0;
        agyPulseState.streamTicks = [];
        agyPulseState.manualOverride = false;
    }

    if (agyPulseState.isTopFrame) {
        updatePulseDom();
    } else if (nextState !== prev || nextState === 'streaming') {
        relayStateToTopFrame(nextState, agyPulseState.tokPerSec);
    }
    return agyPulseState.state;
}

// Records either a native Antigravity fade-in word-stream burst (immediate=true) or an incremental code/text delta
function recordStreamTick(chars, now, immediate) {
    if (chars <= 0) return false;
    if (!immediate && now < agyPulseState.navCooldownUntil) return false;

    const ticks = agyPulseState.streamTicks;
    if (immediate) {
        // Antigravity 2.0 native <span style="animation: fade-in ..."> word stream -> 100% live AI output!
        ticks.push({ ts: now, chars: Math.min(chars, 260), native: true });
        agyPulseState.lastStreamAt = now;
        agyPulseState.lastActiveAt = now;
        return true;
    }

    // For non-fade-in streaming (e.g. code blocks), reject huge single-frame history dumps
    if (chars > 240) return false;
    if (ticks.length > 0 && now - ticks[ticks.length - 1].ts < 30) {
        ticks[ticks.length - 1].chars += chars;
        if (ticks[ticks.length - 1].chars > 300) {
            ticks.pop();
            return false;
        }
        return true;
    }
    ticks.push({ ts: now, chars, native: false });
    agyPulseState.lastStreamAt = now;
    agyPulseState.lastActiveAt = now;
    return true;
}

function evaluateLiveStream(now) {
    const cutoff = now - 2000;
    const ticks = agyPulseState.streamTicks;
    while (ticks.length > 0 && ticks[0].ts < cutoff) ticks.shift();
    if (ticks.length === 0) return { isStreaming: false, tokPerSec: 0 };

    let hasNativeFade = false;
    let sumChars = 0;
    for (let i = 0; i < ticks.length; i++) {
        if (ticks[i].native) hasNativeFade = true;
        sumChars += ticks[i].chars;
    }

    const recent = (now - agyPulseState.lastStreamAt) < PULSE_STREAM_GRACE_MS;
    if (!recent) return { isStreaming: false, tokPerSec: 0 };

    // Native fade-in word spans are an unambiguous ground-truth streaming signal (no 4-tick wait needed!)
    if (hasNativeFade) {
        const spanSec = ticks.length > 1 ? Math.max(0.35, (ticks[ticks.length - 1].ts - ticks[0].ts) / 1000) : 0.4;
        return { isStreaming: true, tokPerSec: (sumChars / spanSec) / 3.2 };
    }

    // Fallback incremental streaming (code blocks / plain text): require >=3 distinct ticks across >=220ms
    if (ticks.length < 3) return { isStreaming: false, tokPerSec: 0 };
    const spanMs = ticks[ticks.length - 1].ts - ticks[0].ts;
    if (spanMs < 220) return { isStreaming: false, tokPerSec: 0 };
    const charsPerSec = sumChars / Math.max(0.35, spanMs / 1000);
    return { isStreaming: charsPerSec >= 6, tokPerSec: charsPerSec / 3.2 };
}

function readButtonLabelSignals(btn) {
    const parts = [];
    const txt = (btn.textContent || '').trim();
    if (txt && txt.length <= 48) parts.push(txt);
    if (typeof btn.getAttribute === 'function') {
        const aria = (btn.getAttribute('aria-label') || '').trim();
        const title = (btn.getAttribute('title') || '').trim();
        const orig = (btn.getAttribute('data-original-text') || '').trim();
        if (aria && aria.length <= 56) parts.push(aria);
        if (title && title.length <= 56) parts.push(title);
        if (orig && orig.length <= 48) parts.push(orig);
    }
    return parts;
}

function detectAgentDomState() {
    if (!agyPulseState.enabled || agyPulseState.manualOverride || typeof document === 'undefined' || !document.body) {
        return agyPulseState.state;
    }
    const now = Date.now();
    const curState = agyPulseState.state;
    const heldMs = now - agyPulseState.stateChangedAt;

    // 1. Live streaming check (native fade-in word spans bypass nav cooldown!)
    const stream = evaluateLiveStream(now);
    if (stream.isStreaming) {
        return setNeuralPulseState('streaming', { tokPerSec: stream.tokPerSec });
    }

    if (now < agyPulseState.navCooldownUntil) {
        if (curState !== 'idle') return setNeuralPulseState('idle');
        return 'idle';
    }

    let hasStopBtn = false;
    let hasApprovalBtn = false;
    let hasErrorAlert = false;

    if (typeof document.querySelectorAll === 'function') {
        const buttons = document.querySelectorAll('button, [role="button"]');
        const limit = Math.min(buttons.length, 220);
        for (let i = 0; i < limit; i++) {
            const btn = buttons[i];
            if (!btn || isPulseIgnoredNode(btn)) continue;
            if (btn.disabled || (typeof btn.getAttribute === 'function' && btn.getAttribute('aria-disabled') === 'true')) continue;
            if (btn.closest && btn.closest('nav, aside, header, [role="tablist"], [role="menubar"], [role="dialog"]')) continue;
            const signals = readButtonLabelSignals(btn);
            for (let s = 0; s < signals.length; s++) {
                const sig = signals[s];
                if (PULSE_STOP_BTN_RE.test(sig)) {
                    hasStopBtn = true;
                } else if (PULSE_APPROVAL_BTN_RE.test(sig)) {
                    hasApprovalBtn = true;
                }
            }
        }

        const alerts = document.querySelectorAll('[role="alert"]');
        for (let i = 0; i < alerts.length; i++) {
            const al = alerts[i];
            if (!al || isPulseIgnoredNode(al)) continue;
            const t = (al.textContent || '').trim();
            if (t && PULSE_ERROR_TEXT_RE.test(t)) {
                hasErrorAlert = true;
                break;
            }
        }
    }

    if (hasApprovalBtn || hasErrorAlert) {
        return setNeuralPulseState('attention');
    }

    if (hasStopBtn) {
        let hasToolStatus = false;
        if (typeof document.querySelectorAll === 'function') {
            const statusNodes = document.querySelectorAll('[role="status"], [data-testid*="tool"], [aria-busy="true"]');
            const slim = Math.min(statusNodes.length, 40);
            for (let i = 0; i < slim; i++) {
                const node = statusNodes[i];
                if (!node || isPulseIgnoredNode(node)) continue;
                const txt = (node.textContent || '').slice(0, 140);
                if (PULSE_TOOL_TEXT_RE.test(txt)) {
                    hasToolStatus = true;
                    break;
                }
            }
        }

        if (hasToolStatus) {
            if (curState === 'streaming' && heldMs < PULSE_HYSTERESIS_HOLD_MS) return curState;
            return setNeuralPulseState('tool');
        }
        if ((curState === 'streaming' || curState === 'tool') && heldMs < PULSE_HYSTERESIS_HOLD_MS) {
            return curState;
        }
        return setNeuralPulseState('thinking');
    }

    if (curState !== 'idle' && now - agyPulseState.lastActiveAt >= 1400) {
        return setNeuralPulseState('idle');
    }

    return agyPulseState.state;
}

function schedulePulseScan(delayMs) {
    if (!agyPulseState.enabled || agyPulseState.manualOverride) return;
    if (agyPulseState.scanTimer) return;
    agyPulseState.scanTimer = setTimeout(() => {
        agyPulseState.scanTimer = 0;
        detectAgentDomState();
    }, typeof delayMs === 'number' ? delayMs : 140);
}

function destroyNeuralPulse() {
    agyPulseState.enabled = false;
    agyPulseState.manualOverride = false;
    agyPulseState.state = 'idle';
    agyPulseState.mixThink = 0;
    agyPulseState.mixRain = 0;
    agyPulseState.mixTool = 0;
    agyPulseState.mixAttention = 0;
    agyPulseState.lastFrameTs = 0;
    agyPulseState.streamTicks = [];

    if (agyPulseState.observer) {
        try { agyPulseState.observer.disconnect(); } catch {}
        agyPulseState.observer = null;
    }
    if (agyPulseState.scanTimer) {
        clearTimeout(agyPulseState.scanTimer);
        agyPulseState.scanTimer = 0;
    }
    if (agyPulseState.tickTimer) {
        clearInterval(agyPulseState.tickTimer);
        agyPulseState.tickTimer = 0;
    }
    if (typeof window !== 'undefined' && agyPulseState.onSubframeMsg) {
        window.removeEventListener('message', agyPulseState.onSubframeMsg);
    }
    if (typeof document !== 'undefined') {
        if (agyPulseState.onNavClick) {
            document.removeEventListener('click', agyPulseState.onNavClick, true);
        }
        const edge = document.getElementById('antigravity-ru-pulse-edge');
        if (edge) edge.remove();
        const style = document.getElementById('antigravity-ru-pulse-style');
        if (style) style.remove();
        if (document.documentElement && typeof document.documentElement.removeAttribute === 'function') {
            document.documentElement.removeAttribute('data-agy-pulse');
        }
    }
    agyPulseState.onNavClick = null;
    agyPulseState.onSubframeMsg = null;
    agyPulseState.edgeEl = null;
}

function syncNeuralPulseState(enabled) {
    if (typeof document === 'undefined' || !document.body) return;
    let isTop = true;
    try { isTop = window.self === window.top; } catch { isTop = false; }

    if (!enabled) {
        destroyNeuralPulse();
        return;
    }

    if (agyPulseState.enabled && (!isTop || document.getElementById('antigravity-ru-pulse-edge'))) {
        if (isTop) updatePulseDom();
        return;
    }

    destroyNeuralPulse();
    agyPulseState.enabled = true;
    agyPulseState.isTopFrame = isTop;

    if (isTop) {
        const style = document.createElement('style');
        style.id = 'antigravity-ru-pulse-style';
        style.textContent = buildNeuralPulseCss();
        (document.head || document.documentElement).appendChild(style);

        const edge = document.createElement('div');
        edge.id = 'antigravity-ru-pulse-edge';
        edge.setAttribute('aria-hidden', 'true');
        edge.setAttribute('data-active', '0');
        edge.setAttribute('data-state', 'idle');
        const halo = document.createElement('div');
        halo.className = 'agy-pulse-halo';
        const beam = document.createElement('div');
        beam.className = 'agy-pulse-beam';
        edge.appendChild(halo);
        edge.appendChild(beam);
        document.body.appendChild(edge);
        agyPulseState.edgeEl = edge;

        // Accept state relays from same-window child iframes where Antigravity chat may be hosted
        agyPulseState.onSubframeMsg = (ev) => {
            if (!ev || !ev.data || ev.data.type !== 'ANTIGRAVITY_RU_PULSE_SIGNAL') return;
            if (!agyPulseState.enabled || agyPulseState.manualOverride) return;
            const st = ev.data.state;
            if (AGY_PULSE_THEMES[st]) {
                setNeuralPulseState(st, { tokPerSec: Number(ev.data.tokPerSec) || 0 });
            }
        };
        if (typeof window !== 'undefined') {
            window.addEventListener('message', agyPulseState.onSubframeMsg);
        }
    }

    agyPulseState.onNavClick = (ev) => {
        const t = ev && ev.target;
        if (!t || !t.closest || isPulseIgnoredNode(t)) return;
        if (t.closest('aside, nav, [role="tree"], [role="tablist"], [role="tab"], [role="listitem"]')) {
            agyPulseState.navCooldownUntil = Date.now() + PULSE_NAV_COOLDOWN_MS;
            agyPulseState.streamTicks = [];
        }
    };
    document.addEventListener('click', agyPulseState.onNavClick, true);

    if (typeof MutationObserver !== 'undefined') {
        agyPulseState.observer = new MutationObserver((mutations) => {
            if (!agyPulseState.enabled || agyPulseState.manualOverride) return;
            const now = Date.now();
            let nativeFadeChars = 0;
            let fallbackChars = 0;
            let mountedHistoryTurns = 0;
            let sawRelevant = false;

            for (let i = 0; i < mutations.length; i++) {
                const m = mutations[i];
                if (!m || isPulseIgnoredNode(m.target)) continue;
                sawRelevant = true;

                if (m.type === 'characterData' && isInsideAgentResponse(m.target)) {
                    const prevLen = m.oldValue ? m.oldValue.length : 0;
                    const curLen = m.target.nodeValue ? m.target.nodeValue.length : 0;
                    if (curLen > prevLen) fallbackChars += (curLen - prevLen);
                } else if (m.type === 'childList' && m.addedNodes && m.addedNodes.length > 0) {
                    const targetInAgent = isInsideAgentResponse(m.target);
                    for (let j = 0; j < m.addedNodes.length; j++) {
                        const n = m.addedNodes[j];
                        if (!n || isPulseIgnoredNode(n)) continue;
                        // 1. Ground-truth Antigravity 2.0 streamed word spans (<span style="animation: fade-in ...">)
                        if (n.nodeType === 1 && hasFadeInWordSpan(n)) {
                            const txt = n.textContent || '';
                            nativeFadeChars += Math.max(4, txt.length);
                            continue;
                        }
                        // 2. Detect bulk chat history mount (project/conversation switch)
                        if (n.nodeType === 1 && isHistoryContainerMount(n)) {
                            mountedHistoryTurns++;
                            continue;
                        }
                        // 3. Fallback incremental streaming inside an already-mounted agent response (e.g. code blocks)
                        if (targetInAgent) {
                            const txt = n.textContent || '';
                            if (txt.length > 0) fallbackChars += txt.length;
                        }
                    }
                }
            }

            // Native fade-in word spans ALWAYS indicate live AI streaming!
            if (nativeFadeChars > 0) {
                recordStreamTick(nativeFadeChars, now, true);
                detectAgentDomState();
                return;
            }

            // Mounting entire conversation turns = switching projects/chats -> cooldown & ignore
            if (mountedHistoryTurns >= 2) {
                agyPulseState.navCooldownUntil = now + 900;
                agyPulseState.streamTicks = [];
                return;
            }

            if (fallbackChars > 0 && now >= agyPulseState.navCooldownUntil) {
                recordStreamTick(fallbackChars, now, false);
            }
            if (sawRelevant) {
                schedulePulseScan(150);
            }
        });
        try {
            agyPulseState.observer.observe(document.body, {
                childList: true,
                subtree: true,
                characterData: true,
                characterDataOldValue: true
            });
        } catch {}
    }

    agyPulseState.tickTimer = setInterval(() => {
        if (!agyPulseState.enabled || agyPulseState.manualOverride) return;
        if (typeof document !== 'undefined' && document.hidden) return;
        if (agyPulseState.state !== 'idle') {
            detectAgentDomState();
        }
    }, 650);

    if (isTop) updatePulseDom();
}

function mountNeuralPulse() {
    const wp = typeof getAgySettings === 'function' ? getAgySettings().wallpaper : 'none';
    syncNeuralPulseState(wp === 'neural-matrix');
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_pulse = {
        getState: () => ({
            enabled: agyPulseState.enabled,
            state: agyPulseState.state,
            mixRain: Math.round(agyPulseState.mixRain * 100) / 100,
            mixThink: Math.round(agyPulseState.mixThink * 100) / 100,
            tokPerSec: Math.round(agyPulseState.tokPerSec * 10) / 10
        }),
        setState: (state, meta) => setNeuralPulseState(state, Object.assign({ manual: state !== 'idle' }, meta || {})),
        recordStreamTick,
        hasFadeInWordSpan,
        sync: () => detectAgentDomState(),
        destroy: destroyNeuralPulse,
        STATES: Object.keys(AGY_PULSE_THEMES)
    };
}
