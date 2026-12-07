// Opt-in untranslated UI string collector (dev mode).
// Disabled by default: zero memory overhead and zero localStorage writes until toggled via Alt+Shift+U.

const AGY_COLLECTOR_MAX = 2000;
let collectorEnabled = false;
const collectedUntranslated = new Set();

function isCollectibleUiString(normalized) {
    if (!normalized || normalized.length < 3 || normalized.length > 140) return false;
    if (/[а-яА-ЯёЁ]/.test(normalized)) return false;
    if (!/[a-zA-Z]{2,}/.test(normalized)) return false;
    if (/^(?:https?:\/\/|file:\/\/|\/|[A-Za-z]:\\)/.test(normalized)) return false;
    if (/^[0-9\s.,:%+\-–—/\\()[\]{}|$#@*=_]+$/.test(normalized)) return false;
    if (typeof isFileName === 'function' && isFileName(normalized)) return false;
    return true;
}

function recordUntranslatedCandidate(normalized, node) {
    if (!collectorEnabled || isEnglishMode()) return;
    if (collectedUntranslated.size >= AGY_COLLECTOR_MAX) return;
    if (!isCollectibleUiString(normalized)) return;

    const lower = normalized.toLowerCase();
    if (collectedUntranslated.has(lower)) return;
    if (lookupDictValue(translationDictionary, lower)) return;
    if (node && typeof shouldIgnore === 'function' && shouldIgnore(node)) return;

    collectedUntranslated.add(lower);
    updateCollectorBadge();
}

function buildCollectedJson() {
    const out = Object.create(null);
    const keys = Array.from(collectedUntranslated).sort();
    for (let i = 0; i < keys.length; i++) {
        out[keys[i]] = '';
    }
    return JSON.stringify(out, null, 4);
}

function copyTextToClipboard(text) {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text) {
    try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
    } catch {
        return false;
    }
}

function updateCollectorBadge() {
    if (typeof document === 'undefined') return;
    const counter = document.getElementById('antigravity-ru-collector-count');
    if (counter) {
        counter.textContent = `Новых строк: ${collectedUntranslated.size}`;
    }
}

function removeCollectorBadge() {
    if (typeof document === 'undefined') return;
    const panel = document.getElementById('antigravity-ru-collector');
    if (panel) panel.remove();
}

function renderCollectorBadge() {
    if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) return;
    let isTopFrame = true;
    try { isTopFrame = window.self === window.top; } catch { isTopFrame = false; }
    if (!isTopFrame) return;

    if (!document.getElementById('antigravity-ru-collector-style')) {
        const style = document.createElement('style');
        style.id = 'antigravity-ru-collector-style';
        style.textContent = `
#antigravity-ru-collector {
    position: fixed;
    left: 12px;
    bottom: 10px;
    z-index: 2147483001;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 8px;
    border-radius: 8px;
    border: 1px solid rgba(138, 180, 248, 0.55);
    background: rgba(24, 24, 28, 0.92);
    color: #e8eaed;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 11px;
    backdrop-filter: blur(8px);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
    user-select: none;
}
#antigravity-ru-collector button {
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-radius: 5px;
    background: rgba(255, 255, 255, 0.08);
    color: #e8eaed;
    font-size: 11px;
    padding: 2px 7px;
    cursor: pointer;
}
#antigravity-ru-collector button:hover {
    background: rgba(138, 180, 248, 0.22);
    border-color: rgba(138, 180, 248, 0.6);
}
`;
        (document.head || document.documentElement).appendChild(style);
    }

    if (document.getElementById('antigravity-ru-collector')) {
        updateCollectorBadge();
        return;
    }

    const panel = document.createElement('div');
    panel.id = 'antigravity-ru-collector';

    const countSpan = document.createElement('span');
    countSpan.id = 'antigravity-ru-collector-count';
    countSpan.textContent = `Новых строк: ${collectedUntranslated.size}`;

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.textContent = 'Копировать JSON';
    copyBtn.addEventListener('click', () => {
        const json = buildCollectedJson();
        copyTextToClipboard(json).then((ok) => {
            copyBtn.textContent = ok ? 'Скопировано!' : 'Ошибка копирования';
            setTimeout(() => { copyBtn.textContent = 'Копировать JSON'; }, 1400);
        });
    });

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.textContent = 'Сбросить';
    clearBtn.addEventListener('click', () => {
        collectedUntranslated.clear();
        updateCollectorBadge();
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '✕';
    closeBtn.title = 'Выключить сбор строк (Alt+Shift+U)';
    closeBtn.addEventListener('click', () => setCollectorEnabled(false));

    panel.appendChild(countSpan);
    panel.appendChild(copyBtn);
    panel.appendChild(clearBtn);
    panel.appendChild(closeBtn);
    document.body.appendChild(panel);
}

function setCollectorEnabled(enabled) {
    collectorEnabled = !!enabled;
    if (collectorEnabled) {
        renderCollectorBadge();
        if (typeof document !== 'undefined' && document.body && !isEnglishMode()) {
            translateTree(document.body);
        }
        updateCollectorBadge();
    } else {
        removeCollectorBadge();
    }
    return collectorEnabled;
}

function mountDevCollector() {
    if (typeof window === 'undefined') return;
    if (window.__antigravity_ru_collector_bound) return;
    window.__antigravity_ru_collector_bound = true;

    window.__antigravity_ru_collector = {
        enable: () => setCollectorEnabled(true),
        disable: () => setCollectorEnabled(false),
        toggle: () => setCollectorEnabled(!collectorEnabled),
        isEnabled: () => collectorEnabled,
        clear: () => { collectedUntranslated.clear(); updateCollectorBadge(); },
        getEntries: () => Array.from(collectedUntranslated).sort(),
        toJson: buildCollectedJson
    };

    window.addEventListener('keydown', (ev) => {
        if (ev.altKey && ev.shiftKey && !ev.ctrlKey && !ev.metaKey && (ev.code === 'KeyU' || String(ev.key || '').toLowerCase() === 'u')) {
            ev.preventDefault();
            ev.stopPropagation();
            setCollectorEnabled(!collectorEnabled);
        }
    }, true);
}
