// Lightweight pure-CSS UI tweaks (chat width & hide Upgrade banner — zero DOM polling/MutationObserver)

function applyZenUiStyles(settings) {
    if (typeof document === 'undefined') return;
    const cfg = settings || (typeof getAgySettings === 'function' ? getAgySettings() : {});
    const styleId = 'antigravity-ru-zen-style';
    let style = document.getElementById(styleId);

    const rules = [];

    if (cfg.chatWidth === 'wide' || cfg.chatWidth === 'full') {
        const maxWidth = cfg.chatWidth === 'full' ? 'none' : '1040px';
        rules.push(`
/* AntiGravity RU: adjustable chat column width */
[data-testid="conversation-scroll-container"] [class*="max-w-"],
[data-testid="conversation-messages"] [class*="max-w-"],
[data-testid="agent-response"],
[data-testid="user-message-content"],
form [class*="max-w-3xl"],
main [class*="max-w-3xl"],
main [class*="max-w-4xl"] {
    max-width: ${maxWidth} !important;
}
`);
    }

    if (cfg.hideUpgradeBanner) {
        rules.push(`
/* AntiGravity RU: hide promotional Upgrade banners without hiding quota/usage blocks */
[data-testid="upgrade-banner"],
[data-testid="upgrade-cta"],
[data-testid="plan-upgrade-banner"],
a[href*="upgrade"][class*="banner"],
div[class*="upgrade-banner"] {
    display: none !important;
}
`);
    }

    if (rules.length === 0) {
        if (style) style.remove();
        return;
    }

    if (!style) {
        style = document.createElement('style');
        style.id = styleId;
        (document.head || document.documentElement).appendChild(style);
    }
    style.textContent = rules.join('\n');
}
