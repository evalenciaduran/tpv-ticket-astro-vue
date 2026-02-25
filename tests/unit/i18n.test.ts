import { describe, it, expect } from 'vitest';
import { getLocaleFromUrl, t, getLocalizedPath, getAlternateLocale, getAlternateUrl, getHreflangEntries } from '../../src/i18n';

describe('getLocaleFromUrl', () => {
    it('should return "es" for Spanish URLs', () => {
        const url = new URL('https://example.com/es/solicitar-recibo');
        expect(getLocaleFromUrl(url)).toBe('es');
    });

    it('should return "en" for English URLs', () => {
        const url = new URL('https://example.com/en/request-receipt');
        expect(getLocaleFromUrl(url)).toBe('en');
    });

    it('should default to "es" for unknown locale', () => {
        const url = new URL('https://example.com/fr/demander-recu');
        expect(getLocaleFromUrl(url)).toBe('es');
    });

    it('should default to "es" for root URL', () => {
        const url = new URL('https://example.com/');
        expect(getLocaleFromUrl(url)).toBe('es');
    });
});

describe('t', () => {
    it('should return a translated string for a simple key', () => {
        expect(t('es', 'form.submit')).toBe('Solicitar recibo');
        expect(t('en', 'form.submit')).toBe('Request receipt');
    });

    it('should return a translated string for a nested key', () => {
        expect(t('es', 'form.errors.dateRequired')).toBe('Fecha obligatoria');
        expect(t('en', 'form.errors.dateRequired')).toBe('Date is required');
    });

    it('should return the key itself for a non-existent key', () => {
        expect(t('es', 'non.existent.key')).toBe('non.existent.key');
    });

    it('should return the key for partial path that resolves to an object', () => {
        expect(t('es', 'form.errors')).toBe('form.errors');
    });
});

describe('getLocalizedPath', () => {
    it('should return Spanish path for receipt route', () => {
        expect(getLocalizedPath('es', 'receipt')).toBe('/es/solicitar-recibo');
    });

    it('should return English path for receipt route', () => {
        expect(getLocalizedPath('en', 'receipt')).toBe('/en/request-receipt');
    });

    it('should fallback to locale root for unknown route', () => {
        expect(getLocalizedPath('es', 'unknown')).toBe('/es');
    });
});

describe('getAlternateLocale', () => {
    it('should return "en" for "es"', () => {
        expect(getAlternateLocale('es')).toBe('en');
    });

    it('should return "es" for "en"', () => {
        expect(getAlternateLocale('en')).toBe('es');
    });
});

describe('getAlternateUrl', () => {
    it('should return the English URL when current is Spanish', () => {
        expect(getAlternateUrl('es', 'receipt', 'https://example.com')).toBe('https://example.com/en/request-receipt');
    });

    it('should return the Spanish URL when current is English', () => {
        expect(getAlternateUrl('en', 'receipt', 'https://example.com')).toBe('https://example.com/es/solicitar-recibo');
    });
});

describe('getHreflangEntries', () => {
    it('should return entries for both locales', () => {
        const entries = getHreflangEntries('receipt', 'https://example.com');
        expect(entries).toHaveLength(2);
        expect(entries).toContainEqual({ locale: 'es', href: 'https://example.com/es/solicitar-recibo' });
        expect(entries).toContainEqual({ locale: 'en', href: 'https://example.com/en/request-receipt' });
    });
});
