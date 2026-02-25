import { test, expect } from '@playwright/test';

test.describe('i18n Navigation', () => {
    test('should display Spanish text by default', async ({ page }) => {
        await page.goto('/es/solicitar-recibo');

        await expect(page.locator('h1.title')).toHaveText('Solicitar recibo de carga');
        await expect(page.locator('.lang-dropdown__toggle')).toContainText('ES');
    });

    test('should switch from ES to EN via language dropdown', async ({ page }) => {
        await page.goto('/es/solicitar-recibo');

        // Open the language dropdown
        await page.click('.lang-dropdown__toggle');

        // Click English option (clicking the <a> link explicitly)
        await page.click('.lang-dropdown__item:has-text("English") a');

        // Page text should now be in English (Astro does a full page navigation)
        await expect(page).toHaveURL(/\/en\/request-receipt/);
        await expect(page.locator('h1.title')).toHaveText('Request charging receipt');
        await expect(page.locator('.lang-dropdown__toggle')).toContainText('EN');
    });

    test('should switch from EN back to ES', async ({ page }) => {
        await page.goto('/en/request-receipt');

        // Open the language dropdown
        await page.click('.lang-dropdown__toggle');

        // Click Spanish option (clicking the <a> link explicitly)
        await page.click('.lang-dropdown__item:has-text("Español") a');

        // Page text should now be in Spanish
        await expect(page).toHaveURL(/\/es\/solicitar-recibo/);
        await expect(page.locator('h1.title')).toHaveText('Solicitar recibo de carga');
        await expect(page.locator('.lang-dropdown__toggle')).toContainText('ES');
    });

    test('should have hreflang tags in the head', async ({ page }) => {
        await page.goto('/es/solicitar-recibo');

        const hreflangEs = page.locator('link[hreflang="es"]');
        const hreflangEn = page.locator('link[hreflang="en"]');
        const hreflangDefault = page.locator('link[hreflang="x-default"]');

        await expect(hreflangEs).toHaveAttribute('href', /\/es\/solicitar-recibo/);
        await expect(hreflangEn).toHaveAttribute('href', /\/en\/request-receipt/);
        await expect(hreflangDefault).toBeAttached();
    });


    test('should translate form labels when language changes', async ({ page }) => {
        await page.goto('/es/solicitar-recibo');
        await page.waitForSelector('[data-hydrated="true"]', { timeout: 10000 });

        // Default Spanish labels
        await expect(page.locator('text=Fecha de la carga')).toBeVisible();
        await expect(page.locator('text=Importe')).toBeVisible();

        // Switch to English
        await page.click('.lang-dropdown__toggle');
        await page.click('.lang-dropdown__item:has-text("English") a');
        await page.waitForSelector('[data-hydrated="true"]', { timeout: 10000 });

        // English labels
        await expect(page.locator('text=Charge date')).toBeVisible();
        await expect(page.locator('text=Amount')).toBeVisible();
    });

    test('should display 404 page for unknown routes', async ({ page }) => {
        const response = await page.goto('/es/ruta-inexistente');

        // On 404, page should show the not found content
        await expect(page.locator('text=404')).toBeVisible();
    });
});
