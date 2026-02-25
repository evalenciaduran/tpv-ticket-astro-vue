export const API_BASE_URL = '/api/v1';

export interface LookupPayload {
    date: string;       // ISO date string YYYY-MM-DD
    amount: number;
    currency: string;   // EUR | GBP
    card_last4: string; // 4 digits
}

export interface LookupResponse {
    download_token: string;
    expires_at: string;
}

export interface ApiError {
    type: 'not_found' | 'rate_limit' | 'gone' | 'generic';
    retryAfterSeconds?: number;
    message?: string;
}

/**
 * POST lookup request to the backend.
 * Returns either a LookupResponse or an ApiError.
 */
export async function lookup(payload: LookupPayload): Promise<LookupResponse> {
    // MOCK: Simulate network delay and return a fake token
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve({
                download_token: 'mock-token-12345',
                expires_at: new Date(Date.now() + 3600000).toISOString(),
            });
        }, 1500);
    });
}

/**
 * GET download endpoint — returns a blob URL for the PDF.
 */
export async function downloadPdf(token: string): Promise<string> {
    // MOCK: Fetch the local sample PDF
    return new Promise((resolve, reject) => {
        setTimeout(async () => {
            try {
                const response = await fetch('/mock/sample-receipt.pdf');
                if (response.ok) {
                    const blob = await response.blob();
                    resolve(URL.createObjectURL(blob));
                } else {
                    reject(parseError(response));
                }
            } catch (error) {
                reject({ type: 'generic', message: 'Error fetching mock pdf' });
            }
        }, 500);
    });
}

/**
 * Parses an HTTP error response into a typed ApiError.
 */
function parseError(response: Response): ApiError {
    switch (response.status) {
        case 404:
            return { type: 'not_found' };

        case 410:
            return { type: 'gone' };

        case 429: {
            const retryAfter = response.headers.get('Retry-After');
            const retryAfterSeconds = retryAfter ? parseInt(retryAfter, 10) : 60;
            return {
                type: 'rate_limit',
                retryAfterSeconds: isNaN(retryAfterSeconds) ? 60 : retryAfterSeconds,
            };
        }

        default:
            return { type: 'generic', message: `HTTP ${response.status}` };
    }
}
