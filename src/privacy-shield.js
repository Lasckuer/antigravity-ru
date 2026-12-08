// Smart Privacy Curtain (Alt+Shift+H, zero-DOM-mutation CSS Custom Highlight blur)
// + AI Command Shield (local static safety scanner for chat code blocks) — MIT, 100% local

const AGY_DANGEROUS_CMD_RULES = [
    {
        id: 'rm_rf_destructive',
        level: 'critical',
        titleRu: 'Удаление файлов без корзины',
        titleEn: 'Irreversible recursive deletion',
        hintRu: 'Команда удаляет файлы без возможности восстановления — проверьте путь перед запуском.',
        hintEn: 'Permanently deletes files without Trash — verify the target path first.',
        re: /(?:^|[\s;&|(`])(?:sudo\s+)?rm\s+(?:-[a-zA-Z]*[rR][a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*[rR]|--recursive[^\n]*--force)\s+(?:\/(?:\s|$|\*)|~(?:\s|$|\/\*)|\*|\.\.?(?:\s|$)|\$HOME|\$\{HOME\}|%USERPROFILE%)|Remove-Item\b[^\n]*-Recurse[^\n]*-Force|Remove-Item\b[^\n]*-Force[^\n]*-Recurse|\b(?:rd|rmdir)\s+\/s\s+\/q\b/i
    },
    {
        id: 'disk_wipe',
        level: 'critical',
        titleRu: 'Перезапись или форматирование диска',
        titleEn: 'Disk wipe or formatting command',
        hintRu: 'Низкоуровневая операция с разделом/диском может уничтожить данные.',
        hintEn: 'Low-level disk operation that can destroy partitions or drives.',
        re: /\b(?:mkfs(?:\.[a-z0-9]+)?|Format-Volume|Clear-Disk|diskpart|shred)\b|\bdd\s+[^\n]*\bof=\/dev\//i
    },
    {
        id: 'pipe_to_shell',
        level: 'critical',
        titleRu: 'Запуск удалённого скрипта напрямую в shell',
        titleEn: 'Remote script piped directly to shell',
        hintRu: 'Сначала скачайте и просмотрите скрипт локально, а не выполняйте его на лету.',
        hintEn: 'Download and inspect remote scripts before piping them into a shell.',
        re: /\b(?:curl|wget)\b[^\n|]{3,}\|\s*(?:sudo\s+)?(?:sh|bash|zsh|dash)\b|\b(?:irm|iwr|Invoke-RestMethod|Invoke-WebRequest)\b[^\n|]{3,}\|\s*(?:iex|Invoke-Expression)\b/i
    },
    {
        id: 'sql_destructive',
        level: 'critical',
        titleRu: 'Необратимое удаление данных SQL',
        titleEn: 'Destructive SQL statement',
        hintRu: 'DROP / TRUNCATE / DELETE без WHERE удаляет таблицы или все строки.',
        hintEn: 'DROP, TRUNCATE, or unqualified DELETE removes tables or all rows.',
        re: /\b(?:DROP\s+(?:DATABASE|SCHEMA|TABLE)|TRUNCATE\s+TABLE)\b|\bDELETE\s+FROM\s+[`"\w.]+\s*(?:;|$)/im
    },
    {
        id: 'bidi_trojan',
        level: 'critical',
        titleRu: 'Скрытые Unicode/Bidi-символы в коде',
        titleEn: 'Hidden Unicode Bidi control characters',
        hintRu: 'Невидимые символы направления текста могут маскировать реальную логику кода.',
        hintEn: 'Invisible bidirectional override characters can disguise code behavior.',
        re: /[\u202A-\u202E\u2066-\u2069]/
    },
    {
        id: 'git_force_history',
        level: 'warn',
        titleRu: 'Перезапись или сброс истории Git',
        titleEn: 'Git history rewrite or hard reset',
        hintRu: 'force-push, reset --hard или clean -fdx могут безвозвратно удалить коммиты и правки.',
        hintEn: 'Force push, hard reset, or clean -fdx can permanently discard commits or edits.',
        re: /\bgit\s+(?:push\b[^\n]*(?:--force(?!-with-lease)|(?:\s|^)-f(?:\s|$))|reset\s+--hard\b|clean\s+-[a-z]*f[a-z]*d|clean\s+-[a-z]*d[a-z]*f)/i
    },
    {
        id: 'chmod_open',
        level: 'warn',
        titleRu: 'Открытие полных прав доступа (chmod 777)',
        titleEn: 'World-writable permissions (chmod 777)',
        hintRu: 'Права 777 дают запись любому пользователю системы — используйте 755 или 600.',
        hintEn: '777 grants write permissions to everyone — prefer 755 or 600.',
        re: /\bchmod\s+(?:-R\s+)?0?777\b/i
    },
    {
        id: 'security_bypass',
        level: 'warn',
        titleRu: 'Обход политик безопасности ОС',
        titleEn: 'OS security policy bypass',
        hintRu: 'Команда отключает защиту или политики выполнения скриптов.',
        hintEn: 'Command weakens execution policies or endpoint protection.',
        re: /\b(?:Set-ExecutionPolicy\s+Bypass|Set-MpPreference\s+[^\n]*DisableRealtimeMonitoring|Disable-WindowsDefender)\b/i
    }
];

function scanDangerousCommands(code) {
    if (!code || typeof code !== 'string' || code.length < 6) return [];
    const findings = [];
    for (let i = 0; i < AGY_DANGEROUS_CMD_RULES.length; i++) {
        const rule = AGY_DANGEROUS_CMD_RULES[i];
        if (rule.re.test(code)) {
            findings.push({
                id: rule.id,
                level: rule.level,
                titleRu: rule.titleRu,
                titleEn: rule.titleEn,
                hintRu: rule.hintRu,
                hintEn: rule.hintEn
            });
        }
    }
    if (typeof scanSecrets === 'function') {
        const secHits = scanSecrets(code);
        if (secHits && secHits.length > 0) {
            findings.push({
                id: 'ai_leaked_secret',
                level: 'warn',
                titleRu: `В коде обнаружен секрет (${secHits[0].label})`,
                titleEn: `Secret detected in code (${secHits[0].label})`,
                hintRu: 'Не коммитьте реальные ключи и токены — вынесите их в переменные окружения.',
                hintEn: 'Avoid committing real credentials — move them to environment variables.'
            });
        }
    }
    return findings;
}

const AGY_PRIVACY_PATTERNS = [
    // Windows user profile path: C:\Users\<Username>\... -> blur username (or full user segment)
    { id: 'win_path', re: /[A-Za-z]:\\Users\\([^\\\s"'`<>|)\],;]+)/g, group: 1 },
    // macOS / Linux home path: /Users/<name> or /home/<name>
    { id: 'unix_path', re: /\/(?:Users|home)\/([^/\s"'`<>|)\],;]+)/g, group: 1 },
    // Email addresses
    { id: 'email', re: /\b[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{2,}\.[A-Za-z]{2,}\b/g, group: 0 },
    // Non-loopback IPv4 addresses (keeps 127.0.0.1 and 0.0.0.0 visible)
    { id: 'ipv4', re: /\b(?!127\.0\.0\.1\b|0\.0\.0\.0\b)(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b/g, group: 0 },
    // .env style sensitive assignments (blur only the value after '=')
    { id: 'env_val', re: /\b(?:[A-Z0-9_]*(?:API_KEY|SECRET_KEY|ACCESS_TOKEN|BOT_TOKEN|PRIVATE_KEY|AUTH_TOKEN|CLIENT_SECRET|DB_PASS|PASSWORD|PASSWD|DATABASE_URL|POSTGRES_URL|REDIS_URL|MONGO_URI|FIREBASE_TOKEN))\s*=\s*([^\s#"'`]{4,}|"[^"\n]{4,}"|'[^'\n]{4,}')/g, group: 1 },
    // URL embedded password: proto://user:PASS@host
    { id: 'url_pass', re: /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|rediss|amqp|amqps|https?):\/\/[^/\s:@]{1,64}:([^/\s@]{3,})@/gi, group: 1 },
    // API keys, tokens, JWTs
    { id: 'api_token', re: /\b(?:AIza[0-9A-Za-z\-_]{35,}|gh[pousr]_[A-Za-z0-9_]{36,}|github_pat_[A-Za-z0-9_]{22,}|sk-(?:proj-|ant-api\d+-|live_|test_)?[A-Za-z0-9\-_]{20,}|(?:AKIA|ASIA)[0-9A-Z]{16}|xox[baprs]-[0-9A-Za-z\-]{10,}|\d{8,10}:[A-Za-z0-9_-]{35}|eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})\b/g, group: 0 }
];

function findPrivacySpans(text) {
    if (!text || typeof text !== 'string' || text.length < 5) return [];
    const spans = [];
    for (let i = 0; i < AGY_PRIVACY_PATTERNS.length; i++) {
        const pat = AGY_PRIVACY_PATTERNS[i];
        pat.re.lastIndex = 0;
        let m;
        let guard = 0;
        while ((m = pat.re.exec(text)) !== null && guard < 80) {
            guard++;
            if (pat.group > 0 && m[pat.group]) {
                const sub = m[pat.group];
                const relIdx = m[0].lastIndexOf(sub);
                if (relIdx >= 0) {
                    const start = m.index + relIdx;
                    spans.push({ id: pat.id, start, end: start + sub.length });
                }
            } else if (m[0]) {
                spans.push({ id: pat.id, start: m.index, end: m.index + m[0].length });
            }
            if (m[0].length === 0) pat.re.lastIndex++;
        }
        pat.re.lastIndex = 0;
    }
    return spans;
}

const agyShieldState = {
    commandShield: false,
    privacyCurtain: false,
    maskedCount: 0,
    blurredEls: new Set(),
    observer: null,
    scanTimer: 0,
    hotkeyBound: false,
    pillEl: null,
    pillTextEl: null
};

function isShieldIgnoredEl(el) {
    if (!el || !el.closest) return false;
    return !!el.closest(
        '#antigravity-ru-panel, #antigravity-ru-switcher-wrap, #antigravity-ru-collector, ' +
        '#antigravity-ru-secret-banner, #antigravity-ru-pulse-hud, #antigravity-ru-token-meter, ' +
        '#antigravity-ru-privacy-pill'
    );
}

function buildPrivacyShieldCss() {
    return `
/* AI Command Shield banners on chat code blocks */
.agy-ru-shield-bar {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 6px 10px;
    margin-bottom: 6px;
    border-radius: 8px;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 11px;
    line-height: 1.35;
    user-select: none;
}
.agy-ru-shield-bar[data-level="critical"] {
    background: rgba(127, 29, 29, 0.36);
    border: 1px solid rgba(251, 113, 133, 0.56);
    color: #ffe4e6;
}
.agy-ru-shield-bar[data-level="warn"] {
    background: rgba(120, 53, 15, 0.34);
    border: 1px solid rgba(251, 191, 36, 0.52);
    color: #fef3c7;
}
.agy-ru-shield-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    background: transparent;
    border: none;
    color: inherit;
    font: inherit;
    font-weight: 600;
    padding: 0;
    cursor: pointer;
    text-align: left;
    width: 100%;
}
.agy-ru-shield-head:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
    border-radius: 4px;
}
.agy-ru-shield-chev {
    opacity: 0.72;
    font-size: 10px;
    flex-shrink: 0;
}
.agy-ru-shield-details {
    font-size: 10.5px;
    opacity: 0.9;
    padding-top: 3px;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
    white-space: normal;
}
.agy-ru-shield-details[hidden] {
    display: none;
}

/* Smart Privacy Curtain — zero-DOM-mutation CSS Custom Highlight frosted blur */
::highlight(agy-privacy) {
    color: transparent;
    text-shadow: 0 0 9px rgba(218, 228, 244, 0.94);
    background-color: rgba(15, 23, 42, 0.42);
}
[data-agy-privacy-blur="1"] {
    filter: blur(5.5px) !important;
    transition: filter 0.16s ease;
}
[data-agy-privacy-blur="1"]:hover {
    filter: blur(5.5px) !important;
}

/* Floating indicator pill shown strictly while Privacy Curtain is active */
#antigravity-ru-privacy-pill {
    position: fixed;
    left: 14px;
    bottom: 10px;
    z-index: 2147482999;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 5px 11px;
    border-radius: 999px;
    border: 1px solid rgba(52, 211, 153, 0.52);
    background: rgba(10, 22, 20, 0.90);
    color: #d1fae5;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 11px;
    font-weight: 600;
    line-height: 1.2;
    backdrop-filter: blur(12px) saturate(140%);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45), 0 0 18px rgba(16, 185, 129, 0.22);
    cursor: pointer;
    user-select: none;
}
#antigravity-ru-privacy-pill:hover {
    background: rgba(16, 36, 32, 0.96);
    border-color: rgba(110, 231, 183, 0.78);
}
#antigravity-ru-privacy-pill:focus-visible {
    outline: 2px solid #6ee7b7;
    outline-offset: 2px;
}
#antigravity-ru-privacy-pill .agy-priv-dot {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: #34d399;
    box-shadow: 0 0 8px rgba(52, 211, 153, 0.85);
}
@media (forced-colors: active) {
    #antigravity-ru-privacy-pill {
        backdrop-filter: none;
        border: 1px solid CanvasText;
    }
}
`;
}

function ensurePrivacyShieldStyle(needed) {
    if (typeof document === 'undefined') return;
    let style = document.getElementById('antigravity-ru-shield-style');
    if (!needed) {
        if (style) style.remove();
        return;
    }
    if (!style) {
        style = document.createElement('style');
        style.id = 'antigravity-ru-shield-style';
        style.textContent = buildPrivacyShieldCss();
        (document.head || document.documentElement).appendChild(style);
    }
}

function clearCommandShields() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    const bars = document.querySelectorAll('.agy-ru-shield-bar');
    for (let i = 0; i < bars.length; i++) {
        if (bars[i] && typeof bars[i].remove === 'function') bars[i].remove();
    }
    const pres = document.querySelectorAll('[data-agy-shield-sig]');
    for (let i = 0; i < pres.length; i++) {
        pres[i].removeAttribute('data-agy-shield-sig');
    }
}

function scanChatCodeBlocksForShield() {
    if (!agyShieldState.commandShield || typeof document === 'undefined' || !document.querySelectorAll) return;
    const isRu = typeof isEnglishMode === 'function' ? !isEnglishMode() : true;
    const pres = document.querySelectorAll('pre');

    for (let i = 0; i < pres.length; i++) {
        const pre = pres[i];
        if (!pre || pre.nodeType !== 1) continue;
        if (isShieldIgnoredEl(pre)) continue;
        if (pre.closest && pre.closest('.monaco-editor, .xterm, .terminal-container, [role="dialog"]')) continue;

        const codeEl = (pre.querySelector && pre.querySelector('code')) || pre;
        // Read strictly code text (ignore any injected fold/shield bar text)
        const rawCode = codeEl === pre ? (pre.textContent || '') : (codeEl.textContent || '');
        const sig = `${rawCode.length}:${rawCode.slice(0, 24)}:${rawCode.slice(-24)}:${isRu ? 'ru' : 'en'}`;
        if (pre.getAttribute('data-agy-shield-sig') === sig) continue;
        pre.setAttribute('data-agy-shield-sig', sig);

        const existing = pre.querySelector && pre.querySelector('.agy-ru-shield-bar');
        const hits = scanDangerousCommands(rawCode);
        if (hits.length === 0) {
            if (existing && typeof existing.remove === 'function') existing.remove();
            continue;
        }

        const hasCritical = hits.some((h) => h.level === 'critical');
        const level = hasCritical ? 'critical' : 'warn';
        const topHit = hasCritical ? hits.find((h) => h.level === 'critical') : hits[0];

        if (existing && typeof existing.remove === 'function') existing.remove();

        const bar = document.createElement('div');
        bar.className = 'agy-ru-shield-bar';
        bar.setAttribute('data-level', level);
        bar.setAttribute('data-agy-no-translate', '1');
        bar.setAttribute('role', 'note');

        const headBtn = document.createElement('button');
        headBtn.type = 'button';
        headBtn.className = 'agy-ru-shield-head';
        headBtn.setAttribute('aria-expanded', 'false');

        const extra = hits.length > 1 ? ` (+${hits.length - 1})` : '';
        const prefix = level === 'critical'
            ? (isRu ? '⚠ Опасная команда: ' : '⚠ Dangerous command: ')
            : (isRu ? '🛡 Внимание: ' : '🛡 Caution: ');
        const titleSpan = document.createElement('span');
        titleSpan.textContent = prefix + (isRu ? topHit.titleRu : topHit.titleEn) + extra;

        const chev = document.createElement('span');
        chev.className = 'agy-ru-shield-chev';
        chev.setAttribute('aria-hidden', 'true');
        chev.textContent = '▾';

        headBtn.appendChild(titleSpan);
        headBtn.appendChild(chev);

        const details = document.createElement('div');
        details.className = 'agy-ru-shield-details';
        details.hidden = true;
        details.setAttribute('hidden', '');
        details.textContent = hits
            .map((h) => `• ${isRu ? h.titleRu : h.titleEn}: ${isRu ? h.hintRu : h.hintEn}`)
            .join('  ');

        headBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const open = headBtn.getAttribute('aria-expanded') === 'true';
            headBtn.setAttribute('aria-expanded', open ? 'false' : 'true');
            details.hidden = open;
            if (open) details.setAttribute('hidden', '');
            else details.removeAttribute('hidden');
            chev.textContent = open ? '▾' : '▴';
        });

        bar.appendChild(headBtn);
        bar.appendChild(details);

        if (pre.firstChild && typeof pre.insertBefore === 'function') {
            pre.insertBefore(bar, pre.firstChild);
        } else if (typeof pre.appendChild === 'function') {
            pre.appendChild(bar);
        }
    }
}

function clearPrivacyCurtain() {
    agyShieldState.maskedCount = 0;
    try {
        if (typeof CSS !== 'undefined' && CSS.highlights && typeof CSS.highlights.delete === 'function') {
            CSS.highlights.delete('agy-privacy');
        }
    } catch {}
    agyShieldState.blurredEls.forEach((el) => {
        try { if (el && typeof el.removeAttribute === 'function') el.removeAttribute('data-agy-privacy-blur'); } catch {}
    });
    agyShieldState.blurredEls.clear();
    if (typeof document !== 'undefined') {
        if (document.querySelectorAll) {
            const blurred = document.querySelectorAll('[data-agy-privacy-blur="1"]');
            for (let i = 0; i < blurred.length; i++) {
                blurred[i].removeAttribute('data-agy-privacy-blur');
            }
        }
        const pill = document.getElementById('antigravity-ru-privacy-pill');
        if (pill) pill.remove();
        if (document.documentElement && typeof document.documentElement.removeAttribute === 'function') {
            document.documentElement.removeAttribute('data-agy-privacy');
        }
    }
    agyShieldState.pillEl = null;
    agyShieldState.pillTextEl = null;
}

function updatePrivacyPillUi() {
    if (!agyShieldState.privacyCurtain || typeof document === 'undefined' || !document.body) return;
    let isTop = true;
    try { isTop = window.self === window.top; } catch { isTop = false; }
    if (!isTop) return;

    if (!agyShieldState.pillEl || !document.getElementById('antigravity-ru-privacy-pill')) {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.id = 'antigravity-ru-privacy-pill';
        pill.setAttribute('data-agy-no-translate', '1');
        pill.setAttribute('aria-label', 'Выключить шторку приватности');
        pill.title = 'Шторка приватности активна — нажмите или Alt+Shift+H, чтобы выключить';

        const dot = document.createElement('span');
        dot.className = 'agy-priv-dot';
        dot.setAttribute('aria-hidden', 'true');
        const txt = document.createElement('span');
        txt.className = 'agy-priv-text';
        pill.appendChild(dot);
        pill.appendChild(txt);

        pill.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            if (typeof updateAgySettings === 'function') {
                updateAgySettings({ privacyCurtain: false }, true);
            } else {
                syncPrivacyShieldState(agyShieldState.commandShield, false);
            }
        });

        document.body.appendChild(pill);
        agyShieldState.pillEl = pill;
        agyShieldState.pillTextEl = txt;
    }

    const isRu = typeof isEnglishMode === 'function' ? !isEnglishMode() : true;
    const n = agyShieldState.maskedCount;
    if (agyShieldState.pillTextEl) {
        agyShieldState.pillTextEl.textContent = isRu
            ? (n > 0 ? `Приватность · скрыто ${n} · Alt+Shift+H` : 'Приватность · Alt+Shift+H')
            : (n > 0 ? `Privacy · ${n} masked · Alt+Shift+H` : 'Privacy · Alt+Shift+H');
    }
}

function applyPrivacyCurtainPass() {
    if (!agyShieldState.privacyCurtain || typeof document === 'undefined' || !document.body) return 0;

    if (document.documentElement && typeof document.documentElement.setAttribute === 'function') {
        document.documentElement.setAttribute('data-agy-privacy', '1');
    }

    const hasHighlightApi = (
        typeof CSS !== 'undefined' &&
        CSS.highlights &&
        typeof CSS.highlights.set === 'function' &&
        typeof Highlight === 'function' &&
        typeof document.createRange === 'function'
    );

    const ranges = [];
    let maskedCount = 0;

    // Clear previous fallback blur marks first
    agyShieldState.blurredEls.forEach((el) => {
        try { if (el && typeof el.removeAttribute === 'function') el.removeAttribute('data-agy-privacy-blur'); } catch {}
    });
    agyShieldState.blurredEls.clear();
    if (document.querySelectorAll) {
        const prevBlurred = document.querySelectorAll('[data-agy-privacy-blur="1"]');
        for (let i = 0; i < prevBlurred.length; i++) {
            prevBlurred[i].removeAttribute('data-agy-privacy-blur');
        }
    }

    if (typeof document.createTreeWalker === 'function') {
        const showText = typeof NodeFilter !== 'undefined' && NodeFilter.SHOW_TEXT ? NodeFilter.SHOW_TEXT : 4;
        const walker = document.createTreeWalker(document.body, showText);
        let node;
        let visited = 0;
        while ((node = walker.nextNode()) && visited < 4000) {
            visited++;
            const val = node.nodeValue;
            if (!val || val.length < 5) continue;
            const parent = node.parentElement;
            if (!parent) continue;
            const tag = parent.tagName;
            if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') continue;
            if (isShieldIgnoredEl(parent)) continue;

            const spans = findPrivacySpans(val);
            if (!spans.length) continue;

            if (hasHighlightApi) {
                for (let s = 0; s < spans.length; s++) {
                    try {
                        const r = document.createRange();
                        r.setStart(node, spans[s].start);
                        r.setEnd(node, spans[s].end);
                        ranges.push(r);
                        maskedCount++;
                    } catch {}
                }
            } else {
                parent.setAttribute('data-agy-privacy-blur', '1');
                agyShieldState.blurredEls.add(parent);
                maskedCount += spans.length;
            }
        }
    }

    if (hasHighlightApi) {
        try {
            if (ranges.length > 0) {
                CSS.highlights.set('agy-privacy', new Highlight(...ranges));
            } else {
                CSS.highlights.delete('agy-privacy');
            }
        } catch {}
    }

    // Also blur <input>/<textarea> fields whose value contains sensitive data
    if (document.querySelectorAll) {
        const inputs = document.querySelectorAll('textarea, input');
        for (let i = 0; i < inputs.length; i++) {
            const inp = inputs[i];
            if (!inp || isShieldIgnoredEl(inp)) continue;
            const v = inp.value || '';
            if (v && findPrivacySpans(v).length > 0) {
                inp.setAttribute('data-agy-privacy-blur', '1');
                agyShieldState.blurredEls.add(inp);
                maskedCount++;
            }
        }
    }

    agyShieldState.maskedCount = maskedCount;
    updatePrivacyPillUi();
    return maskedCount;
}

function runPrivacyShieldPass() {
    if (agyShieldState.commandShield) {
        scanChatCodeBlocksForShield();
    }
    if (agyShieldState.privacyCurtain) {
        applyPrivacyCurtainPass();
    }
}

function schedulePrivacyShieldPass(delayMs) {
    if (!agyShieldState.commandShield && !agyShieldState.privacyCurtain) return;
    if (agyShieldState.scanTimer) clearTimeout(agyShieldState.scanTimer);
    agyShieldState.scanTimer = setTimeout(() => {
        agyShieldState.scanTimer = 0;
        runPrivacyShieldPass();
    }, typeof delayMs === 'number' ? delayMs : 150);
}

function bindPrivacyHotkey() {
    if (agyShieldState.hotkeyBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    agyShieldState.hotkeyBound = true;
    window.addEventListener('keydown', (ev) => {
        if (!ev || !ev.altKey || !ev.shiftKey || ev.ctrlKey || ev.metaKey) return;
        const isH = ev.code === 'KeyH' || String(ev.key || '').toLowerCase() === 'h' || String(ev.key || '').toLowerCase() === 'р';
        if (!isH) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof updateAgySettings === 'function' && typeof getAgySettings === 'function') {
            updateAgySettings({ privacyCurtain: !getAgySettings().privacyCurtain }, true);
        } else {
            syncPrivacyShieldState(agyShieldState.commandShield, !agyShieldState.privacyCurtain);
        }
    }, true);
}

function syncPrivacyShieldState(commandShieldEnabled, privacyCurtainEnabled) {
    if (typeof document === 'undefined' || !document.body) return;
    bindPrivacyHotkey();

    agyShieldState.commandShield = Boolean(commandShieldEnabled);
    agyShieldState.privacyCurtain = Boolean(privacyCurtainEnabled);

    const anyActive = agyShieldState.commandShield || agyShieldState.privacyCurtain;
    ensurePrivacyShieldStyle(anyActive);

    if (!agyShieldState.commandShield) {
        clearCommandShields();
    }
    if (!agyShieldState.privacyCurtain) {
        clearPrivacyCurtain();
    }

    if (!anyActive) {
        if (agyShieldState.observer) {
            try { agyShieldState.observer.disconnect(); } catch {}
            agyShieldState.observer = null;
        }
        if (agyShieldState.scanTimer) {
            clearTimeout(agyShieldState.scanTimer);
            agyShieldState.scanTimer = 0;
        }
        return;
    }

    runPrivacyShieldPass();

    if (!agyShieldState.observer && typeof MutationObserver !== 'undefined') {
        agyShieldState.observer = new MutationObserver((mutations) => {
            for (let i = 0; i < mutations.length; i++) {
                const m = mutations[i];
                if (!m) continue;
                const t = m.target && (m.target.nodeType === 1 ? m.target : m.target.parentElement);
                if (t && isShieldIgnoredEl(t)) continue;
                if ((m.addedNodes && m.addedNodes.length > 0) || m.type === 'characterData') {
                    schedulePrivacyShieldPass(160);
                    return;
                }
            }
        });
        try {
            agyShieldState.observer.observe(document.body, { childList: true, subtree: true, characterData: true });
        } catch {}
    }
}

function mountPrivacyShield() {
    const cfg = typeof getAgySettings === 'function' ? getAgySettings() : {};
    syncPrivacyShieldState(cfg.commandShield !== false, Boolean(cfg.privacyCurtain));
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_shield = {
        scanCommands: scanDangerousCommands,
        findPrivacySpans,
        togglePrivacy: () => {
            if (typeof updateAgySettings === 'function' && typeof getAgySettings === 'function') {
                return updateAgySettings({ privacyCurtain: !getAgySettings().privacyCurtain }, true).privacyCurtain;
            }
            syncPrivacyShieldState(agyShieldState.commandShield, !agyShieldState.privacyCurtain);
            return agyShieldState.privacyCurtain;
        },
        isPrivacyActive: () => agyShieldState.privacyCurtain,
        getMaskedCount: () => agyShieldState.maskedCount,
        rescan: runPrivacyShieldPass
    };
}
