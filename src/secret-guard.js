// Local Secret Guard — detects leaked API keys, tokens, private keys & URL credentials before sending

const SECRET_PATTERNS = [
    {
        id: 'private_key',
        label: 'Private Key',
        re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----[\s\S]*?(?:-----END (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----|$)/g
    },
    {
        id: 'google_api_key',
        label: 'Google API Key',
        re: /\bAIza[0-9A-Za-z\-_]{35,}\b/g
    },
    {
        id: 'github_token',
        label: 'GitHub Token',
        re: /\b(?:gh[pousr]_[A-Za-z0-9_]{36,}|github_pat_[A-Za-z0-9_]{22,})\b/g
    },
    {
        id: 'ai_provider_key',
        label: 'API Secret Key (sk-*)',
        re: /\bsk-(?:proj-|ant-api\d+-|live_|test_)?[A-Za-z0-9\-_]{20,}\b/g
    },
    {
        id: 'aws_access_key',
        label: 'AWS Access Key',
        re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g
    },
    {
        id: 'slack_token',
        label: 'Slack Token',
        re: /\bxox[baprs]-[0-9A-Za-z\-]{10,}\b/g
    },
    {
        id: 'telegram_bot_token',
        label: 'Telegram Bot Token',
        re: /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/g
    },
    {
        id: 'jwt',
        label: 'JWT Token',
        re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g
    },
    {
        id: 'url_credentials',
        label: 'URL Password',
        re: /\b((?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|rediss|amqp|amqps|https?):\/\/[^/\s:@]{1,64}):(?!\[REDACTED)([^/\s@]{4,})@/gi,
        replace: '$1:[REDACTED:URL_PASSWORD]@'
    },
    {
        id: 'bearer_token',
        label: 'Bearer Token',
        re: /\b(Bearer\s+)(?!\[REDACTED)[A-Za-z0-9\-._~+/]{24,}=*\b/g,
        replace: '$1[REDACTED:BEARER_TOKEN]'
    }
];

function scanSecrets(text) {
    if (!text || typeof text !== 'string' || text.length < 12) return [];
    const found = [];
    for (let i = 0; i < SECRET_PATTERNS.length; i++) {
        const rule = SECRET_PATTERNS[i];
        rule.re.lastIndex = 0;
        let count = 0;
        while (rule.re.exec(text) !== null) {
            count++;
            if (count >= 50) break;
        }
        rule.re.lastIndex = 0;
        if (count > 0) {
            found.push({ id: rule.id, label: rule.label, count });
        }
    }
    return found;
}

function redactSecrets(text) {
    if (!text || typeof text !== 'string') return text;
    let out = text;
    for (let i = 0; i < SECRET_PATTERNS.length; i++) {
        const rule = SECRET_PATTERNS[i];
        rule.re.lastIndex = 0;
        if (rule.replace) {
            out = out.replace(rule.re, rule.replace);
        } else {
            out = out.replace(rule.re, `[REDACTED:${rule.id.toUpperCase()}]`);
        }
        rule.re.lastIndex = 0;
    }
    return out;
}

let secretGuardActiveInput = null;
let secretGuardDismissedSnapshot = '';
let secretGuardScanTimer = null;

function isChatComposerTarget(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest && el.closest('#antigravity-ru-switcher-wrap, #antigravity-ru-panel, #antigravity-ru-collector, #antigravity-ru-secret-banner, #antigravity-ru-pulse-hud, #antigravity-ru-token-meter, #antigravity-ru-privacy-pill, .monaco-editor, .xterm, .terminal-container')) {
        return false;
    }
    if (el.tagName === 'TEXTAREA') return true;
    if (el.isContentEditable || el.getAttribute('contenteditable') === 'true') return true;
    if (el.tagName === 'INPUT') {
        const t = (el.type || 'text').toLowerCase();
        return t === 'text' || t === 'search';
    }
    return false;
}

function readEditableText(el) {
    if (!el) return '';
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') return el.value || '';
    return el.innerText != null ? el.innerText : (el.textContent || '');
}

function writeEditableText(el, nextText) {
    if (!el) return false;
    try {
        if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
            const proto = el.tagName === 'TEXTAREA'
                ? (typeof HTMLTextAreaElement !== 'undefined' && HTMLTextAreaElement.prototype)
                : (typeof HTMLInputElement !== 'undefined' && HTMLInputElement.prototype);
            const desc = proto && Object.getOwnPropertyDescriptor(proto, 'value');
            if (desc && typeof desc.set === 'function') {
                desc.set.call(el, nextText);
            } else {
                el.value = nextText;
            }
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
        }
        if (el.isContentEditable || el.getAttribute('contenteditable') === 'true') {
            el.focus();
            let replaced = false;
            try {
                if (typeof window.getSelection === 'function' && typeof document.createRange === 'function') {
                    const range = document.createRange();
                    range.selectNodeContents(el);
                    const sel = window.getSelection();
                    sel.removeAllRanges();
                    sel.addRange(range);
                    if (typeof document.execCommand === 'function') {
                        replaced = document.execCommand('insertText', false, nextText);
                    }
                }
            } catch {}
            if (!replaced) {
                el.textContent = nextText;
                el.dispatchEvent(new Event('input', { bubbles: true }));
            }
            return true;
        }
    } catch {}
    return false;
}

function hideSecretBanner() {
    if (typeof document === 'undefined') return;
    const banner = document.getElementById('antigravity-ru-secret-banner');
    if (banner) banner.remove();
}

function showSecretBanner(findings, targetEl) {
    if (typeof document === 'undefined' || !document.body) return;
    let isTopFrame = true;
    try { isTopFrame = window.self === window.top; } catch { isTopFrame = false; }
    if (!isTopFrame) return;

    secretGuardActiveInput = targetEl;

    if (!document.getElementById('antigravity-ru-secret-style')) {
        const style = document.createElement('style');
        style.id = 'antigravity-ru-secret-style';
        style.textContent = `
#antigravity-ru-secret-banner {
    position: fixed;
    right: 12px;
    bottom: 40px;
    z-index: 2147483003;
    max-width: 360px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 9px 11px;
    border-radius: 10px;
    border: 1px solid rgba(242, 139, 130, 0.7);
    background: rgba(32, 22, 24, 0.95);
    color: #fce8e6;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 12px;
    line-height: 1.35;
    backdrop-filter: blur(10px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
    user-select: none;
}
#antigravity-ru-secret-banner .agy-sec-title {
    font-weight: 600;
    color: #f28b82;
}
#antigravity-ru-secret-banner .agy-sec-list {
    font-size: 11px;
    color: #f8d7da;
}
#antigravity-ru-secret-banner .agy-sec-actions {
    display: flex;
    gap: 6px;
    margin-top: 2px;
}
#antigravity-ru-secret-banner button {
    border-radius: 6px;
    font-size: 11px;
    font-weight: 600;
    padding: 4px 9px;
    cursor: pointer;
    border: 1px solid rgba(255, 255, 255, 0.18);
    background: rgba(255, 255, 255, 0.08);
    color: #fce8e6;
}
#antigravity-ru-secret-banner button.agy-sec-redact {
    background: #d93025;
    border-color: #f28b82;
    color: #fff;
}
#antigravity-ru-secret-banner button.agy-sec-redact:hover {
    background: #ea4335;
}
`;
        (document.head || document.documentElement).appendChild(style);
    }

    hideSecretBanner();

    const banner = document.createElement('div');
    banner.id = 'antigravity-ru-secret-banner';
    banner.setAttribute('role', 'alert');

    const title = document.createElement('div');
    title.className = 'agy-sec-title';
    title.textContent = 'Секрет-щит: обнаружены ключи или токены в тексте';

    const list = document.createElement('div');
    list.className = 'agy-sec-list';
    list.textContent = findings.map((f) => (f.count > 1 ? `${f.label} (×${f.count})` : f.label)).join(' · ');

    const actions = document.createElement('div');
    actions.className = 'agy-sec-actions';

    const redactBtn = document.createElement('button');
    redactBtn.type = 'button';
    redactBtn.className = 'agy-sec-redact';
    redactBtn.textContent = 'Маскировать [REDACTED]';
    redactBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (secretGuardActiveInput) {
            const cur = readEditableText(secretGuardActiveInput);
            const cleaned = redactSecrets(cur);
            writeEditableText(secretGuardActiveInput, cleaned);
        }
        secretGuardDismissedSnapshot = '';
        hideSecretBanner();
    });

    const dismissBtn = document.createElement('button');
    dismissBtn.type = 'button';
    dismissBtn.textContent = 'Пропустить';
    dismissBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (secretGuardActiveInput) {
            secretGuardDismissedSnapshot = readEditableText(secretGuardActiveInput);
        }
        hideSecretBanner();
    });

    actions.appendChild(redactBtn);
    actions.appendChild(dismissBtn);
    banner.appendChild(title);
    banner.appendChild(list);
    banner.appendChild(actions);
    document.body.appendChild(banner);
}

function inspectEditableTarget(target) {
    if (!getAgySettings().secretGuard) {
        hideSecretBanner();
        return;
    }
    if (!isChatComposerTarget(target)) return;
    const text = readEditableText(target);
    if (!text || text === secretGuardDismissedSnapshot) {
        if (!text) {
            secretGuardDismissedSnapshot = '';
            hideSecretBanner();
        }
        return;
    }
    const findings = scanSecrets(text);
    if (findings.length > 0) {
        showSecretBanner(findings, target);
    } else {
        secretGuardDismissedSnapshot = '';
        hideSecretBanner();
    }
}

function scheduleInspectTarget(target) {
    if (secretGuardScanTimer) clearTimeout(secretGuardScanTimer);
    secretGuardScanTimer = setTimeout(() => {
        secretGuardScanTimer = null;
        inspectEditableTarget(target);
    }, 120);
}

function syncSecretGuardState(enabled) {
    if (!enabled) {
        secretGuardDismissedSnapshot = '';
        hideSecretBanner();
    }
}

function mountSecretGuard() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (window.__antigravity_ru_secret_guard_bound) return;
    window.__antigravity_ru_secret_guard_bound = true;

    window.__antigravity_ru_secrets = {
        scan: scanSecrets,
        redact: redactSecrets
    };

    document.addEventListener('input', (ev) => {
        if (!getAgySettings().secretGuard) return;
        const target = ev && ev.target;
        if (isChatComposerTarget(target)) scheduleInspectTarget(target);
    }, true);

    document.addEventListener('paste', (ev) => {
        if (!getAgySettings().secretGuard) return;
        const target = ev && ev.target;
        if (isChatComposerTarget(target)) scheduleInspectTarget(target);
    }, true);
}
