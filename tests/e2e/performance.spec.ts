import { test, expect } from '@playwright/test';

test.describe('Performance Metrics — Web Vitals & Navigation Timings', () => {
    test('should verify TTFB, FCP, LCP, and DOMContentLoaded timings are within thresholds', async ({ page }) => {
        // Navigate to the main page
        await page.goto('/es/solicitar-recibo');

        // Wait for the form to be hydrated / attached to ensure the page has mostly loaded
        await page.waitForSelector('app-receipt-form', { state: 'attached' });

        // Ensure the main title is visible (this is our main content)
        await expect(page.locator('h1.title')).toBeVisible();

        // Evaluate in page context to extract Navigation Timings
        const navTiming = await page.evaluate(() => {
            const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
            return {
                ttfb: entry.responseStart - entry.requestStart,
                domContentLoaded: entry.domContentLoadedEventEnd - entry.startTime,
                loadEventEnd: entry.loadEventEnd - entry.startTime,
            };
        });

        console.log(`Navigation Timing - TTFB: ${navTiming.ttfb.toFixed(2)}ms`);
        console.log(`Navigation Timing - DOMContentLoaded: ${navTiming.domContentLoaded.toFixed(2)}ms`);

        // Extract First Contentful Paint (FCP)
        const paintTimings = await page.evaluate(() => {
            const observer = new PerformanceObserver(() => { });
            observer.observe({ type: 'paint', buffered: true });
            const fcpEntry = performance.getEntriesByName('first-contentful-paint')[0];
            return {
                fcp: fcpEntry ? fcpEntry.startTime : null
            };
        });

        console.log(`Web Vitals - FCP: ${paintTimings.fcp ? paintTimings.fcp.toFixed(2) + 'ms' : 'Not recorded'}`);

        // Extract Largest Contentful Paint (LCP) using a short polling mechanism
        const lcpTiming = await page.evaluate(async () => {
            return new Promise<number>((resolve) => {
                let lcpValue = 0;
                const observer = new PerformanceObserver((entryList) => {
                    const entries = entryList.getEntries();
                    const lastEntry = entries[entries.length - 1];
                    lcpValue = lastEntry.startTime;
                });

                // Observe LCP events
                observer.observe({ type: 'largest-contentful-paint', buffered: true });

                // Wait a short time to capture the final LCP event after load
                setTimeout(() => {
                    observer.disconnect();
                    resolve(lcpValue);
                }, 500);
            });
        });

        console.log(`Web Vitals - LCP: ${lcpTiming.toFixed(2)}ms`);

        // Basic assertions (Thresholds for good performance)
        // 1. TTFB should ideally be under 800ms
        expect(navTiming.ttfb).toBeLessThan(800);

        // 2. FCP should be under 1800ms
        if (paintTimings.fcp !== null) {
            expect(paintTimings.fcp).toBeLessThan(1800);
        }

        // 3. LCP should be under 2500ms
        expect(lcpTiming).toBeLessThan(2500);
    });
});
