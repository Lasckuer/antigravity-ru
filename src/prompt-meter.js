// Live Prompt Token Estimator & 1-Click Local Log Noise Compressor (MIT, 100% local, zero network)
// Estimates BPE/SentencePiece tokens (accounting for ~1.9x Cyrillic density & code symbols)
// and offers instant local compression when noisy repeated logs or ANSI codes are pasted.

const ANSI_ESCAPE_RE = /\u001b\[[0-9;?]*[ -/]*[@-~]/g;
const LOG_TIMESTAMP_PREFIX_RE = /^(?:\[?\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?\]?|\[\d{2}:\d{2}:\d{2}(?:\.\d+)?\])\s*/;

function formatCompactTokens(n) {
    const v = Math.max(0, Math.round(Number(n) || 0));
    if (v >= 10000) return `${(v / 1000).toFixed(1)}k`;
    if (v >= 1000) return `${(v / 1000).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}k`;
    return String(v);
}

function estimatePromptTokens(text) {
    if (!text || typeof text !== 'string') {
        return {
            tokens: 0,
            chars: 0,
            words: 0,
            lines: 0,
            cyrillicRatio: 0,
            codeRatio: 0,
            tier: 'light',
            contextPct128k: 0,
            contextPct1m: 0
        };
    }

    const len = text.length;
    let cyr = 0;
    let lat = 0;
    let digits = 0;
    let codeSym = 0;
    let spaces = 0;
    let newlines = 0;
    let otherNonAscii = 0;
    let words = 0;
    let inWord = false;

    for (let i = 0; i < len; i++) {
        const cc = text.charCodeAt(i);
        const isSpace = cc === 32 || cc === 9 || cc === 13;
        if (cc === 10) {
            newlines++;
            inWord = false;
            continue;
        }
        if (isSpace) {
            spaces++;
            inWord = false;
            continue;
        }
        if (!inWord) {
            words++;
            inWord = true;
        }
        if (cc >= 0x0400 && cc <= 0x04FF) {
            cyr++;
        } else if ((cc >= 65 && cc <= 90) || (cc >= 97 && cc <= 122)) {
            lat++;
        } else if (cc >= 48 && cc <= 57) {
            digits++;
        } else if (cc < 128) {
            codeSym++;
        } else {
            otherNonAscii++;
        }
    }

    // Calibrated multilingual BPE/SentencePiece heuristic:
    // - English/Latin ~4.0 chars/tok (0.25)
    // - Cyrillic ~2.1 chars/tok (0.47)
    // - Digits ~2.6 chars/tok (0.38)
    // - Code/JSON punctuation ~2.4 chars/tok (0.42)
    // - CJK/emoji ~1.15 tok/char
    const rawEst = (
        cyr * 0.47 +
        lat * 0.25 +
        digits * 0.38 +
        codeSym * 0.42 +
        spaces * 0.10 +
        newlines * 0.45 +
        otherNonAscii * 1.15
    );
    const tokens = len > 0 ? Math.max(1, Math.round(rawEst)) : 0;
    const nonSpace = Math.max(1, len - spaces - newlines);
    const cyrillicRatio = cyr / nonSpace;
    const codeRatio = codeSym / nonSpace;
    const tier = tokens >= 8000 ? 'huge' : (tokens >= 2500 ? 'heavy' : (tokens >= 500 ? 'medium' : 'light'));

    return {
        tokens,
        chars: len,
        words,
        lines: len > 0 ? newlines + 1 : 0,
        cyrillicRatio: Math.round(cyrillicRatio * 100) / 100,
        codeRatio: Math.round(codeRatio * 100) / 100,
        tier,
        contextPct128k: Math.round((tokens / 128000) * 10000) / 100,
        contextPct1m: Math.round((tokens / 1000000) * 10000) / 100
    };
}

function normalizeLogLineForDedup(line) {
    return line
        .replace(LOG_TIMESTAMP_PREFIX_RE, '')
        .replace(/0x[0-9a-fA-F]{4,}/g, '0xHEX')
        .replace(/\b\d{4,}\b/g, '#NUM')
        .trim();
}

function compressPromptNoise(text) {
    if (!text || typeof text !== 'string') {
        return { text: '', changed: false, savedChars: 0, savedTokens: 0, savedPct: 0, ansiCount: 0, dupLines: 0 };
    }

    const beforeStats = estimatePromptTokens(text);
    let ansiCount = 0;
    const withoutAnsi = text.replace(ANSI_ESCAPE_RE, () => {
        ansiCount++;
        return '';
    });

    const rawLines = withoutAnsi.replace(/\r\n/g, '\n').split('\n');
    const outLines = [];
    let dupLines = 0;
    let blankRun = 0;
    let i = 0;

    while (i < rawLines.length) {
        const line = rawLines[i].replace(/[ \t]+$/g, '');
        if (line === '') {
            blankRun++;
            if (blankRun <= 1) outLines.push('');
            i++;
            continue;
        }
        blankRun = 0;

        // Collapse runs of >= 3 identical/timestamp-only-differing log lines
        const norm = normalizeLogLineForDedup(line);
        if (norm.length >= 12) {
            let runEnd = i + 1;
            while (runEnd < rawLines.length) {
                const candidate = rawLines[runEnd].replace(/[ \t]+$/g, '');
                if (candidate && normalizeLogLineForDedup(candidate) === norm) {
                    runEnd++;
                } else {
                    break;
                }
            }
            const runLen = runEnd - i;
            if (runLen >= 3) {
                outLines.push(`${line}  [×${runLen}]`);
                dupLines += runLen - 1;
                i = runEnd;
                continue;
            }
        }

        outLines.push(line);
        i++;
    }

    const compressed = outLines.join('\n').trim();
    const afterStats = estimatePromptTokens(compressed);
    const savedChars = Math.max(0, text.length - compressed.length);
    const savedTokens = Math.max(0, beforeStats.tokens - afterStats.tokens);
    const savedPct = beforeStats.tokens > 0 ? Math.round((savedTokens / beforeStats.tokens) * 100) : 0;

    return {
        text: compressed,
        changed: compressed !== text && savedChars > 0,
        savedChars,
        savedTokens,
        savedPct,
        ansiCount,
        dupLines
    };
}

const agyTokenMeterState = {
    enabled: false,
    activeInput: null,
    lastStats: null,
    lastNoise: null,
    badgeEl: null,
    textEl: null,
    trimBtnEl: null,
    scanTimer: 0,
    syncRaf: 0,
    eventsBound: false
};

function buildTokenMeterCss() {
    return `
#antigravity-ru-token-meter {
    position: fixed;
    z-index: 2147482997;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 9px;
    border-radius: 999px;
    border: 1px solid rgba(var(--agy-accent-rgb, 138, 180, 248), 0.28);
    background: rgba(14, 17, 25, 0.86);
    color: #dbe7ff;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 11px;
    line-height: 1.25;
    font-variant-numeric: tabular-nums;
    backdrop-filter: blur(12px) saturate(140%);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.38);
    opacity: 0;
    pointer-events: none;
    transform: translateY(4px);
    transition: opacity 0.18s ease, transform 0.2s ease, border-color 0.2s ease;
    white-space: nowrap;
    user-select: none;
}
#antigravity-ru-token-meter[data-visible="1"] {
    opacity: 1;
    pointer-events: auto;
    transform: translateY(0);
}
#antigravity-ru-token-meter[data-tier="heavy"] {
    border-color: rgba(251, 191, 36, 0.50);
    color: #fef3c7;
}
#antigravity-ru-token-meter[data-tier="huge"] {
    border-color: rgba(251, 113, 133, 0.62);
    color: #ffe4e6;
}
#antigravity-ru-token-meter .agy-tm-dot {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: var(--agy-accent, #8ab4f8);
    flex-shrink: 0;
}
#antigravity-ru-token-meter[data-tier="heavy"] .agy-tm-dot {
    background: #fbbf24;
}
#antigravity-ru-token-meter[data-tier="huge"] .agy-tm-dot {
    background: #fb7185;
}
#antigravity-ru-token-meter .agy-tm-trim {
    border: 1px solid rgba(52, 211, 153, 0.55);
    background: rgba(16, 185, 129, 0.18);
    color: #a7f3d0;
    border-radius: 999px;
    font-size: 10px;
    font-weight: 600;
    padding: 1px 7px;
    cursor: pointer;
    line-height: 1.35;
}
#antigravity-ru-token-meter .agy-tm-trim:hover {
    background: rgba(16, 185, 129, 0.34);
    color: #ecfdf5;
}
#antigravity-ru-token-meter .agy-tm-trim:focus-visible {
    outline: 2px solid #6ee7b7;
    outline-offset: 2px;
}
@media (forced-colors: active) {
    #antigravity-ru-token-meter {
        backdrop-filter: none;
        border: 1px solid CanvasText;
    }
}
`;
}

function positionTokenMeter() {
    agyTokenMeterState.syncRaf = 0;
    const badge = agyTokenMeterState.badgeEl;
    if (!badge || !agyTokenMeterState.enabled) return;
    const input = agyTokenMeterState.activeInput;
    if (!input || !agyTokenMeterState.lastStats || agyTokenMeterState.lastStats.chars === 0) {
        badge.setAttribute('data-visible', '0');
        return;
    }

    const card = typeof resolveComposerCard === 'function' ? resolveComposerCard(input) : input;
    const anchor = card || input;
    if (anchor && typeof anchor.getBoundingClientRect === 'function') {
        const r = anchor.getBoundingClientRect();
        if (r && r.width >= 120 && r.height >= 20) {
            const rightPx = Math.max(12, Math.round((window.innerWidth || 1440) - r.right + 4));
            const topPx = Math.max(8, Math.round(r.top - 28));
            badge.style.right = `${rightPx}px`;
            badge.style.top = `${topPx}px`;
            badge.style.bottom = 'auto';
            badge.setAttribute('data-visible', '1');
            return;
        }
    }

    // Fallback bottom-right placement above RU pill
    badge.style.right = '14px';
    badge.style.bottom = '46px';
    badge.style.top = 'auto';
    badge.setAttribute('data-visible', '1');
}

function schedulePositionTokenMeter() {
    if (!agyTokenMeterState.enabled) return;
    if (typeof requestAnimationFrame === 'function') {
        if (!agyTokenMeterState.syncRaf) {
            agyTokenMeterState.syncRaf = requestAnimationFrame(positionTokenMeter);
        }
    } else {
        positionTokenMeter();
    }
}

function inspectPromptTokenTarget(target) {
    if (!agyTokenMeterState.enabled || !agyTokenMeterState.badgeEl) return;
    if (!target || (typeof isChatComposerTarget === 'function' && !isChatComposerTarget(target))) return;

    const text = typeof readEditableText === 'function'
        ? readEditableText(target)
        : (target.value != null ? String(target.value) : String(target.textContent || ''));

    agyTokenMeterState.activeInput = target;
    const stats = estimatePromptTokens(text);
    agyTokenMeterState.lastStats = stats;

    if (stats.chars === 0) {
        agyTokenMeterState.lastNoise = null;
        agyTokenMeterState.badgeEl.setAttribute('data-visible', '0');
        return;
    }

    const noise = stats.chars >= 180 ? compressPromptNoise(text) : null;
    const canOfferTrim = Boolean(noise && noise.changed && noise.savedPct >= 15 && noise.savedTokens >= 35);
    agyTokenMeterState.lastNoise = canOfferTrim ? noise : null;

    const isRu = typeof isEnglishMode === 'function' ? !isEnglishMode() : true;
    const tokStr = formatCompactTokens(stats.tokens);
    const parts = [isRu ? `~${tokStr} ток` : `~${tokStr} tok`];
    if (stats.cyrillicRatio >= 0.35 && stats.tokens >= 25) {
        parts.push('RU');
    }
    if (stats.tier === 'heavy') {
        parts.push(isRu ? 'плотный' : 'heavy');
    } else if (stats.tier === 'huge') {
        parts.push(isRu ? 'очень длинный' : 'very long');
    } else {
        parts.push(isRu ? `${stats.chars} симв` : `${stats.chars} ch`);
    }

    agyTokenMeterState.badgeEl.setAttribute('data-tier', stats.tier);
    if (agyTokenMeterState.textEl) {
        agyTokenMeterState.textEl.textContent = parts.join(' · ');
    }
    const ctxInfo = stats.contextPct128k >= 0.1
        ? `${stats.contextPct128k}% от 128K`
        : '<0.1% от 128K';
    agyTokenMeterState.badgeEl.title = isRu
        ? `Оценка промпта: ~${stats.tokens} токенов (${ctxInfo}), ${stats.words} слов, ${stats.lines} строк, кириллица ${Math.round(stats.cyrillicRatio * 100)}%`
        : `Estimated prompt: ~${stats.tokens} tokens (${stats.contextPct128k}% of 128K), ${stats.words} words, ${stats.lines} lines`;

    if (agyTokenMeterState.trimBtnEl) {
        if (canOfferTrim) {
            agyTokenMeterState.trimBtnEl.style.display = 'inline-flex';
            agyTokenMeterState.trimBtnEl.textContent = isRu
                ? `Сжать −${noise.savedPct}%`
                : `Trim −${noise.savedPct}%`;
            agyTokenMeterState.trimBtnEl.title = isRu
                ? `Схлопнуть повторы (${noise.dupLines}) и ANSI-коды (${noise.ansiCount}), сэкономив ~${noise.savedTokens} токенов`
                : `Collapse duplicate lines (${noise.dupLines}) and ANSI codes (${noise.ansiCount}), saving ~${noise.savedTokens} tokens`;
        } else {
            agyTokenMeterState.trimBtnEl.style.display = 'none';
        }
    }

    schedulePositionTokenMeter();
}

function schedulePromptTokenInspect(target) {
    if (!agyTokenMeterState.enabled) return;
    if (agyTokenMeterState.scanTimer) clearTimeout(agyTokenMeterState.scanTimer);
    agyTokenMeterState.scanTimer = setTimeout(() => {
        agyTokenMeterState.scanTimer = 0;
        inspectPromptTokenTarget(target);
    }, 90);
}

function destroyPromptMeter() {
    agyTokenMeterState.enabled = false;
    agyTokenMeterState.activeInput = null;
    agyTokenMeterState.lastStats = null;
    agyTokenMeterState.lastNoise = null;
    if (agyTokenMeterState.scanTimer) {
        clearTimeout(agyTokenMeterState.scanTimer);
        agyTokenMeterState.scanTimer = 0;
    }
    if (agyTokenMeterState.syncRaf && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(agyTokenMeterState.syncRaf);
        agyTokenMeterState.syncRaf = 0;
    }
    if (typeof document !== 'undefined') {
        const badge = document.getElementById('antigravity-ru-token-meter');
        if (badge) badge.remove();
        const style = document.getElementById('antigravity-ru-token-style');
        if (style) style.remove();
    }
    agyTokenMeterState.badgeEl = null;
    agyTokenMeterState.textEl = null;
    agyTokenMeterState.trimBtnEl = null;
}

function syncPromptMeterState(enabled) {
    if (typeof document === 'undefined' || !document.body) return;
    let isTop = true;
    try { isTop = window.self === window.top; } catch { isTop = false; }
    if (!isTop) return;

    if (!enabled) {
        destroyPromptMeter();
        return;
    }

    if (agyTokenMeterState.enabled && document.getElementById('antigravity-ru-token-meter')) {
        return;
    }

    destroyPromptMeter();
    agyTokenMeterState.enabled = true;

    const style = document.createElement('style');
    style.id = 'antigravity-ru-token-style';
    style.textContent = buildTokenMeterCss();
    (document.head || document.documentElement).appendChild(style);

    const badge = document.createElement('div');
    badge.id = 'antigravity-ru-token-meter';
    badge.setAttribute('aria-live', 'off');
    badge.setAttribute('data-agy-no-translate', '1');
    badge.setAttribute('data-visible', '0');
    badge.setAttribute('data-tier', 'light');

    const dot = document.createElement('span');
    dot.className = 'agy-tm-dot';
    dot.setAttribute('aria-hidden', 'true');

    const txt = document.createElement('span');
    txt.className = 'agy-tm-text';

    const trimBtn = document.createElement('button');
    trimBtn.type = 'button';
    trimBtn.id = 'agy-ru-token-trim-btn';
    trimBtn.className = 'agy-tm-trim';
    trimBtn.style.display = 'none';
    trimBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const input = agyTokenMeterState.activeInput;
        if (!input) return;
        const cur = typeof readEditableText === 'function' ? readEditableText(input) : (input.value || '');
        const res = compressPromptNoise(cur);
        if (res.changed && typeof writeEditableText === 'function') {
            writeEditableText(input, res.text);
            inspectPromptTokenTarget(input);
        }
    });

    badge.appendChild(dot);
    badge.appendChild(txt);
    badge.appendChild(trimBtn);
    document.body.appendChild(badge);

    agyTokenMeterState.badgeEl = badge;
    agyTokenMeterState.textEl = txt;
    agyTokenMeterState.trimBtnEl = trimBtn;

    if (!agyTokenMeterState.eventsBound) {
        agyTokenMeterState.eventsBound = true;
        document.addEventListener('input', (ev) => {
            if (!agyTokenMeterState.enabled) return;
            const t = ev && ev.target;
            if (typeof isChatComposerTarget === 'function' && isChatComposerTarget(t)) {
                schedulePromptTokenInspect(t);
            }
        }, true);
        document.addEventListener('paste', (ev) => {
            if (!agyTokenMeterState.enabled) return;
            const t = ev && ev.target;
            if (typeof isChatComposerTarget === 'function' && isChatComposerTarget(t)) {
                schedulePromptTokenInspect(t);
            }
        }, true);
        document.addEventListener('focusin', (ev) => {
            if (!agyTokenMeterState.enabled) return;
            const t = ev && ev.target;
            if (typeof isChatComposerTarget === 'function' && isChatComposerTarget(t)) {
                inspectPromptTokenTarget(t);
            }
        }, true);
        if (typeof window !== 'undefined') {
            window.addEventListener('resize', () => schedulePositionTokenMeter(), { passive: true });
            window.addEventListener('scroll', () => schedulePositionTokenMeter(), true);
        }
    }
}

function mountPromptMeter() {
    const enabled = typeof getAgySettings === 'function' ? getAgySettings().promptTokens !== false : true;
    syncPromptMeterState(enabled);
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_tokens = {
        estimate: estimatePromptTokens,
        compress: compressPromptNoise,
        inspect: inspectPromptTokenTarget,
        getLast: () => agyTokenMeterState.lastStats ? Object.assign({}, agyTokenMeterState.lastStats) : null
    };
}
