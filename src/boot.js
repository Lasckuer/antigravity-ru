// Minimal bootstrap: wait for document.body, mount switcher, settings, Secret Guard & dev collector, translate once.
(function bootRussianLocalization() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (window.__antigravity_ru_booted) return;
    window.__antigravity_ru_booted = true;

    const start = () => {
        if (!document.body) return false;
        if (typeof loadAgySettings === 'function') loadAgySettings();
        if (typeof readStoredLanguage === 'function') currentUiLang = readStoredLanguage();
        if (typeof applyZenUiStyles === 'function') applyZenUiStyles();
        if (typeof applyVisualSuite === 'function') applyVisualSuite();
        if (typeof mountLangSwitcherUi === 'function') mountLangSwitcherUi();
        if (typeof mountSecretGuard === 'function') mountSecretGuard();
        if (typeof mountNeuralPulse === 'function') mountNeuralPulse();
        if (typeof mountPromptMeter === 'function') mountPromptMeter();
        if (typeof mountPrivacyShield === 'function') mountPrivacyShield();
        if (typeof mountDevCollector === 'function') mountDevCollector();
        if (!isEnglishMode()) {
            translateTree(document.body);
            startObserving();
        }
        return true;
    };

    if (start()) return;

    const onReady = () => {
        if (start()) {
            document.removeEventListener('DOMContentLoaded', onReady);
        }
    };
    document.addEventListener('DOMContentLoaded', onReady);

    const waitTimer = setInterval(() => {
        if (start()) {
            clearInterval(waitTimer);
            document.removeEventListener('DOMContentLoaded', onReady);
        }
    }, 100);
})();
