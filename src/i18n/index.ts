import es from './es.json';
import en from './en.json';

export type Locale = 'es' | 'en';

const dictionaries: Record<Locale, typeof es> = { es, en };

/**
 * Route mappings per locale.
 * Keeps i18n-aware URL generation consistent across the site.
 */
export const routes: Record<Locale, Record<string, string>> = {
    es: {
        'receipt': '/es/solicitar-recibo',
    },
    en: {
        'receipt': '/en/request-receipt',
    },
};

/**
 * Extracts the locale from a URL pathname.
 * Falls back to 'es' if the pathname doesn't start with a known locale.
 */
export function getLocaleFromUrl(url: URL): Locale {
    const [, segment] = url.pathname.split('/');
    if (segment === 'en') return 'en';
    return 'es';
}

/**
 * Deeply accesses a nested key in the translations dictionary.
 * Supports dot-separated paths: `t('es', 'form.submit')` → `'Solicitar recibo'`
 */
export function t(locale: Locale, key: string): string {
    const dict = dictionaries[locale];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const value = key.split('.').reduce<any>((obj, k) => obj?.[k], dict);
    if (typeof value === 'string') return value;
    return key; // fallback: return the key itself
}

/**
 * Returns the localized path for a given route key.
 */
export function getLocalizedPath(locale: Locale, routeKey: string): string {
    return routes[locale]?.[routeKey] ?? `/${locale}`;
}

/**
 * Given a locale, returns the alternate locale.
 */
export function getAlternateLocale(locale: Locale): Locale {
    return locale === 'es' ? 'en' : 'es';
}

/**
 * Given the current route key, returns the alternate language URL.
 * Used for the language selector and hreflang tags.
 */
export function getAlternateUrl(locale: Locale, routeKey: string, baseUrl: string): string {
    const altLocale = getAlternateLocale(locale);
    const path = getLocalizedPath(altLocale, routeKey);
    return new URL(path, baseUrl).href;
}

/**
 * Returns all hreflang entries for a given route.
 */
export function getHreflangEntries(routeKey: string, baseUrl: string) {
    return (['es', 'en'] as Locale[]).map((locale) => ({
        locale,
        href: new URL(getLocalizedPath(locale, routeKey), baseUrl).href,
    }));
}
