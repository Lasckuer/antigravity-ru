// Minimal Russian/English localization core (zero network, zero telemetry)

const AGY_LANG_STORAGE_KEY = 'antigravity_ru_lang';
let currentUiLang = 'ru';

function readStoredLanguage() {
    try {
        const stored = typeof readPersistentKey === 'function'
            ? readPersistentKey(AGY_LANG_STORAGE_KEY)
            : (typeof localStorage !== 'undefined' ? localStorage.getItem(AGY_LANG_STORAGE_KEY) : null);
        if (stored === 'en' || stored === 'ru') return stored;
    } catch {}
    return 'ru';
}

currentUiLang = readStoredLanguage();

function getSavedLanguage() {
    return currentUiLang;
}

function setSavedLanguage(lang) {
    const next = lang === 'en' ? 'en' : 'ru';
    currentUiLang = next;
    if (typeof writePersistentKey === 'function') {
        writePersistentKey(AGY_LANG_STORAGE_KEY, next);
    } else {
        try {
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem(AGY_LANG_STORAGE_KEY, next);
            }
        } catch {}
    }
    return next;
}

function isEnglishMode() {
    return currentUiLang === 'en';
}

function isRussianMode() {
    return currentUiLang === 'ru';
}

function getActiveDictionary() {
    if (isEnglishMode()) return null;
    return typeof translationDictionary !== 'undefined' ? translationDictionary : null;
}

function translateDynamicGeneric() {
    return null;
}

if (typeof window !== 'undefined') {
    window.__antigravity_get_lang = getSavedLanguage;
}

function normalizeText(str) {
    if (!str) return '';
    return str.replace(/[\s\u00a0\xa0\u2007\u202f\r\n\t]+/g, ' ').trim();
}

function pluralizeRu(count, one, two, five) {
    const n = Math.abs(count) % 100;
    const n1 = n % 10;
    if (n > 10 && n < 20) return five;
    if (n1 > 1 && n1 < 5) return two;
    if (n1 === 1) return one;
    return five;
}

function lookupDictValue(dict, lowerKey) {
    if (!dict || !lowerKey) return null;
    if (typeof isDevRussianKeptTerm === 'function' && isDevRussianKeptTerm(lowerKey)) {
        return null;
    }
    const readOwn = (k) => {
        if (!Object.prototype.hasOwnProperty.call(dict, k)) return null;
        const v = dict[k];
        return typeof v === 'string' && v.length > 0 ? v : null;
    };

    const direct = readOwn(lowerKey);
    if (direct) return direct;

    const normApos = lowerKey.replace(/[\u2018\u2019\u2032]/g, "'").replace(/[\u201c\u201d]/g, '"');
    if (normApos !== lowerKey) {
        const hit = readOwn(normApos);
        if (hit) return hit;
    }

    if (normApos.includes('…')) {
        const dots = normApos.replace(/…/g, '...');
        const hit = readOwn(dots);
        if (hit) return hit;
    } else if (normApos.includes('...')) {
        const ellip = normApos.replace(/\.\.\./g, '…');
        const hit = readOwn(ellip);
        if (hit) return hit;
    }

    return null;
}

const regexTranslationCache = new Map();

function matchRegexTranslation(normalized) {
    if (!normalized) return null;
    if (typeof isDevRussianKeptTerm === 'function' && isDevRussianKeptTerm(normalized.toLowerCase())) {
        return null;
    }
    if (regexTranslationCache.has(normalized)) {
        return regexTranslationCache.get(normalized) || null;
    }
    let translated = null;
    for (let i = 0; i < regexTranslations.length; i++) {
        const rule = regexTranslations[i];
        const match = normalized.match(rule.pattern);
        if (match) {
            const res = rule.replace(match);
            if (typeof res === 'string' && res && res !== normalized) {
                translated = res;
                break;
            }
        }
    }
    if (regexTranslationCache.size > 3000) {
        regexTranslationCache.clear();
    }
    regexTranslationCache.set(normalized, translated || '');
    return translated;
}

function translateDuration(text) {
    if (!text) return text;
    let result = text.replace(/(\d+)\s*days?/gi, (m, p1) => {
        const count = parseInt(p1, 10);
        return `${count} ${pluralizeRu(count, 'день', 'дня', 'дней')}`;
    });
    result = result.replace(/(\d+)\s*hours?/gi, (m, p1) => {
        const count = parseInt(p1, 10);
        return `${count} ${pluralizeRu(count, 'час', 'часа', 'часов')}`;
    });
    result = result.replace(/(\d+)\s*minutes?/gi, (m, p1) => {
        const count = parseInt(p1, 10);
        return `${count} ${pluralizeRu(count, 'минуту', 'минуты', 'минут')}`;
    });
    result = result.replace(/(\d+)\s*seconds?/gi, (m, p1) => {
        const count = parseInt(p1, 10);
        return `${count} ${pluralizeRu(count, 'секунду', 'секунды', 'секунд')}`;
    });
    result = result.replace(/(\d+)\s*s\b/gi, '$1 сек');
    result = result.replace(/(\d+)\s*m\b/gi, '$1 мин');
    result = result.replace(/(\d+)\s*h\b/gi, '$1 ч');
    result = result.replace(/(\d+)\s*d\b/gi, '$1 дн');
    result = result.replace(/\band\b/gi, 'и');
    return result;
}

function translateRelativeTime(text) {
    if (!text) return '';
    let res = text.trim();
    if (/^(?:just\s+)?now$/i.test(res)) return 'только что';
    if (/^yesterday$/i.test(res)) return 'вчера';
    if (/^today$/i.test(res)) return 'сегодня';

    res = res.replace(/^(\d+)\s*(?:s|sec|secs)\s*(?:ago)?$/i, '$1 сек назад');
    res = res.replace(/^(\d+)\s*(?:m|min|mins)\s*(?:ago)?$/i, '$1 мин назад');
    res = res.replace(/^(\d+)\s*(?:h|hr|hrs)\s*(?:ago)?$/i, '$1 ч назад');
    res = res.replace(/^(\d+)\s*d\s*(?:ago)?$/i, '$1 дн назад');
    res = res.replace(/^(\d+)\s*(?:w|wk|wks)\s*(?:ago)?$/i, '$1 нед назад');
    res = res.replace(/^(\d+)\s*(?:mo|mos)\s*(?:ago)?$/i, '$1 мес назад');
    res = res.replace(/^(\d+)\s*(?:y|yr|yrs)\s*(?:ago)?$/i, '$1 г. назад');

    res = res.replace(/(\d+)\s*seconds?\s*(?:ago)?/gi, (m, p1) => {
        const count = parseInt(p1, 10);
        return `${count} ${pluralizeRu(count, 'секунду', 'секунды', 'секунд')} назад`;
    });
    res = res.replace(/(\d+)\s*minutes?\s*(?:ago)?/gi, (m, p1) => {
        const count = parseInt(p1, 10);
        return `${count} ${pluralizeRu(count, 'минуту', 'минуты', 'минут')} назад`;
    });
    res = res.replace(/(\d+)\s*hours?\s*(?:ago)?/gi, (m, p1) => {
        const count = parseInt(p1, 10);
        return `${count} ${pluralizeRu(count, 'час', 'часа', 'часов')} назад`;
    });
    res = res.replace(/(\d+)\s*days?\s*(?:ago)?/gi, (m, p1) => {
        const count = parseInt(p1, 10);
        return `${count} ${pluralizeRu(count, 'день', 'дня', 'дней')} назад`;
    });
    res = res.replace(/\bago\b/gi, 'назад');
    return res;
}

function translateText(text) {
    if (!text || isEnglishMode()) return text;
    const normalized = normalizeText(text);
    if (!normalized) return text;
    const lowerText = normalized.toLowerCase();

    let translated = lookupDictValue(translationDictionary, lowerText);
    if (!translated) {
        translated = matchRegexTranslation(normalized);
    }

    if (translated) {
        const matchSpaces = text.match(/^(\s*)(.*?)(\s*)$/);
        if (matchSpaces) {
            return matchSpaces[1] + translated + matchSpaces[3];
        }
        return translated;
    }
    return text;
}
