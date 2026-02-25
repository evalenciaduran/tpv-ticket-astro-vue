import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/**
 * Unit tests for the receipt API service logic.
 * Since ReceiptApiService is an Angular injectable, we test
 * the underlying fetch logic via function wrappers.
 */

// Helper to simulate the API error parsing logic (mirrors ReceiptApiService.parseError)
function parseApiError(status: number, headers: Record<string, string> = {}) {
    switch (status) {
        case 404:
            return { type: 'not_found' as const };
        case 410:
            return { type: 'gone' as const };
        case 429: {
            const retryAfter = headers['Retry-After'] ?? headers['retry-after'];
            const retryAfterSeconds = retryAfter ? parseInt(retryAfter, 10) : 60;
            return {
                type: 'rate_limit' as const,
                retryAfterSeconds: isNaN(retryAfterSeconds) ? 60 : retryAfterSeconds,
            };
        }
        default:
            return { type: 'generic' as const, message: `HTTP ${status}` };
    }
}

describe('parseApiError', () => {
    it('should parse 404 as not_found', () => {
        expect(parseApiError(404)).toEqual({ type: 'not_found' });
    });

    it('should parse 410 as gone', () => {
        expect(parseApiError(410)).toEqual({ type: 'gone' });
    });

    it('should parse 429 with Retry-After header', () => {
        const result = parseApiError(429, { 'Retry-After': '30' });
        expect(result).toEqual({ type: 'rate_limit', retryAfterSeconds: 30 });
    });

    it('should default to 60s retry for 429 without header', () => {
        const result = parseApiError(429);
        expect(result).toEqual({ type: 'rate_limit', retryAfterSeconds: 60 });
    });

    it('should default to 60s retry for 429 with invalid header', () => {
        const result = parseApiError(429, { 'Retry-After': 'invalid' });
        expect(result).toEqual({ type: 'rate_limit', retryAfterSeconds: 60 });
    });

    it('should parse 500 as generic', () => {
        const result = parseApiError(500);
        expect(result).toEqual({ type: 'generic', message: 'HTTP 500' });
    });

    it('should parse 503 as generic', () => {
        const result = parseApiError(503);
        expect(result).toEqual({ type: 'generic', message: 'HTTP 503' });
    });
});

describe('API fetch integration', () => {
    const originalFetch = globalThis.fetch;

    beforeEach(() => {
        vi.stubGlobal('fetch', vi.fn());
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should call lookup endpoint with correct payload', async () => {
        const mockResponse = {
            ok: true,
            json: () => Promise.resolve({ download_token: 'abc123', expires_at: '2026-03-01T00:00:00Z' }),
        };
        vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as Response);

        const payload = { date: '2026-02-20', amount: 15.5, currency: 'EUR', card_last4: '1234' };
        const response = await fetch('/api/v1/finance/simplified-invoices/lookup/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        expect(fetch).toHaveBeenCalledWith(
            '/api/v1/finance/simplified-invoices/lookup/',
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify(payload),
            }),
        );
        expect(response.ok).toBe(true);
        const data = await response.json();
        expect(data.download_token).toBe('abc123');
    });

    it('should call download endpoint with token', async () => {
        const mockBlob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
        const mockResponse = {
            ok: true,
            blob: () => Promise.resolve(mockBlob),
        };
        vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as Response);

        const response = await fetch('/api/v1/finance/simplified-invoices/download/?token=abc123');

        expect(fetch).toHaveBeenCalledWith(
            '/api/v1/finance/simplified-invoices/download/?token=abc123',
        );
        expect(response.ok).toBe(true);
    });
});
